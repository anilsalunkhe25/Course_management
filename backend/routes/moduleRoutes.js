const express = require('express');
const router = express.Router();

const {
    createModule,
    getAllModules,
    searchModules,
    getModulesByCourseId,
    getModuleById,
    updateModule,
    updateModuleStatus,
    deleteModule
} = require('../controllers/moduleController');

// POST /api/v1/modules - Create a new module under an existing course
router.post('/', createModule);

// GET /api/v1/modules - Get all modules (supports search, filter, and sort query params)
router.get('/', getAllModules);

// GET /api/v1/modules/search?q=keyword - Search modules (must be before /:id)
router.get('/search', searchModules);

// GET /api/v1/modules/course/:courseId - Get all modules for a course (must be before /:id)
router.get('/course/:courseId', getModulesByCourseId);

// GET /api/v1/modules/:id - Get a module by ID
router.get('/:id', getModuleById);

// PUT /api/v1/modules/:id - Update module details
router.put('/:id', updateModule);

// PATCH /api/v1/modules/:id/status - Update module status
router.patch('/:id/status', updateModuleStatus);

// DELETE /api/v1/modules/:id - Delete a module
router.delete('/:id', deleteModule);

module.exports = router;
