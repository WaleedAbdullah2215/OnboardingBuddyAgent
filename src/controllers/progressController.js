const Employee = require('../models/Employee');
const Task = require('../models/Task');
const Message = require('../models/Message');

// Default onboarding tasks template
const DEFAULT_TASKS = [
  { name: 'Complete Employment Documentation', category: 'documentation', priority: 'critical', daysToComplete: 3 },
  { name: 'IT Equipment Setup', category: 'setup', priority: 'high', daysToComplete: 1 },
  { name: 'System Access & Login Credentials', category: 'setup', priority: 'critical', daysToComplete: 2 },
  { name: 'Security & Compliance Training', category: 'compliance', priority: 'critical', daysToComplete: 5 },
  { name: 'Company Orientation Session', category: 'orientation', priority: 'high', daysToComplete: 3 },
  { name: 'Department Introduction Meeting', category: 'orientation', priority: 'medium', daysToComplete: 5 },
  { name: 'Role-Specific Training', category: 'training', priority: 'high', daysToComplete: 10 },
  { name: 'Review Company Policies', category: 'documentation', priority: 'medium', daysToComplete: 7 },
  { name: 'Set Up Email & Communication Tools', category: 'setup', priority: 'high', daysToComplete: 1 },
  { name: 'Meet with Manager - 30-Day Check-in', category: 'orientation', priority: 'medium', daysToComplete: 30 }
];

//Assign default tasks to employee
exports.assignTasks = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const customTasks = req.body?.customTasks; // Fixed: Use optional chaining

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    const tasksToAssign = customTasks || DEFAULT_TASKS;
    const createdTasks = [];

    for (const taskTemplate of tasksToAssign) {
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + (taskTemplate.daysToComplete || 7));

      const task = new Task({
        employeeId: employee._id,
        taskName: taskTemplate.name,
        description: taskTemplate.description || '',
        category: taskTemplate.category || 'other',
        priority: taskTemplate.priority || 'medium',
        dueDate: dueDate,
        status: 'pending'
      });

      await task.save();
      createdTasks.push(task);
    }

    //update mployee status
    employee.onboardingStatus = 'in-progress';
    await employee.save();

    await Message.create({
      messageType: 'progress-update',
      severity: 'info',
      title: 'Tasks Assigned',
      body: `${createdTasks.length} onboarding tasks have been assigned to ${employee.name}.`,
      relatedEmployeeId: employee._id,
      sender: 'system',
      recipient: 'supervisor'
    });

    res.status(201).json({
      success: true,
      message: 'Tasks assigned successfully',
      data: {
        employee: employee,
        tasksAssigned: createdTasks.length,
        tasks: createdTasks
      }
    });

  } catch (error) {
    console.error('Error assigning tasks:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//update  status
exports.updateTaskStatus = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { status, note } = req.body;

    const task = await Task.findById(taskId).populate('employeeId');
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    await task.updateStatus(status, note);

    const employee = await Employee.findById(task.employeeId);
    employee.lastActivityDate = new Date();
    await employee.save();

    // Recalculate progress
    await calculateEmployeeProgress(task.employeeId._id);

    // Send notification
    await Message.create({
      messageType: 'progress-update',
      severity: 'success',
      title: 'Task Status Updated',
      body: `Task "${task.taskName}" for ${task.employeeId.name} is now ${status}.`,
      relatedEmployeeId: task.employeeId._id,
      relatedTaskId: task._id,
      sender: 'system',
      recipient: 'supervisor'
    });

    res.json({
      success: true,
      message: 'Task status updated',
      data: task
    });

  } catch (error) {
    console.error('Error updating task status:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get employee progress
exports.getEmployeeProgress = async (req, res) => {
  try {
    const { employeeId } = req.params;

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    const tasks = await Task.find({ employeeId: employeeId });
    
    const summary = {
      employee: employee,
      totalTasks: tasks.length,
      completedTasks: tasks.filter(t => t.status === 'completed').length,
      pendingTasks: tasks.filter(t => t.status === 'pending').length,
      inProgressTasks: tasks.filter(t => t.status === 'in-progress').length,
      overdueTasks: tasks.filter(t => t.status !== 'completed' && new Date() > t.dueDate).length,
      completionPercentage: employee.completionPercentage,
      onboardingStatus: employee.onboardingStatus,
      taskBreakdown: {
        byCategory: getTaskBreakdown(tasks, 'category'),
        byPriority: getTaskBreakdown(tasks, 'priority'),
        byStatus: getTaskBreakdown(tasks, 'status')
      },
      tasks: tasks
    };

    res.json({
      success: true,
      data: summary
    });

  } catch (error) {
    console.error('Error fetching progress:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get all pending alerts
exports.getPendingAlerts = async (req, res) => {
  try {
    const alerts = [];
    const now = new Date();
    
    // Get all employees with in-progress onboarding
    const employees = await Employee.find({ 
      onboardingStatus: { $in: ['in-progress', 'at-risk'] }
    });

    for (const employee of employees) {
      const tasks = await Task.find({ employeeId: employee._id });
      
      // Check for overdue tasks
      const overdueTasks = tasks.filter(t => 
        t.status !== 'completed' && now > t.dueDate
      );

      if (overdueTasks.length > 0) {
        alerts.push({
          type: 'overdue_tasks',
          severity: 'critical',
          employeeId: employee._id,
          employeeName: employee.name,
          message: `${employee.name} has ${overdueTasks.length} overdue task(s)`,
          details: overdueTasks.map(t => ({
            taskName: t.taskName,
            dueDate: t.dueDate,
            daysOverdue: Math.floor((now - t.dueDate) / (1000 * 60 * 60 * 24))
          }))
        });
      }

      // Check for long-pending tasks
      const pendingThreshold = parseInt(process.env.PENDING_TASK_THRESHOLD) || 48;
      const longPendingTasks = tasks.filter(t => {
        if (t.status === 'pending') {
          const hoursSinceAssigned = (now - t.assignedDate) / (1000 * 60 * 60);
          return hoursSinceAssigned > pendingThreshold;
        }
        return false;
      });

      if (longPendingTasks.length > 0) {
        alerts.push({
          type: 'long_pending_tasks',
          severity: 'warning',
          employeeId: employee._id,
          employeeName: employee.name,
          message: `${employee.name} has ${longPendingTasks.length} task(s) pending for over ${pendingThreshold} hours`,
          details: longPendingTasks.map(t => t.taskName)
        });
      }

      // Check iiff no progress
      const noProgressThreshold = parseInt(process.env.NO_PROGRESS_THRESHOLD) || 72;
      const hoursSinceActivity = (now - employee.lastActivityDate) / (1000 * 60 * 60);
      
      if (hoursSinceActivity > noProgressThreshold && employee.completionPercentage < 100) {
        alerts.push({
          type: 'no_progress',
          severity: 'warning',
          employeeId: employee._id,
          employeeName: employee.name,
          message: `${employee.name} has shown no progress for ${Math.floor(hoursSinceActivity)} hours`,
          lastActivity: employee.lastActivityDate
        });
      }
    }

    // Save alerts as messages
    for (const alert of alerts) {
      await Message.create({
        messageType: 'alert',
        severity: alert.severity,
        title: alert.type.replace(/_/g, ' ').toUpperCase(),
        body: alert.message,
        relatedEmployeeId: alert.employeeId,
        metadata: alert.details,
        sender: 'system',
        recipient: 'supervisor'
      });
    }

    res.json({
      success: true,
      alertCount: alerts.length,
      data: alerts
    });

  } catch (error) {
    console.error('Error fetching alerts:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get overall progress summary
exports.getOverallProgress = async (req, res) => {
  try {
    const employees = await Employee.find({});
    const allTasks = await Task.find({});

    const summary = {
      totalEmployees: employees.length,
      activeOnboarding: employees.filter(e => e.onboardingStatus === 'in-progress').length,
      completedOnboarding: employees.filter(e => e.onboardingStatus === 'completed').length,
      atRiskEmployees: employees.filter(e => e.onboardingStatus === 'at-risk').length,
      totalTasks: allTasks.length,
      completedTasks: allTasks.filter(t => t.status === 'completed').length,
      pendingTasks: allTasks.filter(t => t.status === 'pending').length,
      inProgressTasks: allTasks.filter(t => t.status === 'in-progress').length,
      overdueTasks: allTasks.filter(t => t.status !== 'completed' && new Date() > t.dueDate).length,
      averageCompletionRate: employees.reduce((sum, e) => sum + e.completionPercentage, 0) / employees.length || 0
    };

    res.json({
      success: true,
      data: summary
    });

  } catch (error) {
    console.error('Error fetching overall progress:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Helper function to calculate employee progress
async function calculateEmployeeProgress(employeeId) {
  const tasks = await Task.find({ employeeId });
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const totalTasks = tasks.length;
  
  const completionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  
  let status = 'in-progress';
  if (completionPercentage === 100) {
    status = 'completed';
  } else if (completionPercentage < 30 || tasks.some(t => new Date() > t.dueDate && t.status !== 'completed')) {
    status = 'at-risk';
  }

  await Employee.findByIdAndUpdate(employeeId, {
    completionPercentage,
    onboardingStatus: status
  });
}

// Helper function for task breakdown
function getTaskBreakdown(tasks, field) {
  const breakdown = {};
  tasks.forEach(task => {
    const key = task[field];
    if (!breakdown[key]) {
      breakdown[key] = { total: 0, completed: 0, pending: 0, inProgress: 0, overdue: 0 };
    }
    breakdown[key].total++;
    if (task.status === 'completed') breakdown[key].completed++;
    if (task.status === 'pending') breakdown[key].pending++;
    if (task.status === 'in-progress') breakdown[key].inProgress++;
    if (task.status !== 'completed' && new Date() > task.dueDate) breakdown[key].overdue++;
  });
  return breakdown;
}

module.exports = exports;