require("dotenv").config();
const jwt = require("jsonwebtoken");
const db = require("../config/db");

const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Access denied. No token provided.",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Check current user status in database
    const [users] = await db.query(
      `SELECT user_id, role, status
             FROM users
             WHERE user_id = ?`,
      [decoded.user_id],
    );

    if (users.length === 0) {
      return res.status(401).json({
        message: "User not found.",
      });
    }

    if (users[0].status !== "active") {
      return res.status(403).json({
        message: "Your account is inactive.",
      });
    }

    // Store current user details
    req.user = {
      user_id: users[0].user_id,
      role: users[0].role,
    };

    next();
  } catch (error) {
    console.error("Authentication error:", error);

    return res.status(401).json({
      message: "Invalid or expired token.",
    });
  }
};

module.exports = verifyToken;
