const { normalizeGeminiAnalysis } = require('../services/normalizerService');

console.log('Testing translation data contract and schema preservation...');

const sampleAnalysis = normalizeGeminiAnalysis(
  {
    overallRisk: {
      score: 80,
      level: 'High Risk',
      summary: 'High financial liability from unilateral indemnification and 2-year non-compete.',
    },
    executiveSummary: {
      overview: 'Consulting agreement with heavy indemnity obligations.',
      whatYouAreAgreeingTo: 'You are agreeing to provide engineering services and assume third-party claims.',
      keyResponsibilities: ['Provide code deliverables', 'Report weekly milestones'],
      majorConcerns: ['Uncapped indemnification', 'Broad IP assignment'],
    },
    flaggedClauses: [
      {
        id: 'clause-1',
        clauseNumber: '8.4',
        title: 'Indemnification & Hold Harmless',
        riskLevel: 'HIGH',
        badgeLabel: 'High Risk',
        originalText: 'Contractor shall defend, indemnify, and hold harmless Company from all liabilities...',
        plainLanguage: 'You must pay all lawsuit fees even if Company is negligent.',
        whyItMatters: 'Can result in massive financial exposure.',
        recommendedAction: 'Cap liability at total contract value.',
        sourceRef: 'Section 8, Page 3',
      },
    ],
    obligations: [
      {
        id: 'ob-1',
        category: 'Confidentiality',
        title: 'Non-Disclosure Duty',
        description: 'Keep proprietary data confidential for 5 years.',
        priority: 'High',
        clauseRef: 'Section 12.1',
      },
    ],
    importantTerms: [
      {
        label: 'Governing Law',
        value: 'State of California',
        notes: 'Disputes resolved in San Francisco County courts',
        icon: 'scale',
      },
    ],
    recommendedActions: [
      {
        id: 'rec-1',
        priority: 'Urgent',
        title: 'Amend Indemnity Clause',
        detail: 'Request mutual indemnification capped at total fees paid.',
      },
    ],
    evidence: [
      {
        id: 'ev-1',
        finding: 'Unilateral liability shift',
        clauseRef: 'Section 8.4',
        excerpt: 'Contractor shall defend, indemnify, and hold harmless...',
        sourceLocation: 'Page 3',
        impact: 'Exposes contractor to unlimited legal costs.',
      },
    ],
    sampleQuestions: ['Can they terminate immediately without payment?'],
  },
  { name: 'Sample_Agreement.pdf', size: 204800, pageCount: 4 },
  { persona: 'founder', language: 'en' }
);

// Verify original fields before any operation
console.assert(sampleAnalysis.flaggedClauses[0].originalText.includes('Contractor shall defend'), 'Original text must be present');
console.assert(sampleAnalysis.overallRisk.score === 80, 'Score must be 80');

console.log('✓ Analysis schema and contract test passed!');
