
const express = require('express');
const router = express.Router();

const {
    createCourse,
    getAllCourses,
    getCourseById,
    updateCourse,
    deleteCourse
} = require('../controllers/courseController');

const verifyToken = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');

// POST - Create a new course (Admin only)
router.post(
    '/add',
    verifyToken,
    authorizeRoles('admin'),
    createCourse
);

// GET - Display all courses (Admin and Staff)
router.get(
    '/all',
    verifyToken,
    authorizeRoles('admin', 'staff'),
    getAllCourses
);

// GET - Display course by ID (Admin and Staff)
router.get(
    '/:courseId',
    verifyToken,
    authorizeRoles('admin', 'staff'),
    getCourseById
);

// PUT - Update course (Admin only)
router.put(
    '/update/:courseId',
    verifyToken,
    authorizeRoles('admin'),
    updateCourse
);
// DELETE - Delete course (Admin only)
router.delete(
    '/delete/:courseId',
    verifyToken,
    authorizeRoles('admin'),
    deleteCourse
);

module.exports = router;
