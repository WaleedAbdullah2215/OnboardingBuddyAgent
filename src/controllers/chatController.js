const Message = require('../models/Message');
const Employee = require('../models/Employee');

//Sending message
exports.sendMessage = async (req, res) => {
  try {
    const { messageType, severity, title, body, relatedEmployeeId, metadata } = req.body;

    if (!title || !body) {
      return res.status(400).json({
        success: false,
        message: 'Title and body are required'
      });
    }

    const message = new Message({
      messageType: messageType || 'response',
      severity: severity || 'info',
      title,
      body,
      relatedEmployeeId,
      metadata,
      sender: req.body.sender || 'system',
      recipient: req.body.recipient || 'supervisor'
    });

    await message.save();

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: message
    });

  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//Gwtting all messages frm supervisor
exports.getSupervisorMessages = async (req, res) => {
  try {
    const { limit = 50, unreadOnly = false, type } = req.query;

    const query = { recipient: 'supervisor' };
    
    if (unreadOnly === 'true') {
      query.isRead = false;
    }
    
    if (type) {
      query.messageType = type;
    }

    const messages = await Message.find(query)
      .populate('relatedEmployeeId', 'name department employeeId')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    const unreadCount = await Message.countDocuments({
      recipient: 'supervisor',
      isRead: false
    });

    res.json({
      success: true,
      count: messages.length,
      unreadCount,
      data: messages
    });

  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//msg by ID
exports.getMessageById = async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findById(messageId)
      .populate('relatedEmployeeId', 'name department employeeId completionPercentage onboardingStatus');

    if (!message) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    res.json({
      success: true,
      data: message
    });

  } catch (error) {
    console.error('Error fetching message:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//mark as read
exports.markAsRead = async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findByIdAndUpdate(
      messageId,
      { 
        isRead: true,
        readAt: new Date()
      },
      { new: true }
    );

    if (!message) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    res.json({
      success: true,
      message: 'Message marked as read',
      data: message
    });

  } catch (error) {
    console.error('Error marking message as read:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//mark all as read
exports.markAllAsRead = async (req, res) => {
  try {
    const result = await Message.updateMany(
      { recipient: 'supervisor', isRead: false },
      { 
        isRead: true,
        readAt: new Date()
      }
    );

    res.json({
      success: true,
      message: `${result.modifiedCount} messages marked as read`
    });

  } catch (error) {
    console.error('Error marking all messages as read:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//convo history fro specific employee
exports.getEmployeeConversation = async (req, res) => {
  try {
    const { employeeId } = req.params;

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    const messages = await Message.find({ relatedEmployeeId: employeeId })
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({
      success: true,
      employee: {
        name: employee.name,
        department: employee.department,
        status: employee.onboardingStatus,
        completionPercentage: employee.completionPercentage
      },
      messageCount: messages.length,
      data: messages
    });

  } catch (error) {
    console.error('Error fetching employee conversation:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//Delete message
exports.deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findByIdAndDelete(messageId);

    if (!message) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    res.json({
      success: true,
      message: 'Message deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

//get  statistics
exports.getMessageStats = async (req, res) => {
  try {
    const totalMessages = await Message.countDocuments({ recipient: 'supervisor' });
    const unreadMessages = await Message.countDocuments({ recipient: 'supervisor', isRead: false });
    const alertMessages = await Message.countDocuments({ recipient: 'supervisor', messageType: 'alert' });
    const criticalAlerts = await Message.countDocuments({ 
      recipient: 'supervisor', 
      messageType: 'alert',
      severity: 'critical'
    });

    const messagesByType = await Message.aggregate([
      { $match: { recipient: 'supervisor' } },
      { $group: { _id: '$messageType', count: { $sum: 1 } } }
    ]);

    const messagesBySeverity = await Message.aggregate([
      { $match: { recipient: 'supervisor' } },
      { $group: { _id: '$severity', count: { $sum: 1 } } }
    ]);

    res.json({
      success: true,
      data: {
        totalMessages,
        unreadMessages,
        alertMessages,
        criticalAlerts,
        byType: messagesByType.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        bySeverity: messagesBySeverity.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {})
      }
    });

  } catch (error) {
    console.error('Error fetching message stats:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

module.exports = exports;