const express = require("express");
const router = express.Router();
const Leave = require("../models/Leave");

const Notification = require("../models/Notification");
const multer = require("multer");
const path = require("path");
const { protect, admin } = require("../middleware/authMiddleware"); 
const User = require("../models/User");
const Student = require("../models/Student");
const Employee = require("../models/Employee");

// Multer setup for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname)),
});
const upload = multer({ storage });

// =================== APPLY LEAVE ===================
router.post("/apply", protect, upload.single("file"), async (req, res) => {
  try {
    const {
      mode,
      leaveType,
      reason,
      startDate,
      endDate,
      numDays,
      permissionDate,
      startTime,
      endTime,
      appliedFor, // New field from admin form
    } = req.body;

    if (!mode || !leaveType || !reason) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // ===== VALIDATION =====
    if (mode === "leave") {
      if (!startDate || !endDate || !numDays) {
        return res.status(400).json({ message: "Leave fields required" });
      }
    }
    if (mode === "permission") {
      if (!permissionDate || !startTime || !endTime) {
        return res.status(400).json({ message: "Permission fields required" });
      }
    }

    // ===== LEAVE BALANCE CHECK FOR EMPLOYEES =====
    let targetUserId = req.user._id;
    let targetUserName = req.body.employeeName;

    if (appliedFor && ["admin", "center", "center-hr"].includes(req.user.role?.toLowerCase())) {
      const targetUser = await User.findById(appliedFor);
      if (targetUser) {
        targetUserId = targetUser._id;
        targetUserName = targetUser.name || targetUserName;
      }
    }

    if (mode === "leave") {
      const employee = await Employee.findOne({ user: targetUserId });
      if (employee) {
        const cycle = employee.leaveDetails?.leaveCycle || "Monthly";
        const normalizedType = (leaveType || "").trim().toLowerCase();
        
        // Find matching policy in employee.leaveDetails.leavePolicy
        const policy = (employee.leaveDetails?.leavePolicy || []).find(
          p => (p.leaveType || "").trim().toLowerCase() === normalizedType
        );

        let maxAllowed = null;
        if (policy) {
          maxAllowed = Number(policy.allowedLeaves) || 0;
        } else {
          const leaveKeyMap = {
            "privileged leave": "privilegedLeave",
            "sick leave": "sickLeave",
            "casual leave": "casualLeave"
          };
          const key = leaveKeyMap[normalizedType];
          if (key && employee.leaveBalances && employee.leaveBalances[key] !== undefined) {
            maxAllowed = Number(employee.leaveBalances[key]) || 0;
          }
        }

        // Only enforce limit if policy/balance is configured
        if (maxAllowed !== null) {
          const targetStartDate = new Date(startDate);
          let startOfCycle, endOfCycle;
          if (cycle === "Yearly") {
            startOfCycle = new Date(targetStartDate.getFullYear(), 0, 1, 0, 0, 0, 0);
            endOfCycle = new Date(targetStartDate.getFullYear(), 11, 31, 23, 59, 59, 999);
          } else {
            startOfCycle = new Date(targetStartDate.getFullYear(), targetStartDate.getMonth(), 1, 0, 0, 0, 0);
            endOfCycle = new Date(targetStartDate.getFullYear(), targetStartDate.getMonth() + 1, 0, 23, 59, 59, 999);
          }

          // Safely escape regex characters in leaveType
          const escapedType = (leaveType || "").trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

          // Calculate already applied (pending or approved) for this cycle
          const existingLeaves = await Leave.find({
            userId: targetUserId,
            mode: "leave",
            leaveType: { $regex: new RegExp(`^${escapedType}$`, "i") },
            status: { $in: ["pending", "approved"] },
            startDate: { $gte: startOfCycle, $lte: endOfCycle }
          });
          
          const alreadyAppliedCount = existingLeaves.reduce((acc, curr) => acc + (curr.numDays || 0), 0);
          
          if (alreadyAppliedCount + Number(numDays) > maxAllowed) {
            const cycleText = cycle === "Yearly" ? "year" : "month";
            const remaining = Math.max(0, maxAllowed - alreadyAppliedCount);
            return res.status(400).json({ 
              message: `Leave limit reached for ${leaveType}. Remaining balance: ${remaining} day(s) (Allowed: ${maxAllowed} day(s) per ${cycleText}, already applied: ${alreadyAppliedCount} day(s)).` 
            });
          }
        }
      }
    }

    // ===== CREATE DATA =====
    const leave = new Leave({
      userId: targetUserId,  // Now stores as target ObjectId reference
      employeeName: targetUserName,
      mode,
      leaveType,
      reason,

      // Leave fields
      startDate: mode === "leave" ? new Date(startDate) : undefined,
      endDate: mode === "leave" ? new Date(endDate) : undefined,
      numDays: mode === "leave" ? Number(numDays) : undefined,

      // Permission fields
      permissionDate:
        mode === "permission" ? new Date(permissionDate) : undefined,
      startTime: mode === "permission" ? startTime : undefined,
      endTime: mode === "permission" ? endTime : undefined,

      fileUrl: req.file ? req.file.path : undefined,
    });

    await leave.save();

    // 🔥 NOTIFY ONLY ADMIN ABOUT NEW LEAVE APPLICATION
    const admins = await User.find({ role: "admin" });
    
    const notificationPromises = admins.map(recipient => 
      Notification.create({
        recipient: recipient._id,
        sender: req.user._id,
        type: "leave_applied",
        title: "New Leave Application",
        message: `${req.user.name} has applied for ${mode === "leave" ? "leave" : "permission"}.`,
        link: `/dashboard/leave-request?id=${leave._id}`,
        entityId: leave._id,
      })
    );

    // ✅ IF APPLICANT IS A STUDENT, ALSO NOTIFY THE PARENT
    // ? IF APPLICANT IS A STUDENT, ALSO NOTIFY THE PARENT
    const applicantUser = await User.findById(targetUserId);
    if (applicantUser && applicantUser.role === "student") {
      const student = await Student.findOne({ user: targetUserId });
      if (student && student.parent) {
        notificationPromises.push(
          Notification.create({
            recipient: student.parent,
            sender: req.user._id,
            type: "leave_applied",
            title: "Child's Leave Application",
            message: `Your child ${student.studentNameEnglish} has applied for ${mode === "leave" ? "leave" : "permission"}.`,
            link: `/dashboard/leave-request?id=${leave._id}`,
            entityId: leave._id,
          })
        );
      }
    }

    await Promise.all(notificationPromises);

    res.status(201).json({
      message:
        mode === "leave"
          ? "Leave applied successfully"
          : "Permission requested successfully",
      leave,
    });
  } catch (err) {
    console.error("SERVER ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});


// Helper to calculate leave balance for a single leave and employee
function computeLeaveBalance(emp, leave, activeLeavesForUser = []) {
  if (!emp || leave.mode !== "leave" || !leave.startDate) return null;

  const cycle = emp.leaveDetails?.leaveCycle || "Monthly";
  const leaveDate = new Date(leave.startDate);
  
  let startOfCycle, endOfCycle;
  if (cycle === "Yearly") {
    startOfCycle = new Date(leaveDate.getFullYear(), 0, 1, 0, 0, 0, 0);
    endOfCycle = new Date(leaveDate.getFullYear(), 11, 31, 23, 59, 59, 999);
  } else {
    startOfCycle = new Date(leaveDate.getFullYear(), leaveDate.getMonth(), 1, 0, 0, 0, 0);
    endOfCycle = new Date(leaveDate.getFullYear(), leaveDate.getMonth() + 1, 0, 23, 59, 59, 999);
  }

  const normalizedType = (leave.leaveType || "").trim().toLowerCase();
  const policy = (emp.leaveDetails?.leavePolicy || []).find(
    p => (p.leaveType || "").trim().toLowerCase() === normalizedType
  );

  let maxAllowed = 0;
  if (policy) {
    maxAllowed = Number(policy.allowedLeaves) || 0;
  } else {
    const leaveKeyMap = {
      "privileged leave": "privilegedLeave",
      "sick leave": "sickLeave",
      "casual leave": "casualLeave"
    };
    const key = leaveKeyMap[normalizedType];
    maxAllowed = key && emp.leaveBalances ? (Number(emp.leaveBalances[key]) || 0) : 0;
  }

  // Filter user leaves for this cycle & matching leave type
  const userCycleLeaves = activeLeavesForUser.filter(l => {
    if ((l.leaveType || "").trim().toLowerCase() !== normalizedType) return false;
    if (!l.startDate) return false;
    const lDate = new Date(l.startDate);
    return lDate >= startOfCycle && lDate <= endOfCycle;
  });

  const approvedCount = userCycleLeaves
    .filter(l => l.status === "approved")
    .reduce((sum, curr) => sum + (curr.numDays || 0), 0);

  const pendingCount = userCycleLeaves
    .filter(l => l.status === "pending")
    .reduce((sum, curr) => sum + (curr.numDays || 0), 0);

  const requestedDays = Number(leave.numDays) || 1;
  const availableBalance = maxAllowed - approvedCount;
  const remainingAfterApproval = availableBalance - requestedDays;
  const alreadyAppliedCount = approvedCount + pendingCount;

  return {
    maxAllowed,
    alreadyAppliedCount,
    approvedCount,
    pendingCount,
    availableBalance,
    remainingAfterApproval,
    remaining: availableBalance,
    requestedDays,
    leaveCycle: cycle
  };
}

// Helper function to append balances
async function appendLeaveBalances(leaves) {
  const allEmployees = await Employee.find({});
  const allActiveLeaves = await Leave.find({ status: { $in: ["pending", "approved"] }, mode: "leave" });

  const empMap = {};
  allEmployees.forEach(emp => {
    if (emp.user) empMap[emp.user.toString()] = emp;
  });

  const leavesByUser = {};
  allActiveLeaves.forEach(l => {
    if (!l.userId) return;
    const uId = l.userId.toString();
    if (!leavesByUser[uId]) leavesByUser[uId] = [];
    leavesByUser[uId].push(l);
  });

  return leaves.map(leave => {
    let leaveBalanceInfo = null;
    if (leave.mode === "leave" && leave.userId && leave.startDate) {
      const emp = empMap[leave.userId.toString()];
      const userLeaves = leavesByUser[leave.userId.toString()] || [];
      leaveBalanceInfo = computeLeaveBalance(emp, leave, userLeaves);
    }
    return { ...leave.toObject(), leaveBalanceInfo };
  });
}

const adminOrCenter = (req, res, next) => {
  if (req.user && ["admin", "sub-admin", "hr", "center", "center-hr"].includes(req.user.role?.toLowerCase())) {
    next();
  } else {
    res.status(403).json({ message: "Not authorized" });
  }
};

// =================== GET ALL LEAVES (All Users) ===================
router.get("/all", protect, adminOrCenter, async (req, res) => {
  try {
    let query = {};
    if (["center", "center-hr"].includes(req.user.role?.toLowerCase()) && req.user.center) {
      const [centerEmployees, centerStudents] = await Promise.all([
        Employee.find({ center: req.user.center }).select("user"),
        Student.find({ center: req.user.center }).select("user")
      ]);
      const userIds = [
        ...centerEmployees.map(e => e.user).filter(Boolean),
        ...centerStudents.map(s => s.user).filter(Boolean),
        req.user._id
      ];
      query.userId = { $in: userIds };
    }

    const leaves = await Leave.find(query).sort({ createdAt: -1 });
    const leavesWithBalances = await appendLeaveBalances(leaves);
    res.json(leavesWithBalances);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// =================== GET SINGLE LEAVE BY ID ===================
router.get("/:id", protect, async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);

    if (!leave) {
      return res.status(404).json({ message: "Leave not found" });
    }

    let leaveBalanceInfo = null;
    if (leave.mode === "leave" && leave.userId) {
      const employee = await Employee.findOne({ user: leave.userId });
      if (employee) {
        const activeLeaves = await Leave.find({
          userId: leave.userId,
          mode: "leave",
          status: { $in: ["pending", "approved"] }
        });
        leaveBalanceInfo = computeLeaveBalance(employee, leave, activeLeaves);
      }
    }

    res.json({ ...leave.toObject(), leaveBalanceInfo });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// =================== GET ALL LEAVES OF EMPLOYEE===================
router.get("/", protect, async (req, res) => {
  try {
    // Optional: only fetch leaves of logged-in user
    const leaves = await Leave.find({ userId: req.user._id });
    const leavesWithBalances = await appendLeaveBalances(leaves);
    res.json(leavesWithBalances);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});


// =================== UPDATE LEAVE ===================
router.put("/:id", protect, upload.single("file"), async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);
    if (!leave) return res.status(404).json({ message: "Leave not found" });

    // Optional: only allow the owner to update
    if (leave.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to update this leave" });
    }

    const { reason, leaveType, startDate, endDate, numDays } = req.body;

    leave.reason = reason || leave.reason;
    leave.leaveType = leaveType || leave.leaveType;
    leave.startDate = startDate || leave.startDate;
    leave.endDate = endDate || leave.endDate;
    leave.numDays = numDays || leave.numDays;
    if (req.file) leave.fileUrl = req.file.path;

    await leave.save();
    res.json({ message: "Leave updated successfully", leave });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// =================== DELETE LEAVE ===================
router.delete("/:id", protect, async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);
    if (!leave) return res.status(404).json({ message: "Leave not found" });

    // Delete without checking ownership
    await leave.deleteOne();
    res.json({ message: "Leave deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});


// =================== APPROVE / REJECT LEAVE (Admin only) ===================
router.patch("/:id/status", protect, adminOrCenter, async (req, res) => {
  try {
    const { status } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const leave = await Leave.findById(req.params.id).populate("userId");
    if (!leave) {
      return res.status(404).json({ message: "Leave not found" });
    }

    leave.status = status;
    await leave.save();

    // ✅ Sync employee leaveBalance in employee.leaveDetails
    if (leave.mode === "leave") {
      const applicantUserId = leave.userId._id || leave.userId;
      const employee = await Employee.findOne({ user: applicantUserId });
      if (employee && employee.leaveDetails?.leavePolicy?.length) {
        const cycle = employee.leaveDetails.leaveCycle || "Monthly";
        const leaveDate = new Date(leave.startDate);
        let startOfCycle, endOfCycle;
        if (cycle === "Yearly") {
          startOfCycle = new Date(leaveDate.getFullYear(), 0, 1, 0, 0, 0, 0);
          endOfCycle = new Date(leaveDate.getFullYear(), 11, 31, 23, 59, 59, 999);
        } else {
          startOfCycle = new Date(leaveDate.getFullYear(), leaveDate.getMonth(), 1, 0, 0, 0, 0);
          endOfCycle = new Date(leaveDate.getFullYear(), leaveDate.getMonth() + 1, 0, 23, 59, 59, 999);
        }

        const approvedLeaves = await Leave.find({
          userId: applicantUserId,
          mode: "leave",
          status: "approved",
          startDate: { $gte: startOfCycle, $lte: endOfCycle }
        });

        const updatedBalances = (employee.leaveDetails.leavePolicy || []).map(p => {
          const typeLeaves = approvedLeaves.filter(
            l => (l.leaveType || "").trim().toLowerCase() === (p.leaveType || "").trim().toLowerCase()
          );
          const approvedDays = typeLeaves.reduce((sum, l) => sum + (l.numDays || 0), 0);
          const remainingBalance = Math.max(0, (Number(p.allowedLeaves) || 0) - approvedDays);
          return {
            leaveType: p.leaveType,
            remainingBalance
          };
        });

        employee.leaveDetails.leaveBalance = updatedBalances;
        await employee.save();
      }
    }

    // Get applicant user details safely
    const applicantId = leave.userId?._id || leave.userId;
    const applicant = leave.userId?.name ? leave.userId : await User.findById(applicantId);
    if (!applicant) {
      return res.status(404).json({ message: "Applicant not found" });
    }

    const notificationPromises = [];

    // ✅ 1. SEND NOTIFICATION TO THE APPLICANT (Student/Employee who applied)
    notificationPromises.push(
      Notification.create({
        recipient: applicantId,
        sender: req.user._id,
        type: status === "approved" ? "leave_approved" : "leave_rejected",
        title: status === "approved" ? "Leave Approved" : "Leave Rejected",
        message: `Your ${leave.mode === "leave" ? "leave" : "permission"} request has been ${status}.`,
        link: `/dashboard/leave-request?id=${leave._id}`,
        entityId: leave._id,
      })
    );

    // ✅ 2. IF APPLICANT IS A STUDENT, ALSO NOTIFY THE PARENT
    if (applicant.role === "student") {
      const student = await Student.findOne({ user: applicantId });
      if (student && student.parent) {
        notificationPromises.push(
          Notification.create({
            recipient: student.parent,
            sender: req.user._id,
            type: status === "approved" ? "leave_approved" : "leave_rejected",
            title: `Child's Leave ${status === "approved" ? "Approved" : "Rejected"}`,
            message: `Your child ${student.studentNameEnglish}'s ${leave.mode === "leave" ? "leave" : "permission"} request has been ${status}.`,
            link: `/dashboard/leave-request?id=${leave._id}`,
            entityId: leave._id,
          })
        );
      }
    }

    // Execute all notification promises
    await Promise.all(notificationPromises);

    res.json({ message: `Leave ${status} successfully and notifications sent to applicant${applicant.role === "student" ? " and parent" : ""}` });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});


module.exports = router;
