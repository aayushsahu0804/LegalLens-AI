const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { analyzeLegalDocument, answerDocumentQuestion } = require('../services/geminiService');
const { normalizeGeminiAnalysis } = require('../services/normalizerService');

const sampleContractText = `
CONFIDENTIAL INDEPENDENT CONTRACTOR AGREEMENT

This Agreement is entered into as of September 1, 2026, by and between Nexus Tech Inc. ("Company") and Jane Doe ("Contractor").

1. SERVICES AND COMPENSATION
Contractor agrees to provide software engineering services. Company will pay Contractor $75 per hour, net 45 days after invoice receipt. No overtime or benefits will be provided.

2. TERM AND TERMINATION
This Agreement shall commence on September 1, 2026 and continue for 12 months. Company may terminate this Agreement at any time without cause upon 24 hours written notice. Contractor may only terminate with 60 days advance written notice.

3. UNILATERAL INDEMNIFICATION AND LIABILITY
Contractor agrees to unconditionally defend, indemnify, and hold harmless Company, its officers, directors, and affiliates from and against any and all claims, liabilities, damages, losses, or expenses (including unlimited legal fees) arising out of Contractor's work. Contractor's liability under this agreement shall be unlimited. Company's maximum liability to Contractor shall not exceed $100.

4. NON-COMPETE RESTRICTION
During the term of this Agreement and for a period of 24 months following termination, Contractor shall not directly or indirectly engage in, perform services for, consult with, or own any interest in any business that competes with Company worldwide.

5. INTELLECTUAL PROPERTY ASSIGNMENT
Contractor irrevocably assigns to Company all right, title, and interest in and to all inventions, code, designs, and work product created during the term, whether created on or off Company premises.

6. GOVERNING LAW AND DISPUTE RESOLUTION
This Agreement is governed by the laws of the State of Delaware. Any disputes must be resolved through binding arbitration in Wilmington, Delaware, with Contractor paying all initial arbitration filing fees.
`;

async function testFullGeminiAnalysis() {
  console.log('Testing real Gemini AI legal analysis...');
  try {
    const rawAnalysis = await analyzeLegalDocument(sampleContractText, {
      persona: 'freelancer',
      customPersona: 'Solo web developer',
      language: 'en',
      fileName: 'Nexus_Contractor_Agreement.pdf',
    });

    console.log('✓ Raw Gemini response received!');
    console.log('Overall Risk Score:', rawAnalysis.overallRisk?.score);
    console.log('Risk Level:', rawAnalysis.overallRisk?.level);
    console.log('Flagged Clauses Count:', rawAnalysis.flaggedClauses?.length);
    console.log('Obligations Count:', rawAnalysis.obligations?.length);

    const normalized = normalizeGeminiAnalysis(rawAnalysis, {
      name: 'Nexus_Contractor_Agreement.pdf',
      size: 45000,
      pageCount: 2,
    }, {
      persona: 'freelancer',
      customPersona: 'Solo web developer',
      language: 'en',
    });

    console.log('✓ Normalization succeeded!');
    console.log('Normalized Structure Check:');
    console.log('- isDemoMode:', normalized.isDemoMode);
    console.log('- Document Name:', normalized.document.name);
    console.log('- Overall Risk Level:', normalized.overallRisk.level, 'Score:', normalized.overallRisk.score);
    console.log('- Flagged Clause 1:', normalized.flaggedClauses[0]?.title, '| Risk:', normalized.flaggedClauses[0]?.riskLevel);

    console.log('\nTesting Document Q&A with Gemini...');
    const qaResult = await answerDocumentQuestion(sampleContractText, 'Can the company terminate without notice and what is the non-compete period?', {
      persona: 'freelancer',
      language: 'en',
      fileName: 'Nexus_Contractor_Agreement.pdf',
    });
    console.log('✓ Q&A Result:', qaResult.answer);

    console.log('\nALL GEMINI TESTS PASSED SUCCESSFULLY!');
  } catch (err) {
    console.error('Test failed:', err);
    process.exit(1);
  }
}

testFullGeminiAnalysis();
