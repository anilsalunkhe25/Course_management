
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



module.exports = {
    createCourse
};
