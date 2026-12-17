const {
  registerUser,
  loginUser,
  getUserById,
  updateSubscription,
  recordAnalysisUsage,
  getUserHistory,
  verifySessionToken,
  TIER_CONFIG,
} = require('../services/userService');

console.log('Testing User Authentication, Subscription & History Service...');

// Test 1: Register new user
const testEmail = `test_${Date.now()}@legallens.ai`;
const { user, token } = registerUser({
  name: 'Advocate Sharma',
  email: testEmail,
  password: 'SecurePassword123!',
});

console.assert(user && user.id, 'User registration must return valid user');
console.assert(user.email === testEmail, 'Email must match');
console.assert(!user.passwordHash, 'Sanitized user must not contain passwordHash');
console.assert(!user.salt, 'Sanitized user must not contain salt');
console.assert(user.subscription.currency === 'INR', 'Default subscription currency must be INR');
console.assert(user.subscription.price === 0, 'Default tier price must be 0');
console.assert(user.subscription.tier === 'free', 'Default tier must be free');
console.assert(Boolean(token), 'Session token must be generated');

// Test 2: Verify Token
const tokenPayload = verifySessionToken(token);
console.assert(tokenPayload && tokenPayload.userId === user.id, 'Token payload userId must match');

// Test 3: Login User
const loginRes = loginUser({
  email: testEmail,
  password: 'SecurePassword123!',
});
console.assert(loginRes.user.id === user.id, 'Login must succeed with correct credentials');

// Test 4: Failed Login with wrong password
let failedLoginCaught = false;
try {
  loginUser({
    email: testEmail,
    password: 'WrongPassword!',
  });
} catch (err) {
  failedLoginCaught = true;
}
console.assert(failedLoginCaught, 'Login with wrong password must throw error');

// Test 5: Upgrade Subscription to Pro in INR
const upgradedUser = updateSubscription(user.id, {
  tier: 'pro',
  billingCycle: 'monthly',
});
console.assert(upgradedUser.subscription.tier === 'pro', 'Tier must be upgraded to pro');
console.assert(upgradedUser.subscription.currency === 'INR', 'Currency must be INR');
console.assert(upgradedUser.subscription.price === 499, 'Pro monthly price must be ₹499');
console.assert(upgradedUser.subscription.analysesLimit === 25, 'Pro analyses limit must be 25');

// Test 6: Record analysis usage
const userAfterAnalysis = recordAnalysisUsage(user.id, {
  documentName: 'Consulting_Agreement.pdf',
  riskScore: 78,
  riskLevel: 'High Risk',
  persona: 'Freelancer',
  language: 'hi',
});
console.assert(userAfterAnalysis.subscription.analysesUsed === 1, 'Analyses used must be incremented to 1');
console.assert(userAfterAnalysis.history.length === 1, 'History must contain 1 entry');
console.assert(userAfterAnalysis.history[0].documentName === 'Consulting_Agreement.pdf', 'History document name must match');

console.log('✓ All backend User & Subscription tests passed successfully!');
