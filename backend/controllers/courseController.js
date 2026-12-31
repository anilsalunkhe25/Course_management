
const db = require('../config/db');

// Allowed course statuses
const allowedStatuses = [
    'upcoming',
    'ongoing',
    'completed'
];

// Validate course name
const isValidCourseName = (name) => {
    return typeof name === 'string' &&
        name.trim().length > 0 &&
        name.trim().length <= 150;
};

// Validate description
const isValidDescription = (description) => {
    return description === undefined ||
        description === null ||
        typeof description === 'string';
};

// Validate YYYY-MM-DD dates supported by MySQL
const isValidDate = (date) => {

    if (
        typeof date !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        return false;
    }

    const [year, month, day] = date.split('-').map(Number);

    if (year < 1000 || year > 9999) {
        return false;
    }

    if (month < 1 || month > 12) {
        return false;
    }

    const isLeapYear =
        (year % 4 === 0 && year % 100 !== 0) ||
        year % 400 === 0;

    const daysInMonth = [
        31,
        isLeapYear ? 29 : 28,
        31, 30, 31, 30,
        31, 31, 30, 31, 30, 31
    ];

    return day >= 1 && day <= daysInMonth[month - 1];
};

// Validate course dates
const isValidCourseDates = (startDate, endDate) => {

    return isValidDate(startDate) &&
        isValidDate(endDate) &&
        endDate >= startDate;
};

// Validate DECIMAL(8,2)
const isValidPlannedHours = (hours) => {

    if (
        typeof hours !== 'number' ||
        !Number.isFinite(hours)
    ) {
        return false;
    }

    const value = String(hours);

    if (!/^\d+(\.\d{1,2})?$/.test(value)) {
        return false;
    }

    return hours > 0 && hours <= 999999.99;
};


// ==========================================
// POST - Create a new course
// ==========================================

// ==========================================
// POST - Create a new course
// ==========================================

const createCourse = async (req, res) => {

    try {

        // Extract data from request body
        const {
            courseName,
            description,
            startDate,
            endDate,
            totalPlannedHours,
            status
        } = req.body;


        // 1. Validate required fields

        if (
            courseName === undefined ||
            startDate === undefined ||
            endDate === undefined ||
            totalPlannedHours === undefined
        ) {

            return res.status(400).json({
                success: false,
                message: 'Please provide all required fields: courseName, startDate, endDate and totalPlannedHours'
            });

        }


        // 2. Validate course name

        if (!isValidCourseName(courseName)) {

            return res.status(400).json({
                success: false,
                message: 'Course name must be a non-empty string with a maximum of 150 characters'
            });

        }


        // 3. Validate description

        if (!isValidDescription(description)) {

            return res.status(400).json({
                success: false,
                message: 'Description must be a string or null'
            });

        }


        // 4. Validate dates

        if (!isValidCourseDates(startDate, endDate)) {

            return res.status(400).json({
                success: false,
                message: 'Please provide valid dates in YYYY-MM-DD format. End date must be greater than or equal to start date'
            });

        }


        // 5. Validate total planned hours

        if (!isValidPlannedHours(totalPlannedHours)) {

            return res.status(400).json({
                success: false,
                message: 'Total planned hours must be positive, up to 999999.99, with a maximum of 2 decimal places'
            });

        }


        // 6. Validate course status

        if (
            status !== undefined &&
            !allowedStatuses.includes(status)
        ) {

            return res.status(400).json({
                success: false,
                message: 'Invalid course status. Allowed values: upcoming, ongoing, completed'
            });

        }


        // 7. Assign default values

        const courseStatus = status ?? 'upcoming';

        const courseDescription = description ?? null;


        // 8. Insert course into database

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


        // Map API fields to database columns

        const values = [
            courseName.trim(),
            courseDescription,
            startDate,
            endDate,
            totalPlannedHours,
            courseStatus
        ];


        const [result] = await db.execute(sql, values);


        // 9. Send successful response

        return res.status(201).json({

            success: true,

            message: 'Course created successfully',

            data: {
                courseId: result.insertId,
                courseName: courseName.trim(),
                description: courseDescription,
                startDate,
                endDate,
                totalPlannedHours,
                status: courseStatus
            }

        });


    } catch (error) {

        console.error('Create course error:', error);

        return res.status(500).json({

            success: false,

            message: 'Failed to create course'

        });

    }

};


// ==========================================
// GET - Display all courses
// ==========================================

const getAllCourses = async (req, res) => {
    try {

        // Fetch all courses from database
        const sql = `
            SELECT *
            FROM courses
            ORDER BY course_id ASC
        `;

        const [courses] = await db.execute(sql);

        // Send successful response
        return res.status(200).json({
            success: true,
            message: 'Courses fetched successfully',
            totalCourses: courses.length,
            data: courses
        });

    } catch (error) {

        console.error('Get all courses error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch courses'
        });

    }
};

// GET - Get Course By ID
const getCourseById = async (req, res) => {
    try {
        const { courseId } = req.params;

        // Validate course ID
        if (!/^[1-9]\d*$/.test(courseId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid course ID"
            });
        }

        // Fetch course from database
        const [course] = await db.query(
            "SELECT * FROM courses WHERE course_id = ?",
            [courseId]
        );

        // Check whether course exists
        if (course.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Course not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Course fetched successfully",
            data: course[0]
        });

    } catch (error) {
        console.error("Get course by ID error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// ==========================================
// PUT - Update an existing course
// ==========================================

const updateCourse = async (req, res) => {
    try {
        const { courseId } = req.params;

        // 1. Validate course ID
        if (!/^[1-9]\d*$/.test(courseId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid course ID'
            });
        }

        // 2. Check whether course exists
        const [existingCourses] = await db.execute(
            'SELECT * FROM courses WHERE course_id = ?',
            [courseId]
        );

        if (existingCourses.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        const existingCourse = existingCourses[0];

        // 3. Extract request body
        const {
            courseName,
            description,
            startDate,
            endDate,
            totalPlannedHours,
            status
        } = req.body || {};

        // 4. Check that at least one field is provided
        const allowedFields = [
            'courseName',
            'description',
            'startDate',
            'endDate',
            'totalPlannedHours',
            'status'
        ];

        const providedFields = Object.keys(req.body || {});

        if (providedFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide at least one field to update'
            });
        }

        // Reject unknown fields
        const invalidFields = providedFields.filter(
            field => !allowedFields.includes(field)
        );

        if (invalidFields.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Invalid fields: ${invalidFields.join(', ')}`
            });
        }

        // 5. Validate course name if provided
        if (
            courseName !== undefined &&
            !isValidCourseName(courseName)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Course name must be a non-empty string with a maximum of 150 characters'
            });
        }

        // 6. Validate description if provided
        if (
            description !== undefined &&
            !isValidDescription(description)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Description must be a string or null'
            });
        }

        // 7. Validate dates using both existing and updated values
        const finalStartDate = startDate !== undefined
            ? startDate
            : existingCourse.start_date;

        const finalEndDate = endDate !== undefined
            ? endDate
            : existingCourse.end_date;

        if (!isValidCourseDates(finalStartDate, finalEndDate)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide valid dates in YYYY-MM-DD format. End date must be greater than or equal to start date'
            });
        }

        // 8. Validate planned hours if provided
        if (
            totalPlannedHours !== undefined &&
            !isValidPlannedHours(totalPlannedHours)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Total planned hours must be positive, up to 999999.99, with a maximum of 2 decimal places'
            });
        }

        // 9. Validate status if provided
        if (
            status !== undefined &&
            !allowedStatuses.includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid course status. Allowed values: upcoming, ongoing, completed'
            });
        }

        // 10. Prepare dynamic update query
        const updates = [];
        const values = [];

        if (courseName !== undefined) {
            updates.push('course_name = ?');
            values.push(courseName.trim());
        }

        if (description !== undefined) {
            updates.push('description = ?');
            values.push(description);
        }

        if (startDate !== undefined) {
            updates.push('start_date = ?');
            values.push(startDate);
        }

        if (endDate !== undefined) {
            updates.push('end_date = ?');
            values.push(endDate);
        }

        if (totalPlannedHours !== undefined) {
            updates.push('total_planned_hours = ?');
            values.push(totalPlannedHours);
        }

        if (status !== undefined) {
            updates.push('status = ?');
            values.push(status);
        }

        // 11. Execute update query
        const sql = `
            UPDATE courses
            SET ${updates.join(', ')}
            WHERE course_id = ?
        `;

        values.push(courseId);

        await db.execute(sql, values);

        // 12. Fetch updated course
        const [updatedCourses] = await db.execute(
            'SELECT * FROM courses WHERE course_id = ?',
            [courseId]
        );

        // 13. Send successful response
        return res.status(200).json({
            success: true,
            message: 'Course updated successfully',
            data: updatedCourses[0]
        });

    } catch (error) {
        console.error('Update course error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to update course'
        });
    }
};

// ==========================================
// DELETE - Delete an existing course
// ==========================================

const deleteCourse = async (req, res) => {
    try {
        const { courseId } = req.params;

        // 1. Validate course ID
        if (!/^[1-9]\d*$/.test(courseId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid course ID'
            });
        }

        // 2. Check whether course exists
        const [existingCourses] = await db.execute(
            'SELECT course_id FROM courses WHERE course_id = ?',
            [courseId]
        );

        if (existingCourses.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // 3. Delete course
        const [result] = await db.execute(
            'DELETE FROM courses WHERE course_id = ?',
            [courseId]
        );

        return res.status(200).json({
            success: true,
            message: 'Course deleted successfully',
            deletedCourseId: Number(courseId)
        });

    } catch (error) {
        console.error('Delete course error:', error);

        // 4. Handle foreign key constraint error
        if (error.errno === 1451 || error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                success: false,
                message: 'Cannot delete this course because it is associated with modules or schedules'
            });
        }

        return res.status(500).json({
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
