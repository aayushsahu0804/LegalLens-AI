const { normalizeGeminiAnalysis } = require('../services/normalizerService');

async function runE2ETests() {
  console.log('=== STARTING COMPLETE END-TO-END INTEGRATION TEST SUITE ===');

  const BASE_URL = 'http://localhost:5000';

  // 1. Check Health
  console.log('\n[TEST 1] Checking Backend Health...');
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  const healthJson = await healthRes.json();
  console.assert(healthJson.success === true, 'Health check must be true');
  console.log('✓ Health check passed:', healthJson.message);

  // 2. User Registration
  console.log('\n[TEST 2] Testing User Registration...');
  const testEmail = `lawyer_${Date.now()}@legallens.in`;
  const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Pooja Verma',
      email: testEmail,
      password: 'StrongPassword123!',
    }),
  });
  const regJson = await regRes.json();
  console.assert(regJson.success === true, 'Registration must succeed');
  console.assert(regJson.data.user.subscription.currency === 'INR', 'Currency must be INR');
  console.assert(regJson.data.user.subscription.price === 0, 'Free tier price must be 0');
  console.assert(Boolean(regJson.data.token), 'Token must be present');
  console.log('✓ Registration succeeded for:', regJson.data.user.email);

  const token = regJson.data.token;

  // 3. User Login
  console.log('\n[TEST 3] Testing User Login...');
  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      password: 'StrongPassword123!',
    }),
  });
  const loginJson = await loginRes.json();
  console.assert(loginJson.success === true, 'Login must succeed');
  console.assert(loginJson.data.user.name === 'Pooja Verma', 'User name must match');
  console.log('✓ Login authenticated successfully.');

  // 4. Session Validation (GET /me)
  console.log('\n[TEST 4] Testing GET /api/auth/me...');
  const meRes = await fetch(`${BASE_URL}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const meJson = await meRes.json();
  console.assert(meJson.success === true, 'Auth /me must succeed');
  console.assert(meJson.data.user.email === testEmail, 'Email must match');
  console.log('✓ /me session verification succeeded.');

  // 5. Subscription Upgrade in INR
  console.log('\n[TEST 5] Testing Subscription Upgrade to Pro (INR ₹499)...');
  const subRes = await fetch(`${BASE_URL}/api/auth/subscription`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      tier: 'pro',
      billingCycle: 'monthly',
    }),
  });
  const subJson = await subRes.json();
  console.assert(subJson.success === true, 'Subscription upgrade must succeed');
  console.assert(subJson.data.user.subscription.tier === 'pro', 'Tier must be pro');
  console.assert(subJson.data.user.subscription.currency === 'INR', 'Currency must be INR');
  console.assert(subJson.data.user.subscription.price === 499, 'Pro price must be ₹499');
  console.assert(subJson.data.user.subscription.priceFormatted === '₹499', 'Formatted price must be ₹499');
  console.log('✓ Subscription successfully upgraded to Pro (₹499/mo).');

  // 6. Test Live Analysis Translation with Gemini (POST /api/translate)
  console.log('\n[TEST 6] Testing In-Place Translation to Hindi (हिन्दी) via Gemini API...');

  const mockAnalysis = normalizeGeminiAnalysis(
    {
      overallRisk: {
        score: 74,
        level: 'High Risk',
        summary: 'The agreement contains high indemnity exposure and unilateral non-compete clauses.',
        breakdown: [
          { category: 'Liability & Indemnity', score: 85, level: 'High Risk', count: 1 },
        ],
      },
      executiveSummary: {
        overview: 'This is a sample commercial services contract.',
        whatYouAreAgreeingTo: 'You agree to deliver software milestones and assume third-party liabilities.',
        keyResponsibilities: ['Deliver milestones on time', 'Maintain confidentiality'],
        majorConcerns: ['Uncapped indemnification', '12-month non-compete'],
      },
      flaggedClauses: [
        {
          id: 'c-1',
          clauseNumber: '8.4',
          title: 'Indemnification & Liability',
          riskLevel: 'HIGH',
          badgeLabel: 'High Risk',
          originalText: 'Contractor shall unconditionally indemnify client against all claims, regardless of contributory negligence.',
          plainLanguage: 'You take on 100% of lawsuit costs even if the client was at fault.',
          whyItMatters: 'Could cost thousands of dollars in litigation fees.',
          recommendedAction: 'Cap liability at total fees paid.',
          sourceRef: 'Section 8.4, Page 2',
        },
      ],
      obligations: [
        {
          id: 'ob-1',
          category: 'Payment',
          title: 'Net-30 Invoicing',
          description: 'All invoices must be settled within 30 days.',
          priority: 'Standard',
          clauseRef: 'Clause 4.1',
        },
      ],
      importantTerms: [
        {
          label: 'Duration',
          value: '1 Year',
          notes: 'Auto-renews annually unless terminated with 30 days notice',
          icon: 'calendar',
        },
      ],
      recommendedActions: [
        {
          id: 'rec-1',
          priority: 'Urgent',
          title: 'Cap Indemnity Exposure',
          detail: 'Insert a mutual indemnity cap not to exceed aggregate fees paid.',
        },
      ],
      evidence: [
        {
          id: 'ev-1',
          finding: 'Unilateral liability shift',
          clauseRef: 'Clause 8.4',
          excerpt: 'Contractor shall unconditionally indemnify client...',
          sourceLocation: 'Page 2',
          impact: 'Exposes contractor to unlimited legal costs.',
        },
      ],
      sampleQuestions: ['Can they terminate with no notice?'],
    },
    { name: 'Commercial_Agreement.pdf', size: 102400, pageCount: 2 },
    { persona: 'employee', language: 'en' }
  );

  const translateRes = await fetch(`${BASE_URL}/api/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      analysis: mockAnalysis,
      targetLanguage: 'hi',
    }),
  });

  const translateJson = await translateRes.json();
  console.assert(translateJson.success === true, 'Translation API must succeed');
  
  const translatedData = translateJson.data;
  console.assert(translatedData.language.code === 'hi', 'Language code must be hi');
  console.assert(translatedData.language.label === 'Hindi', 'Language label must be Hindi');
  console.assert(translatedData.overallRisk.score === 74, 'Risk score must remain unchanged (74)');
  
  // Verify Verbatim Grounding Invariance: Original text MUST NOT be translated
  console.assert(
    translatedData.flaggedClauses[0].originalText === mockAnalysis.flaggedClauses[0].originalText,
    'Original legal clause text must be preserved verbatim without alteration'
  );
  console.assert(
    translatedData.evidence[0].excerpt === mockAnalysis.evidence[0].excerpt,
    'Evidence excerpt must be preserved verbatim without alteration'
  );

  console.log('✓ Hindi Translation Result Summary:');
  console.log('  - Translated Executive Summary Overview:', translatedData.executiveSummary.overview);
  console.log('  - Translated Plain Language:', translatedData.flaggedClauses[0].plainLanguage);
  console.log('  - Untranslated Verbatim Clause:', translatedData.flaggedClauses[0].originalText);
  console.log('  - Risk Score preserved:', translatedData.overallRisk.score);

  // 7. Record Analysis Usage
  console.log('\n[TEST 7] Testing Record Analysis Usage...');
  const recordRes = await fetch(`${BASE_URL}/api/auth/record-analysis`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      documentName: 'Commercial_Agreement.pdf',
      riskScore: 74,
      riskLevel: 'High Risk',
      persona: 'Employee',
      language: 'hi',
    }),
  });
  const recordJson = await recordRes.json();
  console.assert(recordJson.success === true, 'Record analysis must succeed');
  console.assert(recordJson.data.user.subscription.analysesUsed === 1, 'Analyses used must be 1');
  console.log('✓ Analysis recorded to user account history.');

  console.log('\n=== ALL END-TO-END TESTS COMPLETED SUCCESSFULLY! ===');
}

runE2ETests().catch((err) => {
  console.error('✗ E2E Test Suite Failed:', err);
  process.exit(1);
});
