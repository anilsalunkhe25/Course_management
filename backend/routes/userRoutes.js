const express = require("express");
const router = express.Router();

const {
  addStaff,
  getAllStaff,
  getStaffById,
  updateStaff,
  deactivateStaff,
  activateStaff,
} = require("../controllers/userController");

router.post("/staff/add", addStaff);
router.get("/staff/all", getAllStaff);
router.get("/staff/:staffId", getStaffById);
router.put("/staff/update/:staffId", updateStaff);
router.delete("/staff/deactivate/:staffId", deactivateStaff);
router.put("/staff/activate/:staffId", activateStaff);
module.exports = router;
