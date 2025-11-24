const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true
  },
  taskName: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  category: {
    type: String,
    enum: ['documentation', 'training', 'setup', 'orientation', 'compliance', 'other'],
    default: 'other'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'completed', 'blocked', 'overdue'],
    default: 'pending'
  },
  dueDate: {
    type: Date,
    required: true
  },
  assignedDate: {
    type: Date,
    default: Date.now
  },
  startedDate: {
    type: Date
  },
  completedDate: {
    type: Date
  },
  statusHistory: [{
    status: {
      type: String,
      enum: ['pending', 'in-progress', 'completed', 'blocked', 'overdue']
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    note: String
  }],
  isOverdue: {
    type: Boolean,
    default: false
  },
  daysInCurrentStatus: {
    type: Number,
    default: 0
  },
  assignedBy: {
    type: String,
    default: 'system'
  },
  completionNotes: {
    type: String
  }
}, {
  timestamps: true
});

// Indexes for performance
taskSchema.index({ employeeId: 1, status: 1 });
taskSchema.index({ dueDate: 1 });
taskSchema.index({ status: 1 });

// Virtual to check if task is overdue
taskSchema.virtual('isTaskOverdue').get(function() {
  return this.status !== 'completed' && new Date() > this.dueDate;
});

// Method to update status
taskSchema.methods.updateStatus = function(newStatus, note = '') {
  this.statusHistory.push({
    status: this.status,
    timestamp: new Date(),
    note: note
  });
  
  this.status = newStatus;
  
  if (newStatus === 'in-progress' && !this.startedDate) {
    this.startedDate = new Date();
  }
  
  if (newStatus === 'completed') {
    this.completedDate = new Date();
  }
  
  return this.save();
};

module.exports = mongoose.model('Task', taskSchema);