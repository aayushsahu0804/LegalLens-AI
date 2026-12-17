require('dotenv').config();
const { registerUser, updateSubscription } = require('../services/userService');

async function runHttpCompareTests() {
  console.log('=== Testing HTTP Security & Entitlements on POST /api/compare ===');
  
  // 1. Test unauthenticated request
  console.log('1. Testing Unauthenticated Request...');
  const resUnauth = await fetch('http://localhost:5000/api/compare', {
    method: 'POST',
  });
  console.log(`Unauthenticated status: ${resUnauth.status}`);
  console.assert(resUnauth.status === 401, 'Unauthenticated request must be rejected with 401');
  const jsonUnauth = await resUnauth.json();
  console.log('Unauthenticated error response:', jsonUnauth.error);
  console.assert(jsonUnauth.error === 'AUTHENTICATION_REQUIRED', 'Error code is AUTHENTICATION_REQUIRED');

  // 2. Test Free user request (must return 403 FEATURE_REQUIRES_UPGRADE)
  console.log('\n2. Testing Free User Entitlement Request...');
  const testEmail = `free_http_user_${Date.now()}@example.com`;
  const { user: freeUser, token: freeToken } = registerUser({
    name: 'Free HTTP User',
    email: testEmail,
    password: 'Password123!',
  });

  const resFree = await fetch('http://localhost:5000/api/compare', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${freeToken}`,
    },
  });
  console.log(`Free user request status: ${resFree.status}`);
  console.assert(resFree.status === 403, 'Free user request must be rejected with 403');
  const jsonFree = await resFree.json();
  console.log('Free user error code:', jsonFree.error);
  console.log('Free user error message:', jsonFree.message);
  console.assert(jsonFree.error === 'FEATURE_REQUIRES_UPGRADE', 'Error code is FEATURE_REQUIRES_UPGRADE');

  // 3. Test Pro user request without files (must pass auth and reach validation: 400 MISSING_DOCUMENTS)
  console.log('\n3. Testing Pro User Entitlement Validation Request...');
  updateSubscription(freeUser.id, { tier: 'pro', billingCycle: 'monthly' });

  const resPro = await fetch('http://localhost:5000/api/compare', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${freeToken}`,
    },
  });
  console.log(`Pro user request status: ${resPro.status}`);
  console.assert(resPro.status === 400, 'Pro user without files should pass entitlement and return 400 for missing files');
  const jsonPro = await resPro.json();
  console.log('Pro user validation response error:', jsonPro.error);
  console.assert(jsonPro.error === 'MISSING_DOCUMENTS', 'Error code is MISSING_DOCUMENTS');

  console.log('\n🎉 ALL HTTP ENTITLEMENT SECURITY TESTS PASSED!');
}

runHttpCompareTests()
  .then(() => {
    console.log('✓ Done.');
  })
  .catch((err) => {
    console.error('❌ HTTP Test failed:', err);
    process.exit(1);
  });
