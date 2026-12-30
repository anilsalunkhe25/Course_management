const db = require("../config/db");
const bcrypt = require("bcryptjs");

//add
const addStaff = async (req, res) => {
  try {
    const { name, email, password, phone, designation } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Valid name, email and password are required",
      });
    }

    const staffName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Invalid email format",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters long",
      });
    }

    const [existingUser] = await db.query(
      "SELECT user_id FROM users WHERE email = ?",
      [normalizedEmail],
    );

    if (existingUser.length > 0) {
      return res.status(409).json({
        message: "Email already exists",
      });
    }

    const hashPassword = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      `INSERT INTO users
            (name, email, password, phone, designation, role, status)
            VALUES (?, ?, ?, ?, ?, 'staff', 'active')`,
      [
        staffName,
        normalizedEmail,
        hashPassword,
        phone?.trim() || null,
        designation?.trim() || null,
      ],
    );

    return res.status(201).json({
      message: "Staff added successfully",
      staff: {
        user_id: result.insertId,
        name: staffName,
        email: normalizedEmail,
        phone: phone?.trim() || null,
        designation: designation?.trim() || null,
        role: "staff",
        status: "active",
      },
    });
  } catch (error) {
    console.error("Add staff error:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Email or phone number already exists",
      });
    }

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

//get

const getAllStaff = async (req, res) => {
  try {
    const [staff] = await db.query(
      `SELECT user_id, name, email, phone, designation, role, status
             FROM users
             WHERE role = 'staff'
             ORDER BY user_id DESC`,
    );

    res.status(200).json({
      message: "Staff fetched successfully",
      count: staff.length,
      staff: staff,
    });
  } catch (error) {
    console.error("Get all staff error:", error);

    res.status(500).json({
      message: "Internal server error",
    });
  }
};

//get by id

const getStaffById = async (req, res) => {
  try {
    const { staffId } = req.params;

    // Check whether staff ID is valid
    if (!Number.isInteger(Number(staffId)) || Number(staffId) <= 0) {
      return res.status(400).json({
        message: "Invalid staff ID",
      });
    }

    // Find staff by ID
    const [staff] = await db.query(
      `SELECT user_id, name, email, phone, designation, role, status
             FROM users
             WHERE user_id = ? AND role = 'staff'`,
      [staffId],
    );

    // Check whether staff exists
    if (staff.length === 0) {
      return res.status(404).json({
        message: "Staff not found",
      });
    }

    res.status(200).json({
      message: "Staff fetched successfully",
      staff: staff[0],
    });
  } catch (error) {
    console.error("Get staff by ID error:", error);

    res.status(500).json({
      message: "Internal server error",
    });
  }
};

//update staff

const updateStaff = async (req, res) => {
  try {
    const { staffId } = req.params;
    const { name, email, phone, designation } = req.body;

    // 1. Validate staff ID
    if (!/^[1-9]\d*$/.test(staffId)) {
      return res.status(400).json({ message: "Invalid staff ID" });
    }

    // 2. Ensure at least one field is provided
    if (
      name === undefined &&
      email === undefined &&
      phone === undefined &&
      designation === undefined
    ) {
      return res.status(400).json({
        message: "At least one field is required for update",
      });
    }

    // 3. Validate individual fields with clear error messages
    let cleanName = null;
    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ message: "Invalid name" });
      }
      cleanName = name.trim();
    }

    let cleanEmail = null;
    if (email !== undefined) {
      if (
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ) {
        return res.status(400).json({ message: "Invalid email format" });
      }
      cleanEmail = email.trim().toLowerCase();
    }

    let cleanPhone = null;
    if (phone !== undefined) {
      const phoneStr = String(phone).trim();
      if (!/^\d{10}$/.test(phoneStr)) {
        return res.status(400).json({
          message: "Phone number must be 10 digits",
        });
      }
      cleanPhone = phoneStr;
    }

    let cleanDesignation = null;
    if (designation !== undefined) {
      if (typeof designation !== "string" || !designation.trim()) {
        return res.status(400).json({ message: "Invalid designation" });
      }
      cleanDesignation = designation.trim();
    }

    // 4. Check whether staff exists
    const [existingStaff] = await db.query(
      "SELECT user_id FROM users WHERE user_id = ? AND role = 'staff'",
      [staffId],
    );

    if (existingStaff.length === 0) {
      return res.status(404).json({ message: "Staff not found" });
    }

    // 5. Check duplicate email (if provided)
    if (cleanEmail !== null) {
      const [emailExists] = await db.query(
        "SELECT user_id FROM users WHERE email = ? AND user_id != ?",
        [cleanEmail, staffId],
      );

      if (emailExists.length > 0) {
        return res.status(409).json({ message: "Email already exists" });
      }
    }

    // 6. Check duplicate phone (if provided)
    if (cleanPhone !== null) {
      const [phoneExists] = await db.query(
        "SELECT user_id FROM users WHERE phone = ? AND user_id != ?",
        [cleanPhone, staffId],
      );

      if (phoneExists.length > 0) {
        return res.status(409).json({ message: "Phone number already exists" });
      }
    }

    // 7. Update staff details
    await db.query(
      `UPDATE users
       SET
         name = COALESCE(?, name),
         email = COALESCE(?, email),
         phone = COALESCE(?, phone),
         designation = COALESCE(?, designation)
       WHERE user_id = ? AND role = 'staff'`,
      [cleanName, cleanEmail, cleanPhone, cleanDesignation, staffId],
    );

    return res.status(200).json({
      message: "Staff updated successfully",
    });
  } catch (error) {
    console.error("Update staff error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

//deactive staff

const deactivateStaff = async (req, res) => {
  try {
    const { staffId } = req.params;

    // Validate staff ID
    if (!/^[1-9]\d*$/.test(staffId)) {
      return res.status(400).json({
        message: "Invalid staff ID",
      });
    }

    // Check whether staff exists
    const [existingStaff] = await db.query(
      "SELECT user_id, status FROM users WHERE user_id = ? AND role = 'staff'",
      [staffId],
    );

    if (existingStaff.length === 0) {
      return res.status(404).json({
        message: "Staff not found",
      });
    }

    // Check whether already inactive
    if (existingStaff[0].status === "inactive") {
      return res.status(400).json({
        message: "Staff is already inactive",
      });
    }

    // Deactivate staff
    await db.query(
      "UPDATE users SET status = 'inactive' WHERE user_id = ? AND role = 'staff'",
      [staffId],
    );

    res.status(200).json({
      message: "Staff deactivated successfully",
    });
  } catch (error) {
    console.error("Deactivate staff error:", error);

    res.status(500).json({
      message: "Internal server error",
    });
  }
};

//active staff

const activateStaff = async (req, res) => {
  try {
    const { staffId } = req.params;

    // Validate staff ID
    if (!/^[1-9]\d*$/.test(staffId)) {
      return res.status(400).json({
        message: "Invalid staff ID",
      });
    }

    // Check whether staff exists
    const [existingStaff] = await db.query(
      "SELECT user_id, status FROM users WHERE user_id = ? AND role = 'staff'",
      [staffId],
    );

    if (existingStaff.length === 0) {
      return res.status(404).json({
        message: "Staff not found",
      });
    }

    // Check whether already active
    if (existingStaff[0].status === "active") {
      return res.status(400).json({
        message: "Staff is already active",
      });
    }

    // Activate staff
    await db.query(
      "UPDATE users SET status = 'active' WHERE user_id = ? AND role = 'staff'",
      [staffId],
    );

    res.status(200).json({
      message: "Staff activated successfully",
    });
  } catch (error) {
    console.error("Activate staff error:", error);

    res.status(500).json({
      message: "Internal server error",
    });
  }
};

module.exports = {
  addStaff,
  getAllStaff,
  getStaffById,
  updateStaff,
  deactivateStaff,
  activateStaff,
};
