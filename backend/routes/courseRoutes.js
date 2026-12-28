
const express = require('express');
const router = express.Router();

const { createCourse, getAllCourses, getCourseById, updateCourse, deleteCourse } = require('../controllers/courseController');

// POST - Create a new course 
router.post('/', createCourse);//http://localhost:5000/api/v1/courses
//get - get all courses
router.get('/', getAllCourses);//http://localhost:5000/api/v1/courses
//get - get course by it's id
router.get('/:id', getCourseById);////http://localhost:5000/api/v1/courses/id
//put - update course by it's id
router.put('/:id', updateCourse);
//delete - delete course by it's id 
router.delete('/:id', deleteCourse);

module.exports = router;
