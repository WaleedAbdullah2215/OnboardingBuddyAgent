const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  messageType: {
    type: String,
    enum: ['alert', 'summary', 'progress-update', 'report', 'response'],
    required: true
  },
  severity: {
    type: String,
    enum: ['info', 'warning', 'critical', 'success'],
    default: 'info'
  },
  title: {
    type: String,
    required: true
  },
  body: {
    type: String,
    required: true
  },
  sender: {
    type: String,
    enum: ['system', 'supervisor', 'hr-agent'],
    default: 'system'
  },
  recipient: {
    type: String,
    enum: ['supervisor', 'hr-agent', 'system'],
    default: 'supervisor'
  },
  relatedEmployeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee'
  },
  relatedTaskId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task'
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Index for efficient queries
messageSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
messageSchema.index({ messageType: 1, createdAt: -1 });

module.exports = mongoose.model('Message', messageSchema);