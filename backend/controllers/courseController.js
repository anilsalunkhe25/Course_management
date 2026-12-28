
const db = require('../config/db');

// Create a new course
const createCourse = async (req, res) => {
    try {
        const {
            course_name,
            description,
            start_date,
            end_date,
            total_planned_hours,
            status
        } = req.body;

        // Validate required fields
        if (
            !course_name ||
            !start_date ||
            !end_date ||
            total_planned_hours === undefined ||
            total_planned_hours === null
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please provide all required fields'
            });
        }

        // Validate course name
        if (typeof course_name !== 'string' || !course_name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Course name must be a valid string'
            });
        }

        if (course_name.trim().length > 150) {
            return res.status(400).json({
                success: false,
                message: 'Course name cannot exceed 150 characters'
            });
        }

        // Validate dates (expected format: YYYY-MM-DD)
        const datePattern = /^\d{4}-\d{2}-\d{2}$/;

        const isValidDate = (date) => {
            if (typeof date !== 'string' || !datePattern.test(date)) {
                return false;
            }

            const parsedDate = new Date(`${date}T00:00:00Z`);

            return !Number.isNaN(parsedDate.getTime()) &&
                parsedDate.toISOString().slice(0, 10) === date;
        };

        if (!isValidDate(start_date) || !isValidDate(end_date)) {
            return res.status(400).json({
                success: false,
                message: 'Dates must be valid and use YYYY-MM-DD format'
            });
        }

        if (end_date < start_date) {
            return res.status(400).json({
                success: false,
                message: 'End date cannot be before start date'
            });
        }

        // Validate planned hours
        const plannedHours = Number(total_planned_hours);

        if (!Number.isFinite(plannedHours) || plannedHours <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Total planned hours must be greater than zero'
            });
        }

        // Validate status
        const allowedStatuses = ['upcoming', 'ongoing', 'completed'];

        if (status !== undefined && !allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid course status'
            });
        }

        // Insert course into database
        const sql = `
            INSERT INTO courses
            (
                course_name,
                description,
                start_date,
                end_date,
                total_planned_hours,
                status
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        const values = [
            course_name.trim(),
            description ?? null,
            start_date,
            end_date,
            plannedHours,
            status ?? 'upcoming'
        ];

        const [result] = await db.query(sql, values);

        return res.status(201).json({
            success: true,
            message: 'Course created successfully',
            data: {
                course_id: result.insertId,
                course_name: course_name.trim(),
                description: description ?? null,
                start_date,
                end_date,
                total_planned_hours: plannedHours,
                status: status ?? 'upcoming'
            }
        });

    } catch (error) {
        console.error('Create course error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to create course'
        });
    }
};

//get all courses - get request creation 

const getAllCourses = async (req, res) => {
    try {
        const [courses] = await db.query(
            'SELECT * FROM courses ORDER BY course_id DESC'
        );

        res.status(200).json({
            success: true,
            message: 'Courses fetched successfully',
            count: courses.length,
            data: courses
        });

    } catch (error) {
        console.error('Get courses error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Failed to fetch courses'
        });
    }
};

// get request - get course by it's course_id
const getCourseById = async (req, res) => {
    try {
        const { id } = req.params;

        const [course] = await db.query(
            'SELECT * FROM courses WHERE course_id = ?',
            [id]
        );

        if (course.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Course fetched successfully',
            data: course[0]
        });

    } catch (error) {
        console.error('Get course by ID error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Failed to fetch course'
        });
    }
};

//put - update course by id 

const updateCourse = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            course_name,
            description,
            start_date,
            end_date,
            total_planned_hours,
            status
        } = req.body;

        // Check whether course exists
        const [existingCourse] = await db.query(
            'SELECT * FROM courses WHERE course_id = ?',
            [id]
        );

        if (existingCourse.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // Update course
        const [result] = await db.query(
            `UPDATE courses
             SET course_name = ?,
                 description = ?,
                 start_date = ?,
                 end_date = ?,
                 total_planned_hours = ?,
                 status = ?
             WHERE course_id = ?`,
            [
                course_name,
                description,
                start_date,
                end_date,
                total_planned_hours,
                status,
                id
            ]
        );

        res.status(200).json({
            success: true,
            message: 'Course updated successfully'
        });

    } catch (err) {
        console.log('Update course error:', err.message);

        res.status(500).json({
            success: false,
            message: 'Failed to update course'
        });
    }
};


//delete - delete course by id

const deleteCourse = async (req, res) => {
    try {
        const { id } = req.params;

        // Check whether course exists
        const [existingCourse] = await db.query(
            'SELECT * FROM courses WHERE course_id = ?',
            [id]
        );

        if (existingCourse.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // Delete course
        await db.query(
            'DELETE FROM courses WHERE course_id = ?',
            [id]
        );

        res.status(200).json({
            success: true,
            message: 'Course deleted successfully'
        });

    } catch (err) {
        console.log('Delete course error:', err.message);

        res.status(500).json({
            success: false,
            message: 'Failed to delete course'
        });
    }
};


module.exports = {
    createCourse,
    getAllCourses,
    getCourseById,
    updateCourse,
    deleteCourse
};
