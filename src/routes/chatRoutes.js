const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');

// Send message
router.post('/send', chatController.sendMessage);

// Get messages for supervisor
router.get('/supervisor', chatController.getSupervisorMessages);

// Get specific message
router.get('/message/:messageId', chatController.getMessageById);

// Mark message as read
router.put('/message/:messageId/read', chatController.markAsRead);

// Mark all messages as read
router.put('/messages/read-all', chatController.markAllAsRead);

// Get conversation history for employee
router.get('/employee/:employeeId', chatController.getEmployeeConversation);

// Delete message
router.delete('/message/:messageId', chatController.deleteMessage);

// Get message statistics
router.get('/stats/messages', chatController.getMessageStats);

module.exports = router;