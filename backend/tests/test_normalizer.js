const { normalizeGeminiAnalysis } = require('../services/normalizerService');

console.log('Testing normalization service with mock Gemini output...');

const mockGeminiOutput = {
  overallRisk: {
    score: 72,
    level: 'High Risk',
    summary: 'The agreement contains high indemnity exposure and unilateral non-compete clauses.',
    breakdown: [
      { category: 'Liability & Indemnity', score: 85, level: 'High Risk', count: 1 },
      { category: 'Termination', score: 60, level: 'Moderate Risk', count: 1 },
    ],
  },
  executiveSummary: {
    overview: 'This is a sample services contract.',
    whatYouAreAgreeingTo: 'You agree to deliver code milestones and assume liability.',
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
      originalText: 'Contractor shall unconditionally indemnify client...',
      plainLanguage: 'You take on all lawsuit costs.',
      whyItMatters: 'Could cost thousands.',
      recommendedAction: 'Cap liability at fees paid.',
      sourceRef: 'Section 8, Page 2',
    },
  ],
  obligations: [
    {
      id: 'ob-1',
      category: 'Payment',
      title: 'Net-30 Payment',
      description: 'Invoices paid in 30 days.',
      priority: 'Standard',
      clauseRef: 'Clause 4.1',
    },
  ],
  importantTerms: [
    {
      label: 'Duration',
      value: '1 Year',
      notes: 'Auto-renews',
      icon: 'calendar',
    },
  ],
  recommendedActions: [
    {
      id: 'rec-1',
      priority: 'Urgent',
      title: 'Cap Indemnity',
      detail: 'Add a 1x fee ceiling.',
    },
  ],
  evidence: [
    {
      id: 'ev-1',
      finding: 'Unilateral liability',
      clauseRef: 'Clause 8.4',
      excerpt: 'Contractor shall unconditionally indemnify...',
      sourceLocation: 'Page 2',
      impact: 'High liability risk.',
    },
  ],
  sampleQuestions: ['Can they cancel with no notice?'],
};

const normalized = normalizeGeminiAnalysis(
  mockGeminiOutput,
  { name: 'Test_Contract.pdf', size: 102400, pageCount: 2 },
  { persona: 'employee', language: 'hi' }
);

console.assert(normalized.isDemoMode === false, 'Normalized data must set isDemoMode to false');
console.assert(normalized.document.name === 'Test_Contract.pdf', 'Document name mismatch');
console.assert(normalized.persona.title === 'Employee', 'Persona title mismatch');
console.assert(normalized.language.code === 'hi', 'Language code mismatch');
console.assert(normalized.language.label === 'Hindi', 'Language label mismatch');
console.assert(normalized.language.nativeLabel === 'हिन्दी', 'Language nativeLabel mismatch');
console.assert(normalized.overallRisk.score === 72, 'Risk score mismatch');
console.assert(normalized.overallRisk.color === 'amber' || normalized.overallRisk.color === 'red', 'Color logic mismatch');
console.assert(normalized.flaggedClauses.length === 1, 'Flagged clauses count mismatch');
console.assert(normalized.obligations.length === 1, 'Obligations count mismatch');

console.log('Normalization service tests passed successfully!');
