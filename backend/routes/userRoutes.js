
const express = require('express');
const router = express.Router();

const { addStaff } = require('../controllers/userController');

router.post('/staff/add', addStaff);

module.exports = router;
