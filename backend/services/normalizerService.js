function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

const PERSONA_METADATA = {
  student: { title: 'Student', subtitle: 'Academic & Internships' },
  employee: { title: 'Employee', subtitle: 'Workplace & Employment' },
  freelancer: { title: 'Freelancer', subtitle: 'Independent Contractor' },
  tenant: { title: 'Tenant', subtitle: 'Rental & Leases' },
  founder: { title: 'Startup Founder', subtitle: 'Business & Ventures' },
  other: { title: 'General / Custom', subtitle: 'Personal Legal Review' },
};

const LANGUAGE_METADATA = {
  en: { label: 'English', nativeLabel: 'English', flag: '🇺🇸' },
  hi: { label: 'Hindi', nativeLabel: 'हिन्दी', flag: '🇮🇳' },
  bn: { label: 'Bengali', nativeLabel: 'বাংলা', flag: '🇮🇳' },
  mr: { label: 'Marathi', nativeLabel: 'मराठी', flag: '🇮🇳' },
  te: { label: 'Telugu', nativeLabel: 'తెలుగు', flag: '🇮🇳' },
  gu: { label: 'Gujarati', nativeLabel: 'ગુજરાતી', flag: '🇮🇳' },
  pa: { label: 'Punjabi', nativeLabel: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
  ur: { label: 'Urdu', nativeLabel: 'اردو', flag: '🇮🇳' },
};


/**
 * Normalizes raw Gemini output into the standard LegalLens analysis data contract.
 */
function normalizeGeminiAnalysis(rawGemini, fileMeta = {}, userOptions = {}) {
  const { persona = 'student', customPersona = '', language = 'en' } = userOptions;

  const personaInfo = PERSONA_METADATA[persona] || {
    title: persona || 'User',
    subtitle: 'Custom Perspective',
  };

  const finalPersonaTitle =
    persona === 'other' && customPersona ? `Other (${customPersona})` : personaInfo.title;

  const languageInfo = LANGUAGE_METADATA[language] || {
    label: language,
    nativeLabel: '',
    flag: '🌐',
  };

  const rawRisk = rawGemini.overallRisk || {};
  const rawExec = rawGemini.executiveSummary || {};

  const normalized = {
    isDemoMode: false,
    status: 'Analysis Complete',
    analyzedAt: new Date().toISOString(),
    document: {
      name: fileMeta.originalname || fileMeta.name || 'Uploaded_Document.pdf',
      sizeBytes: fileMeta.size || 0,
      sizeFormatted: fileMeta.sizeFormatted || formatBytes(fileMeta.size || 0),
      fileType: 'PDF Document',
      pages: fileMeta.pageCount || 1,
      uploadDate: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      verifiedFormat: true,
    },
    persona: {
      id: persona,
      title: finalPersonaTitle,
      subtitle: personaInfo.subtitle,
      perspectiveNotice: `Analysis evaluated from the perspective of a ${finalPersonaTitle}.`,
    },
    language: {
      code: language,
      label: languageInfo.label,
      nativeLabel: languageInfo.nativeLabel,
      flag: languageInfo.flag,
    },
    overallRisk: {
      score: typeof rawRisk.score === 'number' ? Math.min(100, Math.max(0, rawRisk.score)) : 50,
      maxScore: 100,
      level: rawRisk.level || 'Moderate Risk',
      color: rawRisk.score >= 75 ? 'red' : rawRisk.score >= 50 ? 'amber' : 'emerald',
      summary: rawRisk.summary || 'Document analyzed successfully.',
      breakdown: Array.isArray(rawRisk.breakdown)
        ? rawRisk.breakdown.map((item) => ({
            category: item.category || 'General Terms',
            score: typeof item.score === 'number' ? Math.min(100, Math.max(0, item.score)) : 50,
            level: item.level || 'Moderate Risk',
            count: item.count || 1,
          }))
        : [],
    },
    executiveSummary: {
      overview: rawExec.overview || 'Legal document analysis complete.',
      whatYouAreAgreeingTo: rawExec.whatYouAreAgreeingTo || 'Contractual rights and obligations analyzed.',
      keyResponsibilities: Array.isArray(rawExec.keyResponsibilities)
        ? rawExec.keyResponsibilities
        : [],
      majorConcerns: Array.isArray(rawExec.majorConcerns) ? rawExec.majorConcerns : [],
    },
    flaggedClauses: Array.isArray(rawGemini.flaggedClauses)
      ? rawGemini.flaggedClauses.map((clause, idx) => ({
          id: clause.id || `clause-${idx + 1}`,
          clauseNumber: clause.clauseNumber || `${idx + 1}`,
          title: clause.title || `Clause ${idx + 1}`,
          riskLevel: clause.riskLevel || 'MODERATE',
          badgeLabel: clause.badgeLabel || `${clause.riskLevel || 'Moderate'} Risk`,
          originalText: clause.originalText || '',
          plainLanguage: clause.plainLanguage || '',
          whyItMatters: clause.whyItMatters || '',
          recommendedAction: clause.recommendedAction || '',
          sourceRef: clause.sourceRef || 'Document Extract',
        }))
      : [],
    obligations: Array.isArray(rawGemini.obligations)
      ? rawGemini.obligations.map((ob, idx) => ({
          id: ob.id || `ob-${idx + 1}`,
          category: ob.category || 'General Obligation',
          title: ob.title || `Obligation ${idx + 1}`,
          description: ob.description || '',
          priority: ob.priority || 'Standard',
          clauseRef: ob.clauseRef || 'Document',
        }))
      : [],
    importantTerms: Array.isArray(rawGemini.importantTerms)
      ? rawGemini.importantTerms.map((term) => ({
          label: term.label || 'Term',
          value: term.value || 'Not specified',
          notes: term.notes || '',
          icon: term.icon || 'calendar',
        }))
      : [],
    recommendedActions: Array.isArray(rawGemini.recommendedActions)
      ? rawGemini.recommendedActions.map((action, idx) => ({
          id: action.id || `rec-${idx + 1}`,
          priority: action.priority || 'Recommended',
          title: action.title || `Action ${idx + 1}`,
          detail: action.detail || '',
        }))
      : [],
    evidence: Array.isArray(rawGemini.evidence)
      ? rawGemini.evidence.map((ev, idx) => ({
          id: ev.id || `ev-${idx + 1}`,
          finding: ev.finding || '',
          clauseRef: ev.clauseRef || '',
          excerpt: ev.excerpt || '',
          sourceLocation: ev.sourceLocation || 'Document Section',
          impact: ev.impact || '',
        }))
      : [],
    sampleQuestions: Array.isArray(rawGemini.sampleQuestions)
      ? rawGemini.sampleQuestions
      : [
          'Can they terminate this agreement without notice?',
          'What are my primary payment responsibilities?',
          'Which clauses expose me to highest liability?',
        ],
  };

  return normalized;
}

module.exports = {
  normalizeGeminiAnalysis,
  formatBytes,
  PERSONA_METADATA,
  LANGUAGE_METADATA,
};
