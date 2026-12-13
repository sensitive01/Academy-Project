const express = require("express");
const router = express.Router();
const Payment = require("../models/Payment");
const Student = require("../models/Student");
const { optionalProtect } = require("../middleware/authMiddleware");

////////////////////////////////////////////////////////////
// ✅ GET ALL PAYMENTS (WITH TYPE FILTER SUPPORT)
////////////////////////////////////////////////////////////
router.get("/payments", optionalProtect, async (req, res) => {
  try {
    const { type, month, year, all } = req.query;
    const page = parseInt(req.query.page) || 1;
    const limit = all === "true" ? 1000 : (parseInt(req.query.limit) || 100);
    const skip = (page - 1) * limit;

    const filter = {};
    if (type) filter.type = type;

    if (month && year) {
      const m = parseInt(month);
      const y = parseInt(year);
      const startDate = new Date(y, m - 1, 1);
      const endDate = new Date(y, m, 0, 23, 59, 59, 999);
      filter.createdAt = { $gte: startDate, $lte: endDate };
    }

    if (req.user && ["center", "center-finance", "center-hr"].includes(req.user.role?.toLowerCase()) && req.user.center) {
      const centerStudents = await Student.find({ center: req.user.center }).select("_id");
      const centerStudentIds = centerStudents.map(s => s._id);
      filter.$or = [
        { student: { $in: centerStudentIds } },
        { center: req.user.center }
      ];
    }

    const total = await Payment.countDocuments(filter);

    const payments = await Payment.find(filter)
      .populate("student", "studentNameEnglish email")
      .populate("course", "title")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      payments,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      totalRecords: total,
    });
  } catch (error) {
    console.error("Error fetching payments:", error);
    res.status(500).json({ message: "Server error" });
  }
});

////////////////////////////////////////////////////////////
// ✅ GET SINGLE PAYMENT
////////////////////////////////////////////////////////////
router.get("/payments/:id", async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate("student", "name email") // ✅ FIXED
      .populate("course", "title");

    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    res.status(200).json(payment);
  } catch (error) {
    console.error("Error fetching payment:", error);
    res.status(500).json({ message: "Server error" });
  }
});

////////////////////////////////////////////////////////////
// ✅ UPDATE PAYMENT
////////////////////////////////////////////////////////////
router.put("/payments/:id", async (req, res) => {
  try {
    const updatedPayment = await Payment.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!updatedPayment) {
      return res.status(404).json({ message: "Payment Not Found" });
    }

    res.status(200).json(updatedPayment);
  } catch (error) {
    console.error("Update Payment Error:", error);
    res.status(500).json({ message: "Server Error" });
  }
});

////////////////////////////////////////////////////////////
// ✅ DELETE PAYMENT
////////////////////////////////////////////////////////////
router.delete("/payments/:id", async (req, res) => {
  try {
    const deletedPayment = await Payment.findByIdAndDelete(req.params.id);

    if (!deletedPayment) {
      return res.status(404).json({ message: "Payment Not Found" });
    }

    res.status(200).json({ message: "Payment Deleted Successfully" });
  } catch (error) {
    console.error("Delete Payment Error:", error);
    res.status(500).json({ message: "Server Error" });
  }
});

////////////////////////////////////////////////////////////
// ✅ TOTAL REVENUE (ONLY INWARD SUCCESS)
////////////////////////////////////////////////////////////
router.get("/summary/total-revenue", async (req, res) => {
  try {
    const result = await Payment.aggregate([
      {
        $match: {
          type: "inward",       // ✅ Important
          status: "success",
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$amount" },
          totalTransactions: { $sum: 1 },
        },
      },
    ]);

    res.status(200).json(
      result[0] || { totalRevenue: 0, totalTransactions: 0 }
    );
  } catch (error) {
    console.error("Revenue Summary Error:", error);
    res.status(500).json({ message: "Server Error" });
  }
});

////////////////////////////////////////////////////////////
// ✅ TOTAL EXPENSE SUMMARY (OUTWARD PAID)
////////////////////////////////////////////////////////////
router.get("/summary/total-expense", async (req, res) => {
  try {
    const result = await Payment.aggregate([
      {
        $match: {
          type: "outward",
          status: "paid",
        },
      },
      {
        $group: {
          _id: null,
          totalExpense: { $sum: "$amount" },
          totalTransactions: { $sum: 1 },
        },
      },
    ]);

    res.status(200).json(
      result[0] || { totalExpense: 0, totalTransactions: 0 }
    );
  } catch (error) {
    console.error("Expense Summary Error:", error);
    res.status(500).json({ message: "Server Error" });
  }
});

module.exports = router;