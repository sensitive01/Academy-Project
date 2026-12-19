const express = require('express');
const router = express.Router();
const { upload } = require('../config/cloudinary');
const Student = require('../models/Student');
const OnlineStudent = require('../models/OnlineStudent');
const User = require('../models/User');
const Course = require('../models/Course');
const Vendor = require('../models/Vendor');
const StudentFee = require('../models/StudentFee');
const Batch = require('../models/Batch');
const Center = require('../models/Center');

// ======================================================
// PUBLIC REGISTRATION (Apply Now)
// ======================================================
const { protect, optionalProtect } = require("../middleware/authMiddleware");
const { validate } = require("../middleware/validationMiddleware");
const { publicRegistrationValidation } = require("../validators/studentValidator");
const { createInAppNotification, sendEmailNotification } = require("../utils/notificationUtils");

router.post('/public-registration', optionalProtect, publicRegistrationValidation, validate, async (req, res) => {
  try {
    const {
      studentNameEnglish,
      studentNameMotherTongue,
      email,
      phone,
      whatsapp,
      dob,
      age,
      fatherName,
      gender,
      aadharNo,
      religion,
      community,
      maritalStatus,
      center,
      nationality,

      // Educational identifiers
      kcetRegNo,
      neetRegNo,
      apaarId,
      debId,
      abcId,

      // Address
      address,
      village,
      post,
      taluk,
      district,
      pin,

      // Language & Bank
      englishFluency,
      language1,
      language2,
      language3,
      accountHolderName,
      accountNumber,
      ifscCode,
      bankNameBranch,

      // Tables
      educationBackground,
      sslcSubjects,
      sslcDetails,
      hscSubjects,
      hscDetails,
      familyBackground,
      references,

      // App specific
      year,
      department,
      createParentLogin,
      parentLoginEmail,
      parentLoginName,
      parentLoginPhone,
      parentLoginRelation,
    } = req.body;

    const finalName = (studentNameEnglish && studentNameEnglish.trim()) || "";
    const finalEmail = (email && email.trim()) ? email.trim() : `student_${Date.now()}@dracademy.in`;
    const finalPhone = phone || "";

    // Check if email already exists
    if (email && email.trim()) {
      const existingUser = await User.findOne({ email: email.trim() });
      if (existingUser) {
        return res.status(400).json({ message: 'User with this email already exists' });
      }
    }

    const defaultPassword = "Student@123";

    // 1a️⃣ Create Parent Login (if requested)
    let parentUserId = null;
    let parentPassword = null;
    if (createParentLogin && parentLoginEmail) {
      const existingParent = await User.findOne({ email: parentLoginEmail.trim() });
      if (existingParent) {
        parentUserId = existingParent._id;
      } else {
        parentPassword = "Parent@123";
        const fatherNameVal = parentLoginName || ((familyBackground && familyBackground[0]?.name) ? familyBackground[0].name : "Parent");
        const fatherPhoneVal = parentLoginPhone || ((familyBackground && familyBackground[0]?.phone) ? familyBackground[0].phone : "");
        const newParent = await User.create({
          name: fatherNameVal,
          email: parentLoginEmail.trim(),
          password: parentPassword,
          role: 'parent',
          mobile: fatherPhoneVal
        });
        parentUserId = newParent._id;
      }
    }

    // 1️⃣ Create User
    const user = await User.create({
      name: finalName,
      email: finalEmail,
      password: defaultPassword,
      role: 'student',
      mobile: finalPhone
    });

    // 2️⃣ Create Student Profile
    const StudentModel = studentType === 'online' ? OnlineStudent : Student;
    const student = await StudentModel.create({
      user: user._id,
      studentId: req.body.direct ? `STU-${Date.now()}` : `APP-${Date.now()}`,
      studentNameEnglish: finalName,
      studentNameMotherTongue,
      email: finalEmail,
      phone: finalPhone,
      whatsapp,
      dob,
      age,
      fatherName,
      gender,
      aadharNo,
      religion,
      community,
      maritalStatus,
      center: (req.user && ['center', 'center-hr', 'center-finance'].includes(req.user.role?.toLowerCase())) ? req.user.center : center,
      nationality,

      // Identifiers
      kcetRegNo,
      neetRegNo,
      apaarId,
      debId,
      abcId,

      address: address || {
        village,
        post,
        taluk,
        district,
        pin
      },

      englishFluency,
      languagesKnown: [language1, language2, language3].filter(Boolean),

      bankDetails: {
        accountHolderName,
        accountNumber,
        ifscCode,
        bankNameBranch,
      },

      educationBackground,
      sslcSubjects,
      sslcDetails,
      hscSubjects,
      hscDetails,
      familyBackground,
      references,
      year,
      status: 'active',
      parent: parentUserId || undefined,
      admissionPhase: req.body.direct ? 'joined' : (req.body.admissionPhase || 'scholarship')
    });

    if (req.body.adminEnrollment) {
      const { course, batch, fees } = req.body.adminEnrollment;
      if (course) {
        student.enrolledCourses.push({
          course: course,
          batch: batch || undefined,
          completed: false,
          progress: 0
        });
      }

      // Save student here to get _id for fees
      await student.save();

      if (batch) {
        await Batch.findByIdAndUpdate(batch, { $addToSet: { students: student._id } });
      }

      if (req.user && req.user.role === 'admin' && fees && Array.isArray(fees) && fees.length > 0) {
        for (const fee of fees) {
          if (fee.amount && Number(fee.amount) > 0) {
            const validFeeType = ['Term', 'Sem', 'Exam', 'Other', 'Monthly'].includes(fee.feeType) ? fee.feeType : 'Other';
            await StudentFee.create({
              student: student._id,
              center: student.center,
              course: course || undefined,
              batch: batch || undefined,
              feeType: validFeeType,
              otherFeeType: fee.otherFeeType || (validFeeType === 'Other' ? (fee.feeType || 'Fee') : undefined),
              amount: Number(fee.amount),
              status: 'pending',
              year: fee.year || student.year
            });
          }
        }
      }
    } else {
      await student.save();
    }
    user.studentProfile = student._id;
    await user.save();

    // 4️⃣ Send Notifications
    await createInAppNotification({
      recipient: user._id,
      type: 'registration_success',
      title: 'Registration Successful',
      message: `Welcome to DRRJ Academy! Your registration is successful. Your Student ID is ${student.studentId}.`,
      entityId: student._id.toString()
    });

    await sendEmailNotification({
      to: email,
      subject: 'Welcome to DRRJ Academy - Registration Successful',
      html: `
        <h2>Welcome, ${studentNameEnglish}!</h2>
        <p>Your registration is complete.</p>
        <p><strong>Student ID:</strong> ${student.studentId}</p>
        <p><strong>Default Password:</strong> ${defaultPassword}</p>
        <p>Please login and change your password.</p>
      `
    });

    if (parentPassword && parentLoginEmail) {
      await sendEmailNotification({
        to: parentLoginEmail.trim(),
        subject: 'Welcome to DRRJ Academy - Parent Portal',
        html: `
          <h2>Welcome!</h2>
          <p>A parent account has been created for you to track your child's progress.</p>
          <p><strong>Login Email:</strong> ${parentLoginEmail.trim()}</p>
          <p><strong>Default Password:</strong> ${parentPassword}</p>
          <p>Please login and change your password.</p>
        `
      });
    }

    res.status(201).json({
      message: 'Registration successful',
      studentId: student.studentId
    });

  } catch (error) {
    console.error("PUBLIC REGISTRATION ERROR:", error);
    res.status(500).json({ message: error.message });
  }
});

// ======================================================
// GET ALL STUDENTS (FULL DATA)
// ======================================================
router.get("/", protect, async (req, res) => {
  try {
    let query = {};
    if (req.query.includeInactive !== 'true') {
      query.status = { $ne: 'inactive' };
    }
    const userRole = req.user.role.toLowerCase();

    if (["center", "center-hr", "center-finance"].includes(userRole) && req.user.center) {
      query.center = req.user.center;
    } else if (userRole === "coach") {
      // Find all courses assigned to this coach
      const coachCourses = await Course.find({ instructor: req.user._id }).select("_id");
      const coachCourseIds = coachCourses.map(c => c._id);

      // Filter students who are enrolled in ANY of these coach's courses
      query["enrolledCourses.course"] = { $in: coachCourseIds };
    }

    const [centerStudents, onlineStudents] = await Promise.all([
      Student.find(query)
        .populate("user", "-password")
        .populate("parent", "name email")
        .populate("enrolledCourses.course", "title price category duration")
        .populate("enrolledCourses.batch", "name")
        .populate("center", "centerId name location")
        .populate("approvedBy", "name")
        .lean(),
      OnlineStudent.find(query)
        .populate("user", "-password")
        .populate("parent", "name email")
        .populate("enrolledCourses.course", "title price category duration")
        .populate("enrolledCourses.batch", "name")
        .populate("center", "centerId name location")
        .populate("approvedBy", "name")
        .lean()
    ]);
    const students = [...centerStudents, ...onlineStudents];

    const studentIds = students.map(s => s._id);
    const fees = await StudentFee.find({ student: { $in: studentIds } }).lean();

    const BatchFee = require('../models/BatchFee');
    const batchFees = await BatchFee.find().lean();

    // Create a fast lookup for BatchFees: key = batchId_centerId_courseId
    const batchFeeMap = {};
    batchFees.forEach(bf => {
      bf.centers.forEach(c => {
        bf.courses.forEach(crs => {
          const key = `${bf.batch}_${c}_${crs}`;
          batchFeeMap[key] = bf;
        });
      });
    });

    const feesByStudent = fees.reduce((acc, fee) => {
      if (!acc[fee.student]) {
        acc[fee.student] = {};
      }

      const type = fee.otherFeeType; // e.g. "Scholarship Fee" or "Admission Fee"
      if (!acc[fee.student][type]) {
        acc[fee.student][type] = { totalFee: fee.amount || 0, paidFee: 0, history: [] };
      }

      const paid = (fee.payments || [])
        .filter(p => p.status === 'Approved')
        .reduce((sum, p) => sum + (p.amount || 0), 0);
      acc[fee.student][type].paidFee += paid;
      
      const paymentsList = (fee.payments || []).map(p => ({
        amount: p.amount,
        paymentMode: p.paymentMode,
        date: p.paidAt,
        bankReference: p.bankReference,
        status: p.status,
        proofOfPayment: p.proofOfPayment
      }));

      acc[fee.student][type].history = [...acc[fee.student][type].history, ...paymentsList];

      return acc;
    }, {});

    const studentsWithFees = students.map(student => {
      let expectedScholarship = 0;
      let expectedAdmission = 0;

      if (student.enrolledCourses && student.enrolledCourses[0]) {
        const enrolled = student.enrolledCourses[0];
        const batchId = enrolled.batch?._id || enrolled.batch;
        const courseId = enrolled.course?._id || enrolled.course;
        const centerId = student.center?._id || student.center;
        if (batchId && courseId && centerId) {
          const key = `${batchId}_${centerId}_${courseId}`;
          if (batchFeeMap[key]) {
            expectedScholarship = batchFeeMap[key].scholarshipFee || 0;
            expectedAdmission = batchFeeMap[key].admissionFee || 0;
          }
        }
      }

      const studentFees = feesByStudent[student._id] || {};

      const sf = studentFees['Scholarship Fee'] || { totalFee: expectedScholarship, paidFee: 0, history: [] };
      // If StudentFee was created but amount was 0 for some reason, use expected if expected > 0
      const sTotal = (sf.totalFee === 0 && expectedScholarship > 0) ? expectedScholarship : sf.totalFee;

      const af = studentFees['Admission Fee'] || { totalFee: expectedAdmission, paidFee: 0, history: [] };
      const aTotal = (af.totalFee === 0 && expectedAdmission > 0) ? expectedAdmission : af.totalFee;

      return {
        ...student,
        scholarshipFeeSummary: {
          total: sTotal,
          paid: sf.paidFee,
          balance: sTotal - sf.paidFee,
          history: sf.history
        },
        admissionFeeSummary: {
          total: aTotal,
          paid: af.paidFee,
          balance: aTotal - af.paidFee,
          history: af.history
        }
      };
    });

    res.json({
      count: studentsWithFees.length,
      students: studentsWithFees,
    });

  } catch (error) {
    console.error("GET STUDENTS ERROR:", error);
    res.status(500).json({ message: error.message });
  }
});

// ======================================================
// GET STUDENT BY USER _ID
router.get('/user/:id', protect, async (req, res) => {
  try {
    const userId = req.params.id;

    // First, find the user by their Mongo _id
    const user = await User.findById(userId).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Then, find the corresponding student profile (if exists)
    const student = await Student.findOne({ user: user._id }).populate("center", "name location");

    res.json({
      user,
      studentProfile: student || null,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
});

// ======================================================
// UPDATE STUDENT (Updates BOTH User + Student)
// ======================================================
const { admin } = require("../middleware/authMiddleware");
router.put(
  "/:id",
  protect,
  upload.fields([
    { name: "profilePic", maxCount: 1 },
    { name: "idFile", maxCount: 1 },
    { name: "certificateFile", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const student = await Student.findById(req.params.id);

      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      // Check authorization: Admin, Sub-Admin, HR, Center Admin or the student themselves
      if (!['admin', 'sub-admin', 'hr', 'center', 'center-hr'].includes(req.user.role) && student.user?.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "Not authorized to update this profile" });
      }
      if (['center', 'center-hr'].includes(req.user.role) && req.user.center && student.center?.toString() !== req.user.center.toString()) {
        return res.status(403).json({ message: "Not authorized to update student from another center" });
      }

      const data = { ...req.body };

      // =========================
      // CLEAN DATA
      // =========================
      // Remove fields that should not be directly overwritten or are populated
      const fieldsToRemove = ["_id", "user", "createdAt", "updatedAt", "__v"];
      fieldsToRemove.forEach(field => delete data[field]);

      // Ensure center is handled as an ID
      if (data.center && typeof data.center === "object") {
        data.center = data.center._id;
      }

      // Ensure parent is handled as an ID
      if (data.parent && typeof data.parent === "object") {
        data.parent = data.parent._id;
      }

      // Safety check for enrolledCourses to prevent validation errors
      if (data.enrolledCourses && Array.isArray(data.enrolledCourses)) {
        data.enrolledCourses = data.enrolledCourses.filter(item => typeof item === "object" && item !== null);
      }

      // =========================
      // VALIDATE STUDENT ID UNIQUENESS
      // =========================
      if (data.studentId && data.studentId !== student.studentId) {
        const conflict = await Student.findOne({ studentId: data.studentId, _id: { $ne: student._id } });
        if (conflict) {
          return res.status(400).json({ message: `Student ID "${data.studentId}" is already assigned to another student.` });
        }
      }

      // =========================
      // UPDATE STUDENT FIELDS
      // =========================
      Object.assign(student, data);

      // =========================
      // UPDATE FILES (IF PROVIDED)
      // =========================

      const updateFile = (field, existing) => {
        if (req.files && req.files[field]) {
          const file = req.files[field][0];
          return {
            url: file.path,
            public_id: file.filename,
            name: file.originalname,
          };
        }
        return existing;
      };

      student.profilePic = updateFile("profilePic", student.profilePic);
      student.idFile = updateFile("idFile", student.idFile);
      student.certificateFile = updateFile(
        "certificateFile",
        student.certificateFile
      );

      await student.save();

      // If enrolledCourses contains a batch, ensure the student is added to that Batch
      if (data.enrolledCourses && Array.isArray(data.enrolledCourses)) {
        const Batch = require('../models/Batch');

        // First, remove this student from all batches to clear old assignments
        await Batch.updateMany(
          { students: student._id },
          { $pull: { students: student._id } }
        );

        for (const ec of data.enrolledCourses) {
          if (ec.batch) {
            await Batch.findByIdAndUpdate(ec.batch, { $addToSet: { students: student._id } });
          }
        }
      }

      // =========================
      // UPDATE FEES DATA
      // =========================
      if (req.body.fees && Array.isArray(req.body.fees)) {
        const StudentFee = require('../models/StudentFee');
        const incomingFees = req.body.fees;

        // 1. Delete fees that are no longer in the list
        const incomingFeeIds = incomingFees.filter(f => f._id).map(f => f._id);
        await StudentFee.deleteMany({
          student: student._id,
          _id: { $nin: incomingFeeIds },
          otherFeeType: { $nin: ['Scholarship Fee', 'Admission Fee'] }
        });

        // 2. Update existing fees or create new ones
        for (const fee of incomingFees) {
          if (fee.amount && Number(fee.amount) > 0) {
            const validFeeType = ['Term', 'Sem', 'Exam', 'Other', 'Monthly'].includes(fee.feeType) ? fee.feeType : 'Other';

            const feeData = {
              student: student._id,
              center: student.center,
              feeType: validFeeType,
              otherFeeType: fee.otherFeeType || fee.name,
              name: fee.name || fee.otherFeeType,
              amount: Number(fee.amount),
              status: fee.status || "pending",
              dueDate: fee.dueDate,
              year: fee.year
            };

            if (data.enrolledCourses && data.enrolledCourses.length > 0) {
              feeData.course = data.enrolledCourses[0].course || undefined;
              feeData.batch = data.enrolledCourses[0].batch || undefined;
            }

            if (fee._id) {
              await StudentFee.findByIdAndUpdate(fee._id, feeData);
            } else {
              await StudentFee.create(feeData);
            }
          }
        }
      }

      // =========================
      // UPDATE USER DATA
      // =========================

      if (student.user) {
        const user = await User.findById(student.user);
        const updateData = {};

        if (req.body.email && req.body.email !== user.email) {
          if (!['admin', 'sub-admin', 'hr', 'center', 'center-hr'].includes(req.user.role)) {
            // Verify OTP for email change for non-admin
            const { otp } = req.body;
            if (!otp) {
              return res.status(400).json({ message: "OTP is required to change email" });
            }
            const Otp = require('../models/Otp');
            const otpRecord = await Otp.findOne({ email: req.body.email, otp });
            if (!otpRecord) {
              return res.status(400).json({ message: "Invalid or expired OTP" });
            }
            // Delete OTP after verification
            await Otp.deleteOne({ _id: otpRecord._id });
          }

          updateData.email = req.body.email;
        }

        if (req.body.studentNameEnglish) updateData.name = req.body.studentNameEnglish;

        if (req.files && req.files.profilePic) {
          updateData.profilePic = {
            url: req.files.profilePic[0].path,
            public_id: req.files.profilePic[0].filename,
            name: req.files.profilePic[0].originalname,
          };
        }

        if (Object.keys(updateData).length > 0) {
          await User.findByIdAndUpdate(
            student.user,
            updateData,
            { new: true }
          );
        }
      }

      const updatedStudent = await Student.findById(student._id)
        .populate("user", "-password")
        .populate("parent", "name email")
        .populate("enrolledCourses.course", "title price category duration")
        .populate("center", "name location");

      res.json({
        message: "Student updated successfully",
        student: updatedStudent,
      });

    } catch (error) {
      console.error("UPDATE STUDENT ERROR:", error);
      res.status(500).json({ message: error.message });
    }
  }
);

// ======================================================
// DELETE STUDENT (Deletes BOTH User + Student)
// ======================================================
const adminOrCenter = (req, res, next) => {
  if (req.user && ['admin', 'hr', 'sub-admin', 'finance', 'center', 'center-hr', 'center-finance'].includes(req.user.role?.toLowerCase())) {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized: Access denied' });
  }
};

router.delete("/:id", protect, adminOrCenter, async (req, res) => {
  try {
    // 1️⃣ Find student first
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // 2️⃣ Delete linked user account
    await User.findByIdAndDelete(student.user);

    // 3️⃣ Delete student document
    await Student.findByIdAndDelete(req.params.id);

    // 4️⃣ Delete all linked student fees
    await StudentFee.deleteMany({ student: req.params.id });

    // 5️⃣ Remove from Batches
    const Batch = require('../models/Batch');
    await Batch.updateMany(
      { students: req.params.id },
      { $pull: { students: req.params.id } }
    );
    // Update numberOfStudents for affected batches
    const affectedBatches = await Batch.find({ students: req.params.id });
    for (const b of affectedBatches) {
      b.numberOfStudents = b.students.length;
      await b.save();
    }

    res.json({
      message: "Student, linked user and fee records deleted successfully",
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ======================================================
// BULK DELETE STUDENTS (Deletes User + Student + Fees)
// ======================================================
router.post("/bulk-delete", protect, adminOrCenter, async (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: "No student IDs provided" });
    }

    const Batch = require('../models/Batch');
    for (const id of ids) {
      const student = await Student.findById(id);
      if (student) {
        if (student.user) {
          await User.findByIdAndDelete(student.user);
        }
        await Student.findByIdAndDelete(id);
        await StudentFee.deleteMany({ student: id });

        await Batch.updateMany(
          { students: id },
          { $pull: { students: id } }
        );
      }
    }

    // Update numberOfStudents for all batches that were modified
    const allBatches = await Batch.find();
    for (const b of allBatches) {
      b.numberOfStudents = b.students.length;
      await b.save();
    }

    res.json({
      message: `${ids.length} students and their linked records deleted successfully`,
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ======================================================
// TOGGLE STATUS
// ======================================================
router.patch('/:id/status', protect, adminOrCenter, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    student.status =
      student.status === 'active' ? 'inactive' : 'active';

    await student.save();

    res.json({
      message: `Student ${student.status === 'active' ? 'unblocked' : 'blocked'
        } successfully`,
      status: student.status,
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ======================================================
// BULK UPDATE ADMISSION PHASE
// ======================================================
router.patch('/bulk/admission-phase', protect, adminOrCenter, async (req, res) => {
  try {
    const { ids, phase } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: 'No student IDs provided' });
    }
    if (!['scholarship', 'admission', 'approval_pending', 'admitted', 'joined'].includes(phase)) {
      return res.status(400).json({ message: 'Invalid phase' });
    }
    
    const updateData = { admissionPhase: phase };
    if (['admitted', 'joined'].includes(phase)) {
      updateData.approvedBy = req.user._id;
    }

    await Student.updateMany(
      { _id: { $in: ids } },
      updateData
    );
    
    res.json({ message: `${ids.length} students moved to ${phase} phase` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ======================================================
// UPDATE ADMISSION PHASE
// ======================================================
router.patch('/:id/admission-phase', protect, adminOrCenter, async (req, res) => {
  try {
    const { phase } = req.body;
    if (!['scholarship', 'admission', 'approval_pending', 'admitted', 'joined'].includes(phase)) {
      return res.status(400).json({ message: 'Invalid phase' });
    }
    const updateData = { admissionPhase: phase };
    if (['admitted', 'joined'].includes(phase)) {
      updateData.approvedBy = req.user._id;
    }
    const student = await Student.findByIdAndUpdate(req.params.id, updateData, { new: true });
    res.json({ message: 'Phase updated successfully', student });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ======================================================
// COLLECT SCHOLARSHIP / ADMISSION FEE
// ======================================================
router.post('/:id/collect-fee', protect, adminOrCenter, upload.single('proof'), async (req, res) => {
  try {
    const studentId = req.params.id;
    const { feeType, amountPaid, paymentMode, bankReference } = req.body;

    if (!['Scholarship', 'Admission'].includes(feeType)) {
      return res.status(400).json({ message: 'Invalid fee type' });
    }

    const student = await Student.findById(studentId).populate('enrolledCourses.course');
    if (!student) return res.status(404).json({ message: 'Student not found' });

    // Identify course and batch
    const enrolled = student.enrolledCourses && student.enrolledCourses[0];
    const batchId = enrolled ? enrolled.batch : null;
    const courseId = enrolled ? (enrolled.course ? enrolled.course._id : null) : null;
    const centerId = student.center;

    // Find Batch Fee
    let totalExpectedFee = 0;
    if (batchId && courseId && centerId) {
      const BatchFee = require('../models/BatchFee');
      const batchFee = await BatchFee.findOne({
        batch: batchId,
        centers: centerId,
        courses: courseId
      });
      if (batchFee) {
        totalExpectedFee = feeType === 'Scholarship' ? batchFee.scholarshipFee : batchFee.admissionFee;
      }
    }

    // Find or create StudentFee
    const StudentFee = require('../models/StudentFee');
    const feeName = `${feeType} Fee`;
    let studentFee = await StudentFee.findOne({
      student: studentId,
      feeType: 'Other',
      otherFeeType: feeName
    });

    if (!studentFee) {
      studentFee = new StudentFee({
        student: studentId,
        center: centerId,
        course: courseId,
        batch: batchId,
        feeType: 'Other',
        otherFeeType: feeName,
        amount: totalExpectedFee || 0, // Fallback if no batch fee found
        status: 'pending'
      });
    }

    // Add payment
    const paymentStatus = feeType === 'Scholarship' ? 'Approved' : 'Pending';
    const proofUrl = req.file ? req.file.path : undefined;

    studentFee.payments.push({
      amount: Number(amountPaid),
      paymentMode,
      bankReference,
      proofOfPayment: proofUrl,
      status: paymentStatus,
      paidAt: new Date(),
      approvedBy: feeType === 'Scholarship' ? req.user._id : undefined,
      approvedAt: feeType === 'Scholarship' ? new Date() : undefined
    });

    // Update overall fee status if fully paid
    const totalPaid = studentFee.payments.filter(p => p.status === 'Approved').reduce((s, p) => s + p.amount, 0);
    if (totalPaid >= studentFee.amount && studentFee.amount > 0) {
      studentFee.status = 'paid';
    }

    await studentFee.save();

    res.json({ message: 'Fee collected successfully', studentFee });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ======================================================
// GET ADMISSION PAYMENTS & APPROVALS
// ======================================================
router.get('/admission-payments/all', protect, adminOrCenter, async (req, res) => {
  try {
    const StudentFee = require('../models/StudentFee');
    let query = {
      feeType: 'Other',
      otherFeeType: { $in: ['Scholarship Fee', 'Admission Fee'] }
    };

    if (['center', 'center-hr', 'center-finance'].includes(req.user.role.toLowerCase()) && req.user.center) {
      query.center = req.user.center;
    }

    const fees = await StudentFee.find(query)
      .populate({
        path: 'student',
        select: 'studentId user year enrolledCourses center',
        populate: [
          { path: 'user', select: 'name email' },
          { path: 'enrolledCourses.course', select: 'title type' },
          { path: 'enrolledCourses.batch', select: 'name' }
        ]
      })
      .populate('center', 'name location')
      .populate('payments.approvedBy', 'name')
      .lean();

    let allPayments = [];
    fees.forEach(fee => {
      if (fee.payments && fee.payments.length > 0) {
        fee.payments.forEach(payment => {
          allPayments.push({
            studentFeeId: fee._id,
            paymentId: payment._id,
            feeType: fee.otherFeeType,
            studentName: fee.student?.user?.name,
            studentId: fee.student?.studentId,
            centerName: fee.center?.name || fee.student?.center?.name,
            courseName: fee.student?.enrolledCourses?.[0]?.course?.title,
            batchName: fee.student?.enrolledCourses?.[0]?.batch?.name,
            year: fee.student?.year,
            student: fee.student,
            amount: payment.amount,
            paymentMode: payment.paymentMode,
            bankReference: payment.bankReference,
            proofOfPayment: payment.proofOfPayment,
            status: payment.status,
            approvedBy: payment.approvedBy?.name || null,
            paidAt: payment.paidAt
          });
        });
      }
    });

    res.json(allPayments.sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt)));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ======================================================
// UPDATE ADMISSION PAYMENT STATUS
// ======================================================
router.patch('/admission-payments/:feeId/status/:paymentId', protect, adminOrCenter, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const StudentFee = require('../models/StudentFee');
    const fee = await StudentFee.findById(req.params.feeId);
    if (!fee) return res.status(404).json({ message: 'Fee not found' });

    const payment = fee.payments.id(req.params.paymentId);
    if (!payment) return res.status(404).json({ message: 'Payment not found' });

    payment.status = status;
    payment.approvedBy = req.user._id;
    payment.approvedAt = new Date();

    const totalPaid = fee.payments.filter(p => p.status === 'Approved').reduce((s, p) => s + p.amount, 0);
    if (totalPaid >= fee.amount && fee.amount > 0) {
      fee.status = 'paid';
    } else {
      fee.status = 'pending';
    }

    await fee.save();
    res.json({ message: `Payment ${status.toLowerCase()} successfully` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

//////////////////////////////////////////////////////
// PROMOTE STUDENT AS INTERN (HR/Admin)
//////////////////////////////////////////////////////
router.post("/:id/promote-intern", protect, async (req, res) => {
  try {
    const { vendorId, location, startDate, endDate, paymentBy, salary, vendorPayment, referralCharge, isNewPeriod } = req.body;

    if (!['admin', 'sub-admin', 'hr', 'center', 'center-hr'].includes(req.user.role)) {
      return res.status(403).json({ message: "Only admin, HR, or center admin can promote a student" });
    }

    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: "Vendor not found" });
    }

    const internshipData = {
      vendor: vendor._id,
      vendorName: vendor.companyName,
      location,
      startDate,
      endDate,
      paymentBy,
      salary,
      vendorPayment,
      referralCharge,
      status: 'active'
    };

    if (student.internships && student.internships.length > 0 && !isNewPeriod) {
      // Update the last internship
      const lastIndex = student.internships.length - 1;
      student.internships.set(lastIndex, internshipData);
    } else {
      // Add as new internship period
      if (student.internships && student.internships.length > 0) {
        // Safely close out the old period
        const lastIndex = student.internships.length - 1;
        const prevInternship = student.internships[lastIndex];
        prevInternship.status = 'completed';

        // If it didn't have an end date, set it to the day before the new one starts
        if (!prevInternship.endDate && startDate) {
          const newStart = new Date(startDate);
          const prevEnd = new Date(newStart);
          prevEnd.setDate(newStart.getDate() - 1);
          prevInternship.endDate = prevEnd;
        }
        student.internships.set(lastIndex, prevInternship);
      }
      student.internships.push(internshipData);
    }

    student.markModified('internships');
    await student.save();

    const updatedStudent = await Student.findById(student._id)
      .populate("user", "-password")
      .populate("parent", "name email")
      .populate("enrolledCourses.course", "title price category duration")
      .populate("center", "name location");

    res.json({ message: "Student promoted as intern successfully", student: updatedStudent });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

//////////////////////////////////////////////////////
// BULK PROMOTE STUDENTS AS INTERNS (HR/Admin)
//////////////////////////////////////////////////////
router.post("/bulk-promote-intern", protect, async (req, res) => {
  try {
    const { studentIds, vendorId, location, startDate, endDate, paymentBy, salary, vendorPayment, referralCharge, isNewPeriod } = req.body;

    if (!['admin', 'sub-admin', 'hr', 'center', 'center-hr'].includes(req.user.role)) {
      return res.status(403).json({ message: "Only admin, HR, or center admin can promote students" });
    }

    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({ message: "No students provided" });
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: "Vendor not found" });
    }

    const internshipData = {
      vendor: vendor._id,
      vendorName: vendor.companyName,
      location,
      startDate,
      endDate,
      paymentBy,
      salary,
      vendorPayment,
      referralCharge,
      status: 'active'
    };

    const students = await Student.find({ _id: { $in: studentIds } });

    for (const student of students) {
      if (student.internships && student.internships.length > 0 && !isNewPeriod) {
        // Update the last internship
        const lastIndex = student.internships.length - 1;
        student.internships.set(lastIndex, internshipData);
      } else {
        // Add as new internship period
        if (student.internships && student.internships.length > 0) {
          // Safely close out the old period
          const lastIndex = student.internships.length - 1;
          const prevInternship = student.internships[lastIndex];
          prevInternship.status = 'completed';

          if (!prevInternship.endDate && startDate) {
            const newStart = new Date(startDate);
            const prevEnd = new Date(newStart);
            prevEnd.setDate(newStart.getDate() - 1);
            prevInternship.endDate = prevEnd;
          }
          student.internships.set(lastIndex, prevInternship);
        }
        student.internships.push(internshipData);
      }
      student.markModified('internships');
      await student.save();
    }

    res.json({ message: `${students.length} students promoted to intern successfully` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// BULK ACADEMIC PROMOTE
//////////////////////////////////////////////////////
router.post("/bulk-promote-academic", protect, async (req, res) => {
  try {
    const { studentIds } = req.body;

    if (!['admin', 'sub-admin', 'hr', 'center', 'center-hr'].includes(req.user.role)) {
      return res.status(403).json({ message: "Not authorized to promote students" });
    }

    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({ message: "No students provided" });
    }

    const students = await Student.find({ _id: { $in: studentIds } });
    const StudentFee = require('../models/StudentFee');
    let promotedCount = 0;

    for (const student of students) {
      if (!student.year) continue;

      const yearMatch = student.year.match(/^(\d+)(st|nd|rd|th)\s+Year$/i) || student.year.match(/^(\d+)/);
      if (yearMatch) {
        const currentYearNum = parseInt(yearMatch[1], 10);
        const nextYearNum = currentYearNum + 1;

        let newYearStr = `${nextYearNum}th Year`;
        if (nextYearNum === 1) newYearStr = "1st Year";
        else if (nextYearNum === 2) newYearStr = "2nd Year";
        else if (nextYearNum === 3) newYearStr = "3rd Year";

        student.year = newYearStr;
        await student.save();

        // Duplicate base fees (ignore Council fees for now, or just duplicate course/term/sem fees)
        const currentFees = await StudentFee.find({ student: student._id });
        // Find only those that are not penalty generated
        const feesToDuplicate = currentFees.filter(f => f.feeType !== 'Council' && !f.isPenaltyApplied && !f.isFinalPenaltyApplied);

        for (const fee of feesToDuplicate) {
          const newFee = new StudentFee({
            student: fee.student,
            center: fee.center,
            course: fee.course,
            batch: fee.batch,
            feeType: fee.feeType,
            otherFeeType: fee.otherFeeType,
            terms: fee.terms,
            amount: fee.amount,
            status: 'pending',
            year: newYearStr
          });
          await newFee.save();
        }

        // Retroactively set the old year on the old fees if they didn't have one
        const oldYearStr = yearMatch[0];
        await StudentFee.updateMany(
          { student: student._id, year: { $exists: false } },
          { $set: { year: oldYearStr } }
        );
        promotedCount++;
      }
    }

    res.json({ message: `${promotedCount} students academically promoted successfully` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// BULK UPLOAD PREVIEW
//////////////////////////////////////////////////////
router.post("/bulk-upload-preview", protect, async (req, res) => {
  try {
    const { students } = req.body;

    if (!['admin', 'sub-admin', 'hr', 'center', 'center-hr'].includes(req.user.role)) {
      return res.status(403).json({ message: "Not authorized to perform bulk upload" });
    }

    if (!Array.isArray(students) || students.length === 0) {
      return res.status(400).json({ message: "No student data provided" });
    }

    const validRecords = [];
    const duplicateRecords = [];
    const invalidRecords = [];
    const seenStudentIds = new Set();
    const seenEmails = new Set();

    for (let i = 0; i < students.length; i++) {
      const record = students[i];
      const recordId = record.id || `row-${i}`;

      let name = record["Name"];
      let studentId = record["Student ID"] ? String(record["Student ID"]).trim() : undefined;
      let dob = record["DOB"];
      let year = record["Year"];
      let centerIdStr = record["Center ID"];
      let batchIdStr = record["Batch ID"];
      let courseIdStr = record["Course ID"];
      let email = record["Email"];

      // 1. Mandatory Check
      if (!name || !dob || !courseIdStr || !batchIdStr || !centerIdStr || !year) {
        invalidRecords.push({
          id: recordId,
          ...record,
          reason: "Missing mandatory fields (Name, DOB, Course ID, Batch ID, Center ID, Year)"
        });
        continue;
      }

      const center = await Center.findOne({ centerId: centerIdStr });
      if (!center) {
        invalidRecords.push({ id: recordId, ...record, reason: `Center ID not found: ${centerIdStr}` });
        continue;
      }

      const batch = await Batch.findOne({ batchId: batchIdStr });
      if (!batch) {
        invalidRecords.push({ id: recordId, ...record, reason: `Batch ID not found: ${batchIdStr}` });
        continue;
      }

      const course = await Course.findOne({ courseId: courseIdStr });
      if (!course) {
        invalidRecords.push({ id: recordId, ...record, reason: `Course ID not found: ${courseIdStr}` });
        continue;
      }

      let isDuplicate = false;
      let duplicateReason = "";

      // Auto-generate missing student ID for preview
      if (!studentId) {
        const d = new Date();
        studentId = `STU-${d.getFullYear()}-${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 100)}`;
        record["Student ID"] = studentId; // update record for frontend
      } else {
        studentId = String(studentId).trim();
      }

      // Auto-generate missing email for preview
      if (!email || !email.trim()) {
        email = `${studentId}@drrgacademy.in`;
        record["Email"] = email; // update record for frontend
      }

      // 3. Duplicate Check
      if (studentId) {
        const existingStudent = await Student.findOne({ studentId });
        if (existingStudent) {
          isDuplicate = true;
          duplicateReason = "Student ID already exists";
        } else if (seenStudentIds.has(studentId)) {
          isDuplicate = true;
          duplicateReason = "Student ID duplicated in this file";
        }
        seenStudentIds.add(studentId);
      }

      if (!isDuplicate && email) {
        const emailTrimmed = email.trim();
        const existingUser = await User.findOne({ email: emailTrimmed });
        if (existingUser) {
          isDuplicate = true;
          duplicateReason = `Email already exists: ${emailTrimmed}`;
        } else if (seenEmails.has(emailTrimmed)) {
          isDuplicate = true;
          duplicateReason = "Email duplicated in this file";
        }
        seenEmails.add(emailTrimmed);
      }

      const enrichedRecord = {
        id: recordId,
        ...record,
        resolvedCenterId: center._id,
        resolvedBatchId: batch._id,
        resolvedCourseId: course._id
      };

      if (isDuplicate) {
        duplicateRecords.push({ ...enrichedRecord, reason: duplicateReason });
      } else {
        validRecords.push(enrichedRecord);
      }
    }

    res.json({ validRecords, duplicateRecords, invalidRecords });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// BULK UPLOAD COMMIT
//////////////////////////////////////////////////////
router.post("/bulk-upload", protect, async (req, res) => {
  try {
    const { recordsToProcess } = req.body;

    if (!['admin', 'sub-admin', 'hr', 'center', 'center-hr'].includes(req.user.role)) {
      return res.status(403).json({ message: "Not authorized to perform bulk upload" });
    }

    if (!Array.isArray(recordsToProcess) || recordsToProcess.length === 0) {
      return res.status(400).json({ message: "No records to process" });
    }

    let successCount = 0;
    const skippedRecords = [];

    for (const record of recordsToProcess) {
      try {
        const name = record["Name"];
        let studentId = record["Student ID"] ? String(record["Student ID"]).trim() : undefined;
        const dob = record["DOB"];
        const year = record["Year"];
        const email = record["Email"];

        const isUpdate = record.isUpdate;
        const centerId = record.resolvedCenterId;
        const batchId = record.resolvedBatchId;
        const courseId = record.resolvedCourseId;

        let parsedDob = new Date(dob);
        if (isNaN(parsedDob.getTime())) {
          parsedDob = new Date();
        }

        if (!isUpdate && !studentId) {
          const d = new Date();
          studentId = `STU-${d.getFullYear()}-${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 100)}`;
        }

        const finalEmail = (email && email.trim()) ? email.trim() : `${String(studentId).trim()}@drrgacademy.in`;

        if (isUpdate) {
          // Overwrite existing student
          const existingStudent = await Student.findOne({ studentId: String(studentId).trim() }).populate("user");
          if (!existingStudent) {
            skippedRecords.push({ name, studentId, reason: "Attempted to update but student not found" });
            continue;
          }

          // Update User
          if (existingStudent.user) {
            await User.findByIdAndUpdate(existingStudent.user._id, {
              name,
              email: finalEmail
            });
          }

          // Update Student
          // Check if course already enrolled
          let enrolled = existingStudent.enrolledCourses || [];
          const courseAlreadyEnrolled = enrolled.some(c => String(c.course) === String(courseId));
          if (!courseAlreadyEnrolled) {
            enrolled.push({
              course: courseId,
              batch: batchId,
              completed: false,
              progress: 0
            });
          }

          await Student.findByIdAndUpdate(existingStudent._id, {
            studentNameEnglish: name,
            dob: parsedDob,
            email: finalEmail,
            center: centerId,
            year,
            enrolledCourses: enrolled
          });

          // Update batch
          const batch = await Batch.findById(batchId);
          if (batch && !batch.students.includes(existingStudent._id)) {
            batch.students.push(existingStudent._id);
            await batch.save();
          }

          successCount++;
        } else {
          // Create new student
          const user = await User.create({
            name,
            email: finalEmail,
            password: "Student@123",
            role: "student",
          });

          const courseFeeAmount = Number(record["Course Fee"]);
          const councilFeeAmount = Number(record["Council Fee"]);

          const newStudent = await Student.create({
            user: user._id,
            studentId,
            studentNameEnglish: name,
            dob: parsedDob,
            email: finalEmail,
            center: centerId,
            year,
            courseFee: !isNaN(courseFeeAmount) ? courseFeeAmount : 0,
            councilFee: !isNaN(councilFeeAmount) ? councilFeeAmount : 0,
            enrolledCourses: [{
              course: courseId,
              batch: batchId,
              completed: false,
              progress: 0
            }]
          });

          const batch = await Batch.findById(batchId);
          if (batch && !batch.students.includes(newStudent._id)) {
            batch.students.push(newStudent._id);
            await batch.save();
          }

          // Parse the year digit to create fees for all years up to the current one
          const yearMatch = year ? String(year).match(/\d+/) : null;
          const maxYearDigit = yearMatch ? parseInt(yearMatch[0], 10) : 1;

          for (let y = 1; y <= maxYearDigit; y++) {
            let feeYearLabel = `${y} Year`;
            if (y === 1) feeYearLabel = "1st Year";
            else if (y === 2) feeYearLabel = "2nd Year";
            else if (y === 3) feeYearLabel = "3rd Year";
            else if (y >= 4) feeYearLabel = `${y}th Year`;

            if (!isNaN(courseFeeAmount) && courseFeeAmount > 0) {
              await StudentFee.create({
                student: newStudent._id,
                center: centerId,
                course: courseId,
                batch: batchId,
                feeType: 'Other',
                otherFeeType: 'Course Fees',
                amount: courseFeeAmount,
                status: 'pending',
                year: feeYearLabel
              });
            }

            if (!isNaN(councilFeeAmount) && councilFeeAmount > 0) {
              await StudentFee.create({
                student: newStudent._id,
                center: centerId,
                course: courseId,
                batch: batchId,
                feeType: 'Council',
                amount: councilFeeAmount,
                status: 'pending',
                year: feeYearLabel
              });
            }
          }

          successCount++;
        }
      } catch (err) {
        skippedRecords.push({
          name: record["Name"] || "Unknown",
          studentId: record["Student ID"] || "",
          reason: `System error: ${err.message}`
        });
      }
    }

    res.json({ successCount, skippedRecords });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

//////////////////////////////////////////////////////
// BULK EDIT STUDENTS
//////////////////////////////////////////////////////
router.post("/bulk-edit", protect, async (req, res) => {
  try {
    if (!['admin', 'sub-admin', 'hr', 'center', 'center-hr'].includes(req.user.role)) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const { students } = req.body;
    if (!Array.isArray(students) || students.length === 0) {
      return res.status(400).json({ message: "No student data provided" });
    }

    const valid = [];
    const invalid = [];

    for (let i = 0; i < students.length; i++) {
      const row = students[i];
      const mongoId = row["_mongoId"];
      const newStudentId = row["Student ID"] ? String(row["Student ID"]).trim() : null;

      if (!mongoId) {
        invalid.push({ ...row, _error: "Missing internal ID (_mongoId). Export data again." });
        continue;
      }

      const existing = await Student.findById(mongoId);
      if (!existing) {
        invalid.push({ ...row, _error: `Student not found for _mongoId: ${mongoId}` });
        continue;
      }

      // Validate student ID uniqueness (if changed)
      if (newStudentId && newStudentId !== existing.studentId) {
        const conflict = await Student.findOne({ studentId: newStudentId, _id: { $ne: mongoId } });
        if (conflict) {
          invalid.push({ ...row, _error: `Student ID "${newStudentId}" is already used by another student.` });
          continue;
        }
      }

      // Validate DOB format (if provided)
      const rawDob = row["DOB"];
      if (rawDob !== undefined && rawDob !== null && String(rawDob).trim() !== '') {
        const s = String(rawDob).trim();
        let validDob = false;
        if (/^\d{5}$/.test(s)) {
          const excelEpoch = new Date(1899, 11, 30);
          const d = new Date(excelEpoch.getTime() + Number(s) * 86400000);
          validDob = !isNaN(d.getTime());
        } else if (/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/.test(s)) {
          const [, dd, mm, yyyy] = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
          const d = new Date(`${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`);
          validDob = !isNaN(d.getTime());
        } else {
          const d = new Date(s);
          validDob = !isNaN(d.getTime());
        }
        if (!validDob) {
          invalid.push({ ...row, _error: `Invalid DOB format "${rawDob}". Please use DD/MM/YYYY or YYYY-MM-DD.` });
          continue;
        } else {
          // Normalize DOB to DD/MM/YYYY for clear preview display
          let normDate = null;
          if (/^\d{5}$/.test(s)) {
            const excelEpoch = new Date(1899, 11, 30);
            normDate = new Date(excelEpoch.getTime() + Number(s) * 86400000);
          } else if (/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/.test(s)) {
            const [, dd, mm, yyyy] = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
            normDate = new Date(`${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`);
          } else {
            normDate = new Date(s);
          }
          if (normDate && !isNaN(normDate.getTime())) {
            const day = String(normDate.getDate()).padStart(2, '0');
            const month = String(normDate.getMonth() + 1).padStart(2, '0');
            const year = normDate.getFullYear();
            row["DOB"] = `${day}/${month}/${year}`;
          }
        }
      }

      valid.push({ ...row, _existing: existing });
    }

    // Return preview payload (without _existing object for client)
    const previewValid = valid.map(r => {
      const { _existing, ...rest } = r;
      return rest;
    });

    res.json({ valid: previewValid, invalid });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

//////////////////////////////////////////////////////
// BULK EDIT STUDENTS - CONFIRM (actually save)
//////////////////////////////////////////////////////
router.post("/bulk-edit-confirm", protect, async (req, res) => {
  try {
    if (!['admin', 'sub-admin', 'hr', 'center', 'center-hr'].includes(req.user.role)) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const { students } = req.body;
    if (!Array.isArray(students) || students.length === 0) {
      return res.status(400).json({ message: "No student data provided" });
    }

    let updatedCount = 0;
    const errors = [];

    const IMMUTABLE = ["_mongoId", "__v", "createdAt", "updatedAt"];

    for (const row of students) {
      const mongoId = row["_mongoId"];
      if (!mongoId) continue;

      try {
        const student = await Student.findById(mongoId);
        if (!student) { errors.push(`ID ${mongoId} not found`); continue; }

        const newStudentId = row["Student ID"] ? String(row["Student ID"]).trim() : null;

        // Re-validate uniqueness at save time
        if (newStudentId && newStudentId !== student.studentId) {
          const conflict = await Student.findOne({ studentId: newStudentId, _id: { $ne: mongoId } });
          if (conflict) { errors.push(`Student ID "${newStudentId}" conflict`); continue; }
          student.studentId = newStudentId;
        }

        // Map editable fields
        const fieldMap = {
          "Name (English)": "studentNameEnglish",
          "Name": "studentNameEnglish",  // backward compat
          // "Name (Mother Tongue)":     "studentNameMotherTongue",
          "Father Name": "fatherName",
          "DOB": "dob",
          "Age": "age",
          "Gender": "gender",
          "Religion": "religion",
          "Community": "community",
          "Marital Status": "maritalStatus",
          "Nationality": "nationality",
          "Email": "email",
          "Phone": "phone",
          "WhatsApp": "whatsapp",
          "Aadhar No": "aadharNo",
          "KCET Reg No": "kcetRegNo",
          "NEET Reg No": "neetRegNo",
          "APAAR ID": "apaarId",
          "DEB ID": "debId",
          "ABC ID": "abcId",
          "Address Village": "address.village",
          "Address Post": "address.post",
          "Address Taluk": "address.taluk",
          "Address District": "address.district",
          "Address PIN": "address.pin",
          "Bank Account Holder": "bankDetails.accountHolderName",
          "Bank Account Number": "bankDetails.accountNumber",
          "Bank IFSC Code": "bankDetails.ifscCode",
          "Bank Name & Branch": "bankDetails.bankNameBranch",
          "SSLC Register No": "sslcDetails.registerNo",
          "SSLC Year of Passing": "sslcDetails.yearOfPassing",
          "SSLC School Name": "sslcDetails.schoolName",
          "SSLC Place of School": "sslcDetails.placeOfSchool",
          "SSLC Board of Examination": "sslcDetails.boardOfExamination",
          "SSLC Percentage": "sslcDetails.percentage",
          "HSC Register No": "hscDetails.registerNo",
          "HSC Year of Passing": "hscDetails.yearOfPassing",
          "HSC School Name": "hscDetails.schoolName",
          "HSC Place of School": "hscDetails.placeOfSchool",
          "HSC Board of Examination": "hscDetails.boardOfExamination",
          "HSC Percentage": "hscDetails.percentage",
          "Year": "year",
          "Department": "department",
          "Status": "status",
          "English Fluency": "englishFluency",
          "English Fluency (Fluent/Intermediate/Basic)": "englishFluency",
        };

        // Helper: parse DOB — supports YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY
        const parseDOB = (raw) => {
          const s = String(raw).trim();
          // Excel serial number (numeric date)
          if (/^\d{5}$/.test(s)) {
            const excelEpoch = new Date(1899, 11, 30);
            const d = new Date(excelEpoch.getTime() + Number(s) * 86400000);
            return isNaN(d) ? null : d;
          }
          // DD/MM/YYYY or DD-MM-YYYY
          const dmyMatch = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
          if (dmyMatch) {
            const [, dd, mm, yyyy] = dmyMatch;
            const d = new Date(`${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`);
            return isNaN(d) ? null : d;
          }
          // YYYY-MM-DD or any other ISO-ish format
          const d = new Date(s);
          return isNaN(d) ? null : d;
        };

        for (const [excelCol, mongoField] of Object.entries(fieldMap)) {
          if (row[excelCol] !== undefined && row[excelCol] !== null && String(row[excelCol]).trim() !== '') {
            const rawVal = String(row[excelCol]).trim();

            // Special handling: DOB must be converted to a proper Date
            if (mongoField === 'dob') {
              const parsed = parseDOB(rawVal);
              if (parsed) {
                student.dob = parsed;
              } else {
                errors.push(`Invalid DOB format "${rawVal}" — use DD/MM/YYYY or YYYY-MM-DD`);
              }
              continue;
            }

            if (mongoField.includes('.')) {
              const [parent, child] = mongoField.split('.');
              if (!student[parent]) student[parent] = {};
              student[parent][child] = rawVal;
            } else {
              student[mongoField] = rawVal;
            }
          }
        }

        // Handle "Languages Known" — comma or semicolon separated → array
        const langRaw = row["Languages Known"];
        if (langRaw !== undefined && langRaw !== null && String(langRaw).trim() !== '') {
          student.languagesKnown = String(langRaw)
            .split(/[,;]+/)
            .map(l => l.trim())
            .filter(Boolean);
        }

        // Handle Center, Course, Batch via their system IDs
        const centerIdStr = row["Center ID"] ? String(row["Center ID"]).trim() : null;
        const courseIdStr = row["Course ID"] ? String(row["Course ID"]).trim() : null;
        const batchIdStr = row["Batch ID"] ? String(row["Batch ID"]).trim() : null;

        if (centerIdStr) {
          const Center = require('../models/Center');
          const center = await Center.findOne({ centerId: centerIdStr });
          if (center) {
            student.center = center._id;
          } else {
            errors.push(`Center ID "${centerIdStr}" not found (row skipped center update)`);
          }
        }

        if (courseIdStr || batchIdStr) {
          const Course = require('../models/Course');
          const Batch = require('../models/Batch');

          let courseDoc = null;
          let batchDoc = null;

          if (courseIdStr) {
            courseDoc = await Course.findOne({ courseId: courseIdStr });
            if (!courseDoc) errors.push(`Course ID "${courseIdStr}" not found (row skipped course update)`);
          }
          if (batchIdStr) {
            batchDoc = await Batch.findOne({ batchId: batchIdStr });
            if (!batchDoc) errors.push(`Batch ID "${batchIdStr}" not found (row skipped batch update)`);
          }

          if (courseDoc || batchDoc) {
            // Update the first enrolled course entry (or create one)
            const existingEntry = student.enrolledCourses && student.enrolledCourses[0]
              ? { ...student.enrolledCourses[0].toObject() }
              : { completed: false, progress: 0 };

            if (courseDoc) existingEntry.course = courseDoc._id;
            if (batchDoc) existingEntry.batch = batchDoc._id;

            student.enrolledCourses = [existingEntry, ...(student.enrolledCourses?.slice(1) || [])];

            // Sync batch.students
            if (batchDoc) {
              // Remove from old batches first
              await Batch.updateMany({ students: student._id }, { $pull: { students: student._id } });
              await Batch.findByIdAndUpdate(batchDoc._id, { $addToSet: { students: student._id } });
            }
          }
        }

        // Also update associated User name & email if changed
        if (student.user && (row["Name"] || row["Email"])) {
          const User = require('../models/User');
          const userUpdate = {};
          if (row["Name"]) userUpdate.name = String(row["Name"]).trim();
          if (row["Email"]) userUpdate.email = String(row["Email"]).trim();
          await User.findByIdAndUpdate(student.user, userUpdate);
        }

        await student.save();
        updatedCount++;
      } catch (err) {
        errors.push(`Row error: ${err.message}`);
      }
    }

    res.json({ updatedCount, errors });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ======================================================
// UPLOAD DOCUMENTS
// ======================================================
router.post('/:id/documents', protect, upload.single('document'), async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const { documentName } = req.body;
    if (!documentName) {
      return res.status(400).json({ message: 'Document name is required' });
    }

    student.documents.push({
      name: documentName,
      url: req.file.path,
      public_id: req.file.filename
    });

    await student.save();
    res.json({ message: 'Document uploaded successfully', documents: student.documents });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ======================================================
// DELETE DOCUMENT
// ======================================================
router.delete('/:id/documents/:docId', protect, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    student.documents = student.documents.filter(doc => doc._id.toString() !== req.params.docId);
    await student.save();

    res.json({ message: 'Document deleted successfully', documents: student.documents });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
