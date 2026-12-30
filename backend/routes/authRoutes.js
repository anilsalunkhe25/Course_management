const express = require("express");
const router = express.Router();

const { login, getMe } = require("../controllers/authController");

const verifyToken = require("../middleware/authMiddleware");

// Login
router.post("/login", login);

// Get logged-in user
router.get("/me", verifyToken, getMe);

module.exports = router;
