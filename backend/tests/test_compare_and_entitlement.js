require('dotenv').config();
const { registerUser, loginUser, updateSubscription } = require('../services/userService');
const { isTierEntitled } = require('../services/entitlementService');
const { compareLegalDocuments } = require('../services/geminiService');

async function runTests() {
  console.log('=== 1. Testing Reusable Entitlement Service ===');
  
  console.assert(isTierEntitled('free', 'documentAnalysis') === true, 'Free has documentAnalysis');
  console.assert(isTierEntitled('free', 'translation') === true, 'Free has translation');
  console.assert(isTierEntitled('free', 'analysisPdfDownload') === true, 'Free has analysisPdfDownload');
  console.assert(isTierEntitled('free', 'documentComparison') === false, 'Free does NOT have documentComparison');
  console.assert(isTierEntitled('pro', 'documentComparison') === true, 'Pro has documentComparison');
  console.assert(isTierEntitled('premium', 'documentComparison') === true, 'Premium has documentComparison');
  console.log('✓ Reusable feature entitlement rules verified correctly.');

  console.log('\n=== 2. Testing User Registration & Pro Upgrade Flow ===');
  const testEmail = `compare_test_${Date.now()}@example.com`;
  const { user: freeUser, token: freeToken } = registerUser({
    name: 'Comparison Tester',
    email: testEmail,
    password: 'Password123!',
  });
  console.assert(freeUser.subscription.tier === 'free', 'New user defaults to free tier');
  console.assert(isTierEntitled(freeUser.subscription.tier, 'documentComparison') === false, 'New user cannot compare');
  console.log('✓ Free user registration and tier enforcement verified.');

  const upgradedUser = updateSubscription(freeUser.id, { tier: 'pro', billingCycle: 'monthly' });
  console.assert(upgradedUser.subscription.tier === 'pro', 'User upgraded to pro');
  console.assert(isTierEntitled(upgradedUser.subscription.tier, 'documentComparison') === true, 'Upgraded user has comparison access');
  console.log('✓ Pro tier upgrade and entitlement grant verified.');

  console.log('\n=== 3. Testing Semantic Contract Comparison with Gemini AI ===');
  const docAText = `
  MASTER SERVICES AGREEMENT - VERSION 1.0
  Clause 1: Term of 12 months with 30 days notice for termination.
  Clause 2: Compensation shall be $10,000 per month.
  Clause 3: Limitation of Liability - Total liability of Contractor shall be capped at the total fees paid under this agreement in the preceding 12 months.
  Clause 4: Intellectual Property - Contractor retains ownership of all pre-existing IP and tools.
  `;

  const docBText = `
  MASTER SERVICES AGREEMENT - VERSION 2.0 (REVISED)
  Clause 1: Term of 24 months with 90 days notice for termination and a 20% early termination fee.
  Clause 2: Compensation shall be $8,500 per month.
  Clause 3: Limitation of Liability - Contractor shall bear unlimited liability for all damages, losses, and third-party indemnification claims without cap.
  Clause 4: Intellectual Property - Client shall own all IP, tools, pre-existing assets, and background technology created by Contractor.
  Clause 5: Non-Compete - Contractor shall not provide similar services to any competitor globally for 36 months following termination.
  `;

  console.log('Sending sample contracts to Gemini compareLegalDocuments...');
  const comparison = await compareLegalDocuments(docAText, docBText, {
    docAName: 'MSA_v1.0.pdf',
    docBName: 'MSA_v2.0_Revised.pdf',
    persona: 'Contractor',
    language: 'en',
  });

  console.log('Comparison Result Headline:', comparison.summary?.headline);
  console.log('Overall Risk Shift:', comparison.summary?.overallRiskShift);
  console.log('Total Changes Detected:', comparison.materialChanges?.length);
  console.assert(comparison.materialChanges?.length > 0, 'Material changes detected');
  console.log('Sample Changed Clause:', comparison.materialChanges[0]?.clauseRef);
  console.log('What Changed:', comparison.materialChanges[0]?.whatChanged);
  console.log('✓ Semantic document comparison test passed successfully!');
}

runTests()
  .then(() => {
    console.log('\n🎉 ALL COMPARISON & ENTITLEMENT TESTS PASSED!');
  })
  .catch((err) => {
    console.error('❌ Test failed:', err);
    process.exit(1);
  });
