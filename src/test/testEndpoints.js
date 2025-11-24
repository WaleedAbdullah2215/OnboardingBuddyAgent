// Test script for Onboarding Buddy Backend
// Run with: node src/test/testEndpoints.js

const BASE_URL = 'http://localhost:3000/api';

let createdEmployeeId = null;
let createdTaskId = null;

// Helper function to make requests
async function makeRequest(method, endpoint, body = null) {
  try {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(`${BASE_URL}${endpoint}`, options);
    const data = await response.json();
    
    console.log(`\n✅ ${method} ${endpoint}`);
    console.log(`Status: ${response.status}`);
    console.log('Response:', JSON.stringify(data, null, 2));
    
    return data;
  } catch (error) {
    console.error(`\n❌ ${method} ${endpoint}`);
    console.error('Error:', error.message);
    return null;
  }
}

async function runTests() {
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║     ONBOARDING BUDDY BACKEND - API TESTING SUITE          ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  // Test 1: Health Check
  console.log('\n--- TEST 1: Health Check ---');
  await makeRequest('GET', '/../health');

  // Test 2: Create Employee
  console.log('\n--- TEST 2: Create Employee ---');
  const employeeData = {
    employeeId: 'EMP001',
    name: 'John Doe',
    email: 'john.doe@company.com',
    department: 'Engineering',
    position: 'Software Engineer',
    joiningDate: new Date().toISOString(),
    manager: {
      name: 'Jane Smith',
      email: 'jane.smith@company.com'
    }
  };
  
  const employeeResponse = await makeRequest('POST', '/employees', employeeData);
  if (employeeResponse && employeeResponse.success) {
    createdEmployeeId = employeeResponse.data._id;
    console.log(`✓ Employee created with ID: ${createdEmployeeId}`);
  }

  // Test 3: Get All Employees
  console.log('\n--- TEST 3: Get All Employees ---');
  await makeRequest('GET', '/employees');

  // Test 4: Get Employee by ID
  if (createdEmployeeId) {
    console.log('\n--- TEST 4: Get Employee by ID ---');
    await makeRequest('GET', `/employees/${createdEmployeeId}`);
  }

  // Test 5: Assign Tasks to Employee
  if (createdEmployeeId) {
    console.log('\n--- TEST 5: Assign Tasks to Employee ---');
    const taskResponse = await makeRequest('POST', `/progress/assign/${createdEmployeeId}`);
    
    if (taskResponse && taskResponse.success && taskResponse.data.tasks.length > 0) {
      createdTaskId = taskResponse.data.tasks[0]._id;
      console.log(`✓ Tasks assigned. First task ID: ${createdTaskId}`);
    }
  }

  // Test 6: Get Employee Progress
  if (createdEmployeeId) {
    console.log('\n--- TEST 6: Get Employee Progress ---');
    await makeRequest('GET', `/progress/employee/${createdEmployeeId}`);
  }

  // Test 7: Update Task Status
  if (createdTaskId) {
    console.log('\n--- TEST 7: Update Task Status ---');
    await makeRequest('PUT', `/progress/task/${createdTaskId}/status`, {
      status: 'in-progress',
      note: 'Started working on this task'
    });
  }

  // Test 8: Get Overall Progress Summary
  console.log('\n--- TEST 8: Get Overall Progress Summary ---');
  await makeRequest('GET', '/progress/summary');

  // Test 9: Check Pending Alerts
  console.log('\n--- TEST 9: Check Pending Alerts ---');
  await makeRequest('GET', '/progress/alerts');

  // Test 10: Generate Daily Report
  console.log('\n--- TEST 10: Generate Daily Report ---');
  await makeRequest('POST', '/reports/generate/daily');

  // Test 11: Get All Reports
  console.log('\n--- TEST 11: Get All Reports ---');
  await makeRequest('GET', '/reports?limit=5');

  // Test 12: Get Department Statistics
  console.log('\n--- TEST 12: Get Department Statistics ---');
  await makeRequest('GET', '/reports/stats/departments');

  // Test 13: Send Message to Supervisor
  console.log('\n--- TEST 13: Send Message to Supervisor ---');
  await makeRequest('POST', '/chat/send', {
    messageType: 'alert',
    severity: 'info',
    title: 'Test Message',
    body: 'This is a test message from the API test suite',
    relatedEmployeeId: createdEmployeeId
  });

  // Test 14: Get Supervisor Messages
  console.log('\n--- TEST 14: Get Supervisor Messages ---');
  await makeRequest('GET', '/chat/supervisor?limit=10');

  // Test 15: Get Message Statistics
  console.log('\n--- TEST 15: Get Message Statistics ---');
  await makeRequest('GET', '/chat/stats/messages');

  // Test 16: Update Employee
  if (createdEmployeeId) {
    console.log('\n--- TEST 16: Update Employee ---');
    await makeRequest('PUT', `/employees/${createdEmployeeId}`, {
      position: 'Senior Software Engineer'
    });
  }

  // Test 17: Get Employee Conversation
  if (createdEmployeeId) {
    console.log('\n--- TEST 17: Get Employee Conversation ---');
    await makeRequest('GET', `/chat/employee/${createdEmployeeId}`);
  }

  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║     ALL TESTS COMPLETED                                    ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');
  
  console.log('\n📝 Created Resources:');
  console.log(`   Employee ID: ${createdEmployeeId}`);
  console.log(`   Task ID: ${createdTaskId}`);
  console.log('\n✅ Test suite execution completed!');
  console.log('💡 Check the console output above for detailed results.\n');
}

// Run the tests
runTests().catch(console.error);