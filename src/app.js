require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { startAlertScheduler } = require('./utils/alertEngine');

// Import routes
const employeeRoutes = require('./routes/employeeRoutes');
const progressRoutes = require('./routes/progressRoutes');
const reportRoutes = require('./routes/reportRoutes');
const chatRoutes = require('./routes/chatRoutes');

// Initialize Express app
const app = express();

// Connect to Database
connectDB();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path} - ${new Date().toISOString()}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Onboarding Buddy Backend is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API Routes
app.use('/api/employees', employeeRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/chat', chatRoutes);

// Welcome route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '🎉 Welcome to Onboarding Buddy Agent Backend API',
    version: '1.0.0',
    endpoints: {
      employees: '/api/employees',
      progress: '/api/progress',
      reports: '/api/reports',
      chat: '/api/chat',
      health: '/health'
    },
    documentation: 'See README.md for detailed API documentation'
  });
});

// Error handling
app.use(notFound);
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║     🚀 ONBOARDING BUDDY AGENT BACKEND - RUNNING           ║
║                                                            ║
║     Server: http://localhost:${PORT}                         ║
║     Environment: ${process.env.NODE_ENV || 'development'}                              ║
║     Timestamp: ${new Date().toISOString()}     ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
  `);

  // Start alert scheduler
  startAlertScheduler();
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled Rejection:', err);
  process.exit(1);
});

module.exports = app;