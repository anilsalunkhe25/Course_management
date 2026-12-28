
const db = require('../config/db');
const bcrypt = require('bcryptjs');

const addStaff = async (req, res) => {
    try {
        const { name, email, password, phone, designation } = req.body;

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            typeof email !== 'string' ||
            !email.trim() ||
            typeof password !== 'string' ||
            !password
        ) {
            return res.status(400).json({
                message: 'Valid name, email and password are required'
            });
        }

        const staffName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                message: 'Invalid email format'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: 'Password must be at least 8 characters long'
            });
        }

        const [existingUser] = await db.query(
            'SELECT user_id FROM users WHERE email = ?',
            [normalizedEmail]
        );

        if (existingUser.length > 0) {
            return res.status(409).json({
                message: 'Email already exists'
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
                designation?.trim() || null
            ]
        );

        return res.status(201).json({
            message: 'Staff added successfully',
            staff: {
                user_id: result.insertId,
                name: staffName,
                email: normalizedEmail,
                phone: phone?.trim() || null,
                designation: designation?.trim() || null,
                role: 'staff',
                status: 'active'
            }
        });

    } catch (error) {

        console.error('Add staff error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'Email or phone number already exists'
            });
        }

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
};

module.exports = { addStaff };
