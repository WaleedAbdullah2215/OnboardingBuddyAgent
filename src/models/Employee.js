const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  employeeId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  department: {
    type: String,
    required: true,
    trim: true
  },
  position: {
    type: String,
    required: true,
    trim: true
  },
  joiningDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  manager: {
    name: String,
    email: String
  },
  onboardingStartDate: {
    type: Date,
    default: Date.now
  },
  onboardingStatus: {
    type: String,
    enum: ['not-started', 'in-progress', 'completed', 'at-risk'],
    default: 'not-started'
  },
  completionPercentage: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  lastActivityDate: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for faster queries
employeeSchema.index({ employeeId: 1 });
employeeSchema.index({ department: 1 });
employeeSchema.index({ onboardingStatus: 1 });

module.exports = mongoose.model('Employee', employeeSchema);