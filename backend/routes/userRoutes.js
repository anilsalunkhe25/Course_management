const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  addStaff,
  getAllStaff,
  getStaffById,
  updateStaff,
  deactivateStaff,
  activateStaff,
} = require("../controllers/userController");

// Add Staff
router.post("/staff/add", verifyToken, authorizeRoles("admin"), addStaff);

// Get All Staff
router.get("/staff/all", verifyToken, authorizeRoles("admin"), getAllStaff);

// Get Staff By ID
router.get(
  "/staff/:staffId",
  verifyToken,
  authorizeRoles("admin"),
  getStaffById,
);

// Update Staff
router.put(
  "/staff/update/:staffId",
  verifyToken,
  authorizeRoles("admin"),
  updateStaff,
);

// Deactivate Staff
router.delete(
  "/staff/deactivate/:staffId",
  verifyToken,
  authorizeRoles("admin"),
  deactivateStaff,
);

// Activate Staff
router.put(
  "/staff/activate/:staffId",
  verifyToken,
  authorizeRoles("admin"),
  activateStaff,
);

module.exports = router;
