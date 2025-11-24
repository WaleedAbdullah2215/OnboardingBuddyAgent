const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');

// Generate reports
router.post('/generate/daily', reportController.generateDailyReport);
router.post('/generate/weekly', reportController.generateWeeklyReport);
router.post('/generate/monthly', reportController.generateMonthlyReport);
router.post('/generate/custom', reportController.generateCustomReport);

// Get reports
router.get('/', reportController.getAllReports);
router.get('/:reportId', reportController.getReportById);

// Get department statistics
router.get('/stats/departments', reportController.getDepartmentStats);

module.exports = router;