require("dotenv").config();

const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    // Check whether user information exists
    if (!req.user) {
      return res.status(401).json({
        message: "Unauthorized. Please login first.",
      });
    }

    // Check whether user's role is allowed
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Access forbidden. You do not have permission.",
      });
    }

    next();
  };
};

module.exports = authorizeRoles;
