const cron = require('node-cron');
const Employee = require('../models/Employee');
const Task = require('../models/Task');
const Message = require('../models/Message');

// Alert thresholds (in hours)
const PENDING_THRESHOLD = parseInt(process.env.PENDING_TASK_THRESHOLD) || 48;
const STUCK_THRESHOLD = parseInt(process.env.STUCK_TASK_THRESHOLD) || 72;
const NO_PROGRESS_THRESHOLD = parseInt(process.env.NO_PROGRESS_THRESHOLD) || 72;

// Check for alerts and send notifications
async function checkAndSendAlerts() {
  try {
    console.log('🔍 Running alert engine...');
    const now = new Date();
    
    const employees = await Employee.find({ 
      onboardingStatus: { $in: ['in-progress', 'at-risk'] }
    });

    let alertCount = 0;

    for (const employee of employees) {
      const tasks = await Task.find({ employeeId: employee._id });
      
      // Check 1: Overdue tasks
      const overdueTasks = tasks.filter(t => 
        t.status !== 'completed' && now > t.dueDate
      );

      if (overdueTasks.length > 0) {
        await Message.create({
          messageType: 'alert',
          severity: 'critical',
          title: 'Overdue Tasks Alert',
          body: `🚨 ${employee.name} has ${overdueTasks.length} overdue task(s). Immediate action required.`,
          relatedEmployeeId: employee._id,
          metadata: {
            overdueTaskNames: overdueTasks.map(t => t.taskName),
            overdueDays: overdueTasks.map(t => 
              Math.floor((now - t.dueDate) / (1000 * 60 * 60 * 24))
            )
          },
          sender: 'system',
          recipient: 'supervisor'
        });
        alertCount++;
      }

      // Check 2: Long-pending tasks
      const longPendingTasks = tasks.filter(t => {
        if (t.status === 'pending') {
          const hoursSinceAssigned = (now - t.assignedDate) / (1000 * 60 * 60);
          return hoursSinceAssigned > PENDING_THRESHOLD;
        }
        return false;
      });

      if (longPendingTasks.length > 0) {
        await Message.create({
          messageType: 'alert',
          severity: 'warning',
          title: 'Pending Tasks Alert',
          body: `⚠️ ${employee.name} has ${longPendingTasks.length} task(s) pending for over ${PENDING_THRESHOLD} hours.`,
          relatedEmployeeId: employee._id,
          metadata: {
            pendingTaskNames: longPendingTasks.map(t => t.taskName)
          },
          sender: 'system',
          recipient: 'supervisor'
        });
        alertCount++;
      }

      // Check 3: Tasks stuck in progress
      const stuckTasks = tasks.filter(t => {
        if (t.status === 'in-progress' && t.startedDate) {
          const hoursSinceStarted = (now - t.startedDate) / (1000 * 60 * 60);
          return hoursSinceStarted > STUCK_THRESHOLD;
        }
        return false;
      });

      if (stuckTasks.length > 0) {
        await Message.create({
          messageType: 'alert',
          severity: 'warning',
          title: 'Stuck Tasks Alert',
          body: `⏸️ ${employee.name} has ${stuckTasks.length} task(s) stuck in progress for over ${STUCK_THRESHOLD} hours.`,
          relatedEmployeeId: employee._id,
          metadata: {
            stuckTaskNames: stuckTasks.map(t => t.taskName)
          },
          sender: 'system',
          recipient: 'supervisor'
        });
        alertCount++;
      }

      // Check 4: No progress detected
      const hoursSinceActivity = (now - employee.lastActivityDate) / (1000 * 60 * 60);
      
      if (hoursSinceActivity > NO_PROGRESS_THRESHOLD && employee.completionPercentage < 100) {
        await Message.create({
          messageType: 'alert',
          severity: 'warning',
          title: 'No Progress Alert',
          body: `📊 ${employee.name} has shown no progress for ${Math.floor(hoursSinceActivity)} hours. Current completion: ${employee.completionPercentage}%`,
          relatedEmployeeId: employee._id,
          metadata: {
            lastActivity: employee.lastActivityDate,
            hoursSinceActivity: Math.floor(hoursSinceActivity)
          },
          sender: 'system',
          recipient: 'supervisor'
        });
        alertCount++;

        // Update employee status to at-risk
        if (employee.onboardingStatus !== 'at-risk') {
          employee.onboardingStatus = 'at-risk';
          await employee.save();
        }
      }

      // Check 5: Low completion rate
      const daysSinceOnboarding = (now - employee.onboardingStartDate) / (1000 * 60 * 60 * 24);
      const expectedCompletion = Math.min(daysSinceOnboarding * 3.33, 100); // Expect 100% in 30 days
      
      if (employee.completionPercentage < expectedCompletion * 0.5 && daysSinceOnboarding > 7) {
        await Message.create({
          messageType: 'alert',
          severity: 'critical',
          title: 'Low Progress Alert',
          body: `📉 ${employee.name}'s onboarding is behind schedule. Current: ${employee.completionPercentage}%, Expected: ${expectedCompletion.toFixed(0)}%`,
          relatedEmployeeId: employee._id,
          metadata: {
            currentCompletion: employee.completionPercentage,
            expectedCompletion: expectedCompletion.toFixed(0),
            daysSinceOnboarding: Math.floor(daysSinceOnboarding)
          },
          sender: 'system',
          recipient: 'supervisor'
        });
        alertCount++;
      }
    }

    console.log(`✅ Alert engine completed. Generated ${alertCount} alerts.`);
    return alertCount;

  } catch (error) {
    console.error('❌ Error in alert engine:', error);
  }
}

// Schedule alert checks (runs every 6 hours)
function startAlertScheduler() {
  console.log('🚀 Starting alert scheduler...');
  
  // Run every 6 hours: 0 */6 * * *
  // For testing, you can use: */5 * * * * (every 5 minutes)
  cron.schedule('0 */6 * * *', async () => {
    console.log('⏰ Scheduled alert check triggered...');
    await checkAndSendAlerts();
  });

  console.log('✅ Alert scheduler started (runs every 6 hours)');
}

module.exports = {
  checkAndSendAlerts,
  startAlertScheduler
};