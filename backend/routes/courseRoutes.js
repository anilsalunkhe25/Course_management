
const express = require('express');
const router = express.Router();

const { createCourse, getAllCourses, getCourseById } = require('../controllers/courseController');

// POST - Create a new course 
router.post('/', createCourse);//http://localhost:5000/api/v1/courses
//get - get all courses
router.get('/', getAllCourses);//http://localhost:5000/api/v1/courses
//get - get course by it's id
router.get('/:id', getCourseById)////http://localhost:5000/api/v1/courses/id

module.exports = router;
