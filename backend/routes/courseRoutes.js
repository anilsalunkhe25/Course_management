
const express = require('express');
const router = express.Router();

const { createCourse} = require('../controllers/courseController');

// POST - Create a new course 
router.post('/add', createCourse);



module.exports = router;
