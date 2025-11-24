const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  reportType: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'custom'],
    required: true
  },
  reportDate: {
    type: Date,
    default: Date.now
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  summary: {
    totalEmployees: Number,
    activeOnboarding: Number,
    completedOnboarding: Number,
    atRiskEmployees: Number,
    totalTasks: Number,
    completedTasks: Number,
    pendingTasks: Number,
    overdueTasks: Number,
    averageCompletionRate: Number
  },
  departmentBreakdown: [{
    department: String,
    employeeCount: Number,
    completionRate: Number,
    tasksCompleted: Number,
    tasksPending: Number
  }],
  employeeDetails: [{
    employeeId: mongoose.Schema.Types.ObjectId,
    name: String,
    department: String,
    completionPercentage: Number,
    status: String,
    tasksCompleted: Number,
    tasksPending: Number,
    tasksOverdue: Number
  }],
  alerts: [{
    type: String,
    severity: String,
    message: String,
    employeeId: mongoose.Schema.Types.ObjectId,
    timestamp: Date
  }],
  generatedBy: {
    type: String,
    default: 'system'
  }
}, {
  timestamps: true
});

// Index for quick retrieval
reportSchema.index({ reportType: 1, reportDate: -1 });

module.exports = mongoose.model('Report', reportSchema);