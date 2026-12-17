const { translateLegalAnalysis } = require('../services/geminiService');
const { normalizeGeminiAnalysis } = require('../services/normalizerService');

async function testDirectTranslate() {
  console.log('Testing translateLegalAnalysis directly with Gemini...');

  const mockAnalysis = normalizeGeminiAnalysis(
    {
      overallRisk: {
        score: 74,
        level: 'High Risk',
        summary: 'The agreement contains high indemnity exposure and unilateral non-compete clauses.',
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

  try {
    const result = await translateLegalAnalysis(mockAnalysis, 'hi');
    console.log('✓ Direct translation succeeded:');
    console.log('  Overview in Hindi:', result.executiveSummary.overview);
    console.log('  Original text untouched:', result.flaggedClauses[0].originalText);
    console.log('  Plain language in Hindi:', result.flaggedClauses[0].plainLanguage);
  } catch (err) {
    console.error('✗ Direct translation error:', err);
  }
}

testDirectTranslate();
