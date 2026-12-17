const { normalizeGeminiAnalysis } = require('../services/normalizerService');

async function testHttpTranslate() {
  console.log('Testing HTTP POST /api/translate directly...');

  const mockAnalysis = normalizeGeminiAnalysis(
    {
      overallRisk: {
        score: 74,
        level: 'High Risk',
        summary: 'The agreement contains high indemnity exposure.',
      },
      executiveSummary: {
        overview: 'This is a sample commercial services contract.',
        whatYouAreAgreeingTo: 'You agree to deliver software milestones and assume third-party liabilities.',
        keyResponsibilities: ['Deliver milestones on time'],
        majorConcerns: ['Uncapped indemnification'],
      },
      flaggedClauses: [
        {
          id: 'c-1',
          clauseNumber: '8.4',
          title: 'Indemnification & Liability',
          riskLevel: 'HIGH',
          badgeLabel: 'High Risk',
          originalText: 'Contractor shall unconditionally indemnify client.',
          plainLanguage: 'You take on 100% of lawsuit costs.',
          whyItMatters: 'Could cost thousands.',
          recommendedAction: 'Cap liability at fees paid.',
          sourceRef: 'Section 8.4',
        },
      ],
      obligations: [],
      importantTerms: [],
      recommendedActions: [],
      evidence: [],
      sampleQuestions: [],
    },
    { name: 'Commercial_Agreement.pdf', size: 102400, pageCount: 2 },
    { persona: 'employee', language: 'en' }
  );

  const res = await fetch('http://localhost:5000/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      analysis: mockAnalysis,
      targetLanguage: 'bn',
    }),
  });

  const json = await res.json();
  console.log('HTTP Translate response success:', json.success);
  console.log('Translated to:', json.data.language.label);
  console.log('Bengali overview:', json.data.executiveSummary.overview);
  console.log('Original text preserved:', json.data.flaggedClauses[0].originalText);
}

testHttpTranslate().catch(console.error);
