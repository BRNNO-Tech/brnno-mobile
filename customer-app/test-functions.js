// Quick test script to check if functions are callable
// Run with: node test-functions.js
//
// This script tests Firebase Cloud Functions by making HTTP requests
// to the deployed function endpoints.

const https = require('https');

const PROJECT_ID = 'brnno-1b216';
const REGION = 'us-central1';

// Helper function to call a callable function via HTTP
async function callFunction(functionName, data) {
  return new Promise((resolve, reject) => {
    const url = `https://${REGION}-${PROJECT_ID}.cloudfunctions.net/${functionName}`;
    
    const postData = JSON.stringify({ data });
    
    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = https.request(url, options, (res) => {
      let responseData = '';

      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        try {
          const parsed = JSON.parse(responseData);
          
          // Callable functions return { result: { ... } } on success
          if (parsed.result) {
            resolve({ data: parsed.result });
          } else if (parsed.error) {
            reject(new Error(parsed.error.message || 'Function error'));
          } else {
            resolve({ data: parsed });
          }
        } catch (error) {
          reject(new Error(`Failed to parse response: ${error.message}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.write(postData);
    req.end();
  });
}

async function testFunctions() {
  console.log('\n🧪 Starting function tests...\n');

  // Test createPaymentIntentV2
  try {
    console.log('Testing createPaymentIntentV2...');
    const result = await callFunction('createPaymentIntentV2', {
      amount: 45,
      customerEmail: 'test@example.com',
      service: 'Express Wash',
      date: '2025-12-10',
      address: '123 Test St'
    });

    console.log('✅ createPaymentIntentV2 works!');
    console.log('   Response:', JSON.stringify(result.data, null, 2));
  } catch (error) {
    console.error('❌ createPaymentIntentV2 failed:');
    console.error('   Error:', error.message);
    if (error.stack) {
      console.error('   Stack:', error.stack);
    }
  }

  // Test createBookingV2
  try {
    console.log('\nTesting createBookingV2...');
    const result = await callFunction('createBookingV2', {
      paymentIntentId: 'pi_test_123',
      customerName: 'Test User',
      customerEmail: 'test@example.com',
      customerPhone: '555-1234',
      vehicle: {
        make: 'Toyota',
        model: 'Camry',
        year: '2020',
        color: 'Blue'
      },
      service: 'Express Wash',
      servicePrice: 45,
      date: '2025-12-10',
      time: '10:00 AM',
      address: '123 Test St'
    });

    console.log('✅ createBookingV2 works!');
    console.log('   Response:', JSON.stringify(result.data, null, 2));
  } catch (error) {
    console.error('❌ createBookingV2 failed:');
    console.error('   Error:', error.message);
    if (error.stack) {
      console.error('   Stack:', error.stack);
    }
  }

  console.log('\n✨ Tests completed!\n');
}

// Run tests
testFunctions().catch((error) => {
  console.error('❌ Unexpected error:', error);
  process.exit(1);
});

