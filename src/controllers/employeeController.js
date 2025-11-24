const Employee = require('../models/Employee');
const Task = require('../models/Task');

//new EMP
exports.createEmployee = async (req, res) => {
  try {
    const { employeeId, name, email, department, position, joiningDate, manager } = req.body;

    if (!employeeId || !name || !email || !department || !position) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be provided'
      });
    }

    //alr exists or no
    const existingEmployee = await Employee.findOne({ 
      $or: [{ employeeId }, { email }] 
    });

    if (existingEmployee) {
      return res.status(400).json({
        success: false,
        message: 'Employee with this ID or email already exists'
      });
    }

    const employee = new Employee({
      employeeId,
      name,
      email,
      department,
      position,
      joiningDate: joiningDate || new Date(),
      manager,
      onboardingStartDate: new Date()
    });

    await employee.save();

    res.status(201).json({
      success: true,
      message: 'Employee created successfully',
      data: employee
    });

  } catch (error) {
    console.error('Error creating employee:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//Get all
exports.getAllEmployees = async (req, res) => {
  try {
    const { department, status, limit = 100 } = req.query;

    const query = {};
    if (department) query.department = department;
    if (status) query.onboardingStatus = status;

    const employees = await Employee.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.json({
      success: true,
      count: employees.length,
      data: employees
    });

  } catch (error) {
    console.error('Error fetching employees:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//Get by ID
exports.getEmployeeById = async (req, res) => {
  try {
    const { employeeId } = req.params;

    const employee = await Employee.findById(employeeId);

    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    //Get tasks
    const tasks = await Task.find({ employeeId: employee._id });

    res.json({
      success: true,
      data: {
        employee,
        tasks
      }
    });

  } catch (error) {
    console.error('Error fetching employee:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//update employee
exports.updateEmployee = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const updates = req.body;

    const employee = await Employee.findByIdAndUpdate(
      employeeId,
      updates,
      { new: true, runValidators: true }
    );

    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    res.json({
      success: true,
      message: 'Employee updated successfully',
      data: employee
    });

  } catch (error) {
    console.error('Error updating employee:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Delete 
exports.deleteEmployee = async (req, res) => {
  try {
    const { employeeId } = req.params;

    const employee = await Employee.findByIdAndDelete(employeeId);

    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    // Delete all tasks too
    await Task.deleteMany({ employeeId: employee._id });

    res.json({
      success: true,
      message: 'Employee and associated tasks deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting employee:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

module.exports = exports;