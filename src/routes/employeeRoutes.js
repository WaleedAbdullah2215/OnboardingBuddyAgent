const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employeeController');

// CRUD operations for employees
router.post('/', employeeController.createEmployee);
router.get('/', employeeController.getAllEmployees);
router.get('/:employeeId', employeeController.getEmployeeById);
router.put('/:employeeId', employeeController.updateEmployee);
router.delete('/:employeeId', employeeController.deleteEmployee);

module.exports = router;