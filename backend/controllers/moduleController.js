const db = require('../config/db');

// Allowed module statuses matching the updated modules table ENUM in course_management.sql
const ALLOWED_STATUSES = ['upcoming', 'ongoing', 'completed'];

// Max value supported by DECIMAL(8,2) for planned_hours
const MAX_PLANNED_HOURS = 999999.99;

// Allowed columns for sorting query results (prevents SQL injection in ORDER BY)
const ALLOWED_SORT_COLUMNS = {
    module_id: 'm.module_id',
    module_name: 'm.module_name',
    planned_hours: 'm.planned_hours',
    status: 'm.status',
    course_id: 'm.course_id'
};

// Helper: parse and validate a positive integer ID (e.g., module_id, course_id)
const parsePositiveInt = (value) => {
    if (value === undefined || value === null || String(value).trim() === '') {
        return null;
    }

    const raw = String(value).trim();

    if (!/^\d+$/.test(raw)) {
        return null;
    }

    const parsed = Number(raw);

    if (!Number.isSafeInteger(parsed) || parsed <= 0) {
        return null;
    }

    return parsed;
};

// Helper: parse and validate a positive decimal value for planned_hours
const parsePlannedHours = (value) => {
    if (value === undefined || value === null || value === '' || typeof value === 'boolean') {
        return null;
    }

    const parsed = Number(value);

    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > MAX_PLANNED_HOURS) {
        return null;
    }

    // Round check: planned_hours column is DECIMAL(8,2)
    return Math.round(parsed * 100) / 100;
};

// Helper: validate description field (optional text or null)
const normalizeDescription = (value) => {
    if (value === undefined || value === null) {
        return { valid: true, value: null };
    }

    if (typeof value !== 'string') {
        return { valid: false, value: null };
    }

    const trimmed = value.trim();
    return { valid: true, value: trimmed || null };
};

// Helper: escape LIKE wildcards so user search text is matched literally
const escapeLikePattern = (term) => term.replace(/[\\%_]/g, '\\$&');

// POST /api/v1/modules - Create a new module under an existing course
const createModule = async (req, res) => {
    try {
        const {
            course_id,
            module_name,
            description,
            planned_hours,
            status
        } = req.body || {};

        // Validate required fields
        if (
            course_id === undefined ||
            course_id === null ||
            module_name === undefined ||
            module_name === null ||
            planned_hours === undefined ||
            planned_hours === null
        ) {
            return res.status(400).json({
                success: false,
                message: 'course_id, module_name and planned_hours are required'
            });
        }

        const parsedCourseId = parsePositiveInt(course_id);

        if (!parsedCourseId) {
            return res.status(400).json({
                success: false,
                message: 'course_id must be a valid positive integer'
            });
        }

        if (typeof module_name !== 'string' || !module_name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'module_name must be a valid non-empty string'
            });
        }

        const trimmedName = module_name.trim();

        if (trimmedName.length > 150) {
            return res.status(400).json({
                success: false,
                message: 'module_name cannot exceed 150 characters'
            });
        }

        const normalizedDesc = normalizeDescription(description);

        if (!normalizedDesc.valid) {
            return res.status(400).json({
                success: false,
                message: 'description must be a string or null'
            });
        }

        const parsedHours = parsePlannedHours(planned_hours);

        if (parsedHours === null) {
            return res.status(400).json({
                success: false,
                message: 'planned_hours must be a valid number greater than 0 and up to 999999.99'
            });
        }

        const moduleStatus = status === undefined ? 'upcoming' : status;

        if (!ALLOWED_STATUSES.includes(moduleStatus)) {
            return res.status(400).json({
                success: false,
                message: `Invalid status. Allowed values: ${ALLOWED_STATUSES.join(', ')}`
            });
        }

        // Verify the parent course exists before inserting the module
        const [courseRows] = await db.query(
            'SELECT course_id, course_name FROM courses WHERE course_id = ?',
            [parsedCourseId]
        );

        if (courseRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // Insert module linked to the existing course via course_id foreign key
        const [result] = await db.query(
            `INSERT INTO modules
            (
                course_id,
                module_name,
                description,
                planned_hours,
                status
            )
            VALUES (?, ?, ?, ?, ?)`,
            [
                parsedCourseId,
                trimmedName,
                normalizedDesc.value,
                parsedHours,
                moduleStatus
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Module created successfully',
            data: {
                module_id: result.insertId,
                course_id: parsedCourseId,
                course_name: courseRows[0].course_name,
                module_name: trimmedName,
                description: normalizedDesc.value,
                planned_hours: parsedHours,
                status: moduleStatus
            }
        });
    } catch (error) {
        console.error('Create module error:', error.message);

        if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.code === 'ER_NO_REFERENCED_ROW') {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Failed to create module'
        });
    }
};

// GET /api/v1/modules - Get all modules with optional search, filter, and sorting
const getAllModules = async (req, res) => {
    try {
        const {
            course_id,
            status,
            search,
            min_hours,
            max_hours,
            sort_by,
            order
        } = req.query;

        const conditions = [];
        const params = [];

        // Filter by course_id
        if (course_id !== undefined && String(course_id).trim() !== '') {
            const parsedCourseId = parsePositiveInt(course_id);

            if (!parsedCourseId) {
                return res.status(400).json({
                    success: false,
                    message: 'course_id query parameter must be a valid positive integer'
                });
            }

            conditions.push('m.course_id = ?');
            params.push(parsedCourseId);
        }

        // Filter by status
        if (status !== undefined && String(status).trim() !== '') {
            const normalizedStatus = String(status).trim().toLowerCase();

            if (!ALLOWED_STATUSES.includes(normalizedStatus)) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid status filter. Allowed values: ${ALLOWED_STATUSES.join(', ')}`
                });
            }

            conditions.push('m.status = ?');
            params.push(normalizedStatus);
        }

        // Search by module name, module description, or parent course name
        if (search !== undefined && String(search).trim() !== '') {
            const likeTerm = `%${escapeLikePattern(String(search).trim())}%`;
            conditions.push(
                "(m.module_name LIKE ? ESCAPE '\\\\' OR m.description LIKE ? ESCAPE '\\\\' OR c.course_name LIKE ? ESCAPE '\\\\')"
            );
            params.push(likeTerm, likeTerm, likeTerm);
        }

        // Filter by minimum planned hours
        if (min_hours !== undefined && String(min_hours).trim() !== '') {
            const parsedMinHours = Number(min_hours);

            if (!Number.isFinite(parsedMinHours) || parsedMinHours < 0) {
                return res.status(400).json({
                    success: false,
                    message: 'min_hours must be a valid non-negative number'
                });
            }

            conditions.push('m.planned_hours >= ?');
            params.push(parsedMinHours);
        }

        // Filter by maximum planned hours
        if (max_hours !== undefined && String(max_hours).trim() !== '') {
            const parsedMaxHours = Number(max_hours);

            if (!Number.isFinite(parsedMaxHours) || parsedMaxHours <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'max_hours must be a valid number greater than 0'
                });
            }

            conditions.push('m.planned_hours <= ?');
            params.push(parsedMaxHours);
        }

        if (
            min_hours !== undefined &&
            String(min_hours).trim() !== '' &&
            max_hours !== undefined &&
            String(max_hours).trim() !== '' &&
            Number(min_hours) > Number(max_hours)
        ) {
            return res.status(400).json({
                success: false,
                message: 'min_hours cannot be greater than max_hours'
            });
        }

        // Safe allowlisted sorting (defaults to module_id DESC to match Course Management)
        let sortColumn = 'm.module_id';
        if (sort_by !== undefined && String(sort_by).trim() !== '') {
            const key = String(sort_by).trim().toLowerCase();

            if (!ALLOWED_SORT_COLUMNS[key]) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid sort_by. Allowed values: ${Object.keys(ALLOWED_SORT_COLUMNS).join(', ')}`
                });
            }

            sortColumn = ALLOWED_SORT_COLUMNS[key];
        }

        let sortOrder = 'DESC';
        if (order !== undefined && String(order).trim() !== '') {
            const normalizedOrder = String(order).trim().toUpperCase();

            if (normalizedOrder !== 'ASC' && normalizedOrder !== 'DESC') {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid order. Allowed values: ASC, DESC'
                });
            }

            sortOrder = normalizedOrder;
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const [modules] = await db.query(
            `SELECT
                m.module_id,
                m.course_id,
                c.course_name,
                c.status AS course_status,
                m.module_name,
                m.description,
                m.planned_hours,
                m.status
             FROM modules m
             INNER JOIN courses c ON m.course_id = c.course_id
             ${whereClause}
             ORDER BY ${sortColumn} ${sortOrder}`,
            params
        );

        return res.status(200).json({
            success: true,
            message: 'Modules fetched successfully',
            count: modules.length,
            data: modules
        });
    } catch (error) {
        console.error('Get modules error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch modules'
        });
    }
};

// GET /api/v1/modules/search?q=keyword - Dedicated search endpoint for modules
const searchModules = async (req, res) => {
    try {
        const keyword = req.query.q ?? req.query.search;

        if (keyword === undefined || String(keyword).trim() === '') {
            return res.status(400).json({
                success: false,
                message: 'Search keyword (q) is required'
            });
        }

        const likeTerm = `%${escapeLikePattern(String(keyword).trim())}%`;
        const conditions = [
            "(m.module_name LIKE ? ESCAPE '\\\\' OR m.description LIKE ? ESCAPE '\\\\' OR c.course_name LIKE ? ESCAPE '\\\\')"
        ];
        const params = [likeTerm, likeTerm, likeTerm];

        // Optional course_id filter along with search
        if (req.query.course_id !== undefined && String(req.query.course_id).trim() !== '') {
            const parsedCourseId = parsePositiveInt(req.query.course_id);

            if (!parsedCourseId) {
                return res.status(400).json({
                    success: false,
                    message: 'course_id query parameter must be a valid positive integer'
                });
            }

            conditions.push('m.course_id = ?');
            params.push(parsedCourseId);
        }

        // Optional status filter along with search
        if (req.query.status !== undefined && String(req.query.status).trim() !== '') {
            const normalizedStatus = String(req.query.status).trim().toLowerCase();

            if (!ALLOWED_STATUSES.includes(normalizedStatus)) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid status filter. Allowed values: ${ALLOWED_STATUSES.join(', ')}`
                });
            }

            conditions.push('m.status = ?');
            params.push(normalizedStatus);
        }

        const [modules] = await db.query(
            `SELECT
                m.module_id,
                m.course_id,
                c.course_name,
                c.status AS course_status,
                m.module_name,
                m.description,
                m.planned_hours,
                m.status
             FROM modules m
             INNER JOIN courses c ON m.course_id = c.course_id
             WHERE ${conditions.join(' AND ')}
             ORDER BY m.module_id DESC`,
            params
        );

        return res.status(200).json({
            success: true,
            message: 'Modules searched successfully',
            count: modules.length,
            data: modules
        });
    } catch (error) {
        console.error('Search modules error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to search modules'
        });
    }
};

// GET /api/v1/modules/course/:courseId - Get all modules belonging to a specific course
const getModulesByCourseId = async (req, res) => {
    try {
        const parsedCourseId = parsePositiveInt(req.params.courseId);

        if (!parsedCourseId) {
            return res.status(400).json({
                success: false,
                message: 'courseId must be a valid positive integer'
            });
        }

        // Verify course exists so invalid course IDs return 404 instead of an empty list
        const [courseRows] = await db.query(
            'SELECT course_id, course_name, status FROM courses WHERE course_id = ?',
            [parsedCourseId]
        );

        if (courseRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        const conditions = ['m.course_id = ?'];
        const params = [parsedCourseId];

        // Optional status filter within the course
        if (req.query.status !== undefined && String(req.query.status).trim() !== '') {
            const normalizedStatus = String(req.query.status).trim().toLowerCase();

            if (!ALLOWED_STATUSES.includes(normalizedStatus)) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid status filter. Allowed values: ${ALLOWED_STATUSES.join(', ')}`
                });
            }

            conditions.push('m.status = ?');
            params.push(normalizedStatus);
        }

        // Optional search within the course
        if (req.query.search !== undefined && String(req.query.search).trim() !== '') {
            const likeTerm = `%${escapeLikePattern(String(req.query.search).trim())}%`;
            conditions.push("(m.module_name LIKE ? ESCAPE '\\\\' OR m.description LIKE ? ESCAPE '\\\\')");
            params.push(likeTerm, likeTerm);
        }

        const [modules] = await db.query(
            `SELECT
                m.module_id,
                m.course_id,
                m.module_name,
                m.description,
                m.planned_hours,
                m.status
             FROM modules m
             WHERE ${conditions.join(' AND ')}
             ORDER BY m.module_id ASC`,
            params
        );

        return res.status(200).json({
            success: true,
            message: 'Course modules fetched successfully',
            course: courseRows[0],
            count: modules.length,
            data: modules
        });
    } catch (error) {
        console.error('Get modules by course ID error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch modules for the course'
        });
    }
};

// GET /api/v1/modules/:id - Get a single module by module_id
const getModuleById = async (req, res) => {
    try {
        const moduleId = parsePositiveInt(req.params.id);

        if (!moduleId) {
            return res.status(400).json({
                success: false,
                message: 'Module ID must be a valid positive integer'
            });
        }

        const [rows] = await db.query(
            `SELECT
                m.module_id,
                m.course_id,
                c.course_name,
                c.status AS course_status,
                m.module_name,
                m.description,
                m.planned_hours,
                m.status
             FROM modules m
             INNER JOIN courses c ON m.course_id = c.course_id
             WHERE m.module_id = ?`,
            [moduleId]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Module not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Module fetched successfully',
            data: rows[0]
        });
    } catch (error) {
        console.error('Get module by ID error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch module'
        });
    }
};

// PUT /api/v1/modules/:id - Update module details (supports full or partial fields)
const updateModule = async (req, res) => {
    try {
        const moduleId = parsePositiveInt(req.params.id);

        if (!moduleId) {
            return res.status(400).json({
                success: false,
                message: 'Module ID must be a valid positive integer'
            });
        }

        const {
            course_id,
            module_name,
            description,
            planned_hours,
            status
        } = req.body || {};

        // Require at least one updatable field
        if (
            course_id === undefined &&
            module_name === undefined &&
            description === undefined &&
            planned_hours === undefined &&
            status === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: 'Provide at least one field to update (course_id, module_name, description, planned_hours, status)'
            });
        }

        // Check whether the module exists
        const [existingRows] = await db.query(
            'SELECT * FROM modules WHERE module_id = ?',
            [moduleId]
        );

        if (existingRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Module not found'
            });
        }

        const existingModule = existingRows[0];

        // Resolve and validate updated course_id
        let updatedCourseId = existingModule.course_id;
        if (course_id !== undefined) {
            const parsedCourseId = parsePositiveInt(course_id);

            if (!parsedCourseId) {
                return res.status(400).json({
                    success: false,
                    message: 'course_id must be a valid positive integer'
                });
            }

            const [courseRows] = await db.query(
                'SELECT course_id FROM courses WHERE course_id = ?',
                [parsedCourseId]
            );

            if (courseRows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Course not found'
                });
            }

            updatedCourseId = parsedCourseId;
        }

        // Resolve and validate updated module_name
        let updatedName = existingModule.module_name;
        if (module_name !== undefined) {
            if (typeof module_name !== 'string' || !module_name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: 'module_name must be a valid non-empty string'
                });
            }

            updatedName = module_name.trim();

            if (updatedName.length > 150) {
                return res.status(400).json({
                    success: false,
                    message: 'module_name cannot exceed 150 characters'
                });
            }
        }

        // Resolve and validate updated description
        let updatedDescription = existingModule.description;
        if (description !== undefined) {
            const normalizedDesc = normalizeDescription(description);

            if (!normalizedDesc.valid) {
                return res.status(400).json({
                    success: false,
                    message: 'description must be a string or null'
                });
            }

            updatedDescription = normalizedDesc.value;
        }

        // Resolve and validate updated planned_hours
        let updatedPlannedHours = existingModule.planned_hours;
        if (planned_hours !== undefined) {
            const parsedHours = parsePlannedHours(planned_hours);

            if (parsedHours === null) {
                return res.status(400).json({
                    success: false,
                    message: 'planned_hours must be a valid number greater than 0 and up to 999999.99'
                });
            }

            updatedPlannedHours = parsedHours;
        }

        // Resolve and validate updated status
        let updatedStatus = existingModule.status;
        if (status !== undefined) {
            if (!ALLOWED_STATUSES.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid status. Allowed values: ${ALLOWED_STATUSES.join(', ')}`
                });
            }

            updatedStatus = status;
        }

        await db.query(
            `UPDATE modules
             SET course_id = ?,
                 module_name = ?,
                 description = ?,
                 planned_hours = ?,
                 status = ?
             WHERE module_id = ?`,
            [
                updatedCourseId,
                updatedName,
                updatedDescription,
                updatedPlannedHours,
                updatedStatus,
                moduleId
            ]
        );

        // Fetch the updated module along with its parent course details
        const [updatedRows] = await db.query(
            `SELECT
                m.module_id,
                m.course_id,
                c.course_name,
                c.status AS course_status,
                m.module_name,
                m.description,
                m.planned_hours,
                m.status
             FROM modules m
             INNER JOIN courses c ON m.course_id = c.course_id
             WHERE m.module_id = ?`,
            [moduleId]
        );

        return res.status(200).json({
            success: true,
            message: 'Module updated successfully',
            data: updatedRows[0]
        });
    } catch (error) {
        console.error('Update module error:', error.message);

        if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.code === 'ER_NO_REFERENCED_ROW') {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Failed to update module'
        });
    }
};

// PATCH /api/v1/modules/:id/status - Update only a module's status
const updateModuleStatus = async (req, res) => {
    try {
        const moduleId = parsePositiveInt(req.params.id);

        if (!moduleId) {
            return res.status(400).json({
                success: false,
                message: 'Module ID must be a valid positive integer'
            });
        }

        const { status } = req.body || {};

        if (!status || !ALLOWED_STATUSES.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Invalid status. Allowed values: ${ALLOWED_STATUSES.join(', ')}`
            });
        }

        // Check whether the module exists
        const [existingRows] = await db.query(
            'SELECT module_id, course_id, module_name, status FROM modules WHERE module_id = ?',
            [moduleId]
        );

        if (existingRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Module not found'
            });
        }

        await db.query(
            'UPDATE modules SET status = ? WHERE module_id = ?',
            [status, moduleId]
        );

        return res.status(200).json({
            success: true,
            message: 'Module status updated successfully',
            data: {
                ...existingRows[0],
                status
            }
        });
    } catch (error) {
        console.error('Update module status error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Failed to update module status'
        });
    }
};

// DELETE /api/v1/modules/:id - Delete a module by module_id
const deleteModule = async (req, res) => {
    try {
        const moduleId = parsePositiveInt(req.params.id);

        if (!moduleId) {
            return res.status(400).json({
                success: false,
                message: 'Module ID must be a valid positive integer'
            });
        }

        // Check whether the module exists
        const [existingRows] = await db.query(
            'SELECT module_id, module_name FROM modules WHERE module_id = ?',
            [moduleId]
        );

        if (existingRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Module not found'
            });
        }

        await db.query(
            'DELETE FROM modules WHERE module_id = ?',
            [moduleId]
        );

        return res.status(200).json({
            success: true,
            message: 'Module deleted successfully',
            data: existingRows[0]
        });
    } catch (error) {
        console.error('Delete module error:', error.message);

        // Handles foreign key restrictions when schedules or weekly_schedules reference this module
        if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
            return res.status(409).json({
                success: false,
                message: 'Cannot delete module because it is referenced by existing schedules or weekly schedules'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Failed to delete module'
        });
    }
};

module.exports = {
    createModule,
    getAllModules,
    searchModules,
    getModulesByCourseId,
    getModuleById,
    updateModule,
    updateModuleStatus,
    deleteModule
};
