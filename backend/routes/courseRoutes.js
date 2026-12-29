const express = require('express');
const router = express.Router();

const { createCourse } = require('../controllers/courseController');

// POST - Create a new course
router.post('/', createCourse);

module.exports = router;
