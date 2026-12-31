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

router.post('/', createModule);

router.get('/', getAllModules);

router.get('/search', searchModules);

router.get('/course/:courseId', getModulesByCourseId);

router.get('/:id', getModuleById);

router.put('/:id', updateModule);

router.patch('/:id/status', updateModuleStatus);

router.delete('/:id', deleteModule);

module.exports = router;
