const Employee = require('../models/Employee');
const Task = require('../models/Task');
const Report = require('../models/Report');
const Message = require('../models/Message');

//Gen daily report
exports.generateDailyReport = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const report = await generateReport('daily', today, tomorrow);

    res.json({
      success: true,
      message: 'Daily report generated',
      data: report
    });

  } catch (error) {
    console.error('Error generating daily report:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//weekly report
exports.generateWeeklyReport = async (req, res) => {
  try {
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 7);

    const report = await generateReport('weekly', startOfWeek, endOfWeek);

    res.json({
      success: true,
      message: 'Weekly report generated',
      data: report
    });

  } catch (error) {
    console.error('Error generating weekly report:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//monthly report
exports.generateMonthlyReport = async (req, res) => {
  try {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    const report = await generateReport('monthly', startOfMonth, endOfMonth);

    res.json({
      success: true,
      message: 'Monthly report generated',
      data: report
    });

  } catch (error) {
    console.error('Error generating monthly report:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//custom report
exports.generateCustomReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.body;

    if (!startDate || !endDate) {
      return res.status(400).json({ 
        success: false, 
        message: 'Start date and end date are required' 
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    const report = await generateReport('custom', start, end);

    res.json({
      success: true,
      message: 'Custom report generated',
      data: report
    });

  } catch (error) {
    console.error('Error generating custom report:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//Get all reports
exports.getAllReports = async (req, res) => {
  try {
    const { type, limit = 10 } = req.query;
    
    const query = type ? { reportType: type } : {};
    
    const reports = await Report.find(query)
      .sort({ reportDate: -1 })
      .limit(parseInt(limit));

    res.json({
      success: true,
      count: reports.length,
      data: reports
    });

  } catch (error) {
    console.error('Error fetching reports:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//Get report by ID
exports.getReportById = async (req, res) => {
  try {
    const { reportId } = req.params;

    const report = await Report.findById(reportId);
    
    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }

    res.json({
      success: true,
      data: report
    });

  } catch (error) {
    console.error('Error fetching report:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//Get department-wise statistics
exports.getDepartmentStats = async (req, res) => {
  try {
    const employees = await Employee.find({});
    const departments = {};

    for (const emp of employees) {
      if (!departments[emp.department]) {
        departments[emp.department] = {
          department: emp.department,
          employeeCount: 0,
          totalCompletion: 0,
          tasksCompleted: 0,
          tasksPending: 0,
          tasksOverdue: 0,
          employees: []
        };
      }

      const tasks = await Task.find({ employeeId: emp._id });
      const completedTasks = tasks.filter(t => t.status === 'completed').length;
      const pendingTasks = tasks.filter(t => t.status === 'pending').length;
      const overdueTasks = tasks.filter(t => t.status !== 'completed' && new Date() > t.dueDate).length;

      departments[emp.department].employeeCount++;
      departments[emp.department].totalCompletion += emp.completionPercentage;
      departments[emp.department].tasksCompleted += completedTasks;
      departments[emp.department].tasksPending += pendingTasks;
      departments[emp.department].tasksOverdue += overdueTasks;
      
      departments[emp.department].employees.push({
        name: emp.name,
        completionPercentage: emp.completionPercentage,
        status: emp.onboardingStatus
      });
    }

    const stats = Object.values(departments).map(dept => ({
      ...dept,
      averageCompletion: dept.employeeCount > 0 
        ? Math.round(dept.totalCompletion / dept.employeeCount) 
        : 0
    }));

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('Error fetching department stats:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//Core report generation function
async function generateReport(reportType, startDate, endDate) {
  const employees = await Employee.find({});
  const allTasks = await Task.find({});
  const alerts = await Message.find({
    messageType: 'alert',
    createdAt: { $gte: startDate, $lte: endDate }
  });

  //Overall summary
  const summary = {
    totalEmployees: employees.length,
    activeOnboarding: employees.filter(e => e.onboardingStatus === 'in-progress').length,
    completedOnboarding: employees.filter(e => e.onboardingStatus === 'completed').length,
    atRiskEmployees: employees.filter(e => e.onboardingStatus === 'at-risk').length,
    totalTasks: allTasks.length,
    completedTasks: allTasks.filter(t => t.status === 'completed').length,
    pendingTasks: allTasks.filter(t => t.status === 'pending').length,
    overdueTasks: allTasks.filter(t => t.status !== 'completed' && new Date() > t.dueDate).length,
    averageCompletionRate: employees.length > 0
      ? employees.reduce((sum, e) => sum + e.completionPercentage, 0) / employees.length
      : 0
  };

  //Department breakdown
  const departmentMap = {};
  for (const emp of employees) {
    if (!departmentMap[emp.department]) {
      departmentMap[emp.department] = {
        department: emp.department,
        employeeCount: 0,
        completionRate: 0,
        tasksCompleted: 0,
        tasksPending: 0
      };
    }

    const empTasks = allTasks.filter(t => t.employeeId.toString() === emp._id.toString());
    departmentMap[emp.department].employeeCount++;
    departmentMap[emp.department].completionRate += emp.completionPercentage;
    departmentMap[emp.department].tasksCompleted += empTasks.filter(t => t.status === 'completed').length;
    departmentMap[emp.department].tasksPending += empTasks.filter(t => t.status === 'pending').length;
  }

  const departmentBreakdown = Object.values(departmentMap).map(dept => ({
    ...dept,
    completionRate: dept.employeeCount > 0 
      ? Math.round(dept.completionRate / dept.employeeCount) 
      : 0
  }));

  //Employee details
  const employeeDetails = employees.map(emp => {
    const empTasks = allTasks.filter(t => t.employeeId.toString() === emp._id.toString());
    return {
      employeeId: emp._id,
      name: emp.name,
      department: emp.department,
      completionPercentage: emp.completionPercentage,
      status: emp.onboardingStatus,
      tasksCompleted: empTasks.filter(t => t.status === 'completed').length,
      tasksPending: empTasks.filter(t => t.status === 'pending').length,
      tasksOverdue: empTasks.filter(t => t.status !== 'completed' && new Date() > t.dueDate).length
    };
  });

  const formattedAlerts = alerts.map(alert => ({
    type: alert.title,
    severity: alert.severity,
    message: alert.body,
    employeeId: alert.relatedEmployeeId,
    timestamp: alert.createdAt
  }));

  // Save 
  const report = new Report({
    reportType,
    reportDate: new Date(),
    startDate,
    endDate,
    summary,
    departmentBreakdown,
    employeeDetails,
    alerts: formattedAlerts
  });

  await report.save();

  //send notification to supervisor
  await Message.create({
    messageType: 'report',
    severity: 'info',
    title: `${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report Generated`,
    body: `A new ${reportType} report has been generated. ${summary.totalEmployees} employees tracked, ${summary.averageCompletionRate.toFixed(1)}% average completion rate.`,
    metadata: { reportId: report._id },
    sender: 'system',
    recipient: 'supervisor'
  });

  return report;
}

module.exports = exports;