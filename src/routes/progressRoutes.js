const express = require('express');
const router = express.Router();
const progressController = require('../controllers/progressController');

// Assign tasks to employee
router.post('/assign/:employeeId', progressController.assignTasks);

// Update task status
router.put('/task/:taskId/status', progressController.updateTaskStatus);

// Get employee progress summary
router.get('/employee/:employeeId', progressController.getEmployeeProgress);

// Get pending alerts
router.get('/alerts', progressController.getPendingAlerts);

// Get overall progress summary
router.get('/summary', progressController.getOverallProgress);

module.exports = router;