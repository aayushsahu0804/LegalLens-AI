const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { GoogleGenAI } = require('@google/genai');

/**
 * Initializes the Google Gen AI client with API key validation.
 */
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'your_gemini_api_key_here') {
    const error = new Error(
      'Google Gemini API key is missing or not configured. Please set GEMINI_API_KEY in backend/.env to run real AI document analysis.'
    );
    error.status = 503;
    throw error;
  }

  return new GoogleGenAI({ apiKey });
}

const LANGUAGE_NAMES = {
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  bn: 'Bengali (বাংলা)',
  mr: 'Marathi (मराठी)',
  te: 'Telugu (తెలుగు)',
  gu: 'Gujarati (ગુજરાતી)',
  pa: 'Punjabi (ਪੰਜਾਬੀ)',
  ur: 'Urdu (اردو)',
};


/**
 * Helper to call generateContent with automatic model fallback for resilience.
 */
async function generateWithFallback(ai, options, fallbackModels = ['gemini-3.6-flash', 'gemini-3.5-flash-lite']) {
  const configuredModel = process.env.GEMINI_MODEL;
  const modelsToTry = configuredModel
    ? [configuredModel, ...fallbackModels.filter((m) => m !== configuredModel)]
    : fallbackModels;

  let lastError = null;

  for (const model of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model,
        ...options,
      });
      return { response, modelUsed: model };
    } catch (err) {
      lastError = err;
      console.warn(`[Gemini Service] Model "${model}" failed: ${err.message}. Attempting fallback if available...`);
      // If client auth error or bad request, don't keep trying other models
      if (err.status === 401 || err.status === 403 || err.status === 400) {
        break;
      }
    }
  }

  throw lastError;
}

/**
 * Analyzes legal document text with Google Gemini under strict JSON contract and persona weighting.
 */
async function analyzeLegalDocument(documentText, options = {}) {
  const { persona = 'student', customPersona = '', language = 'en', fileName = 'document.pdf' } = options;

  if (!documentText || documentText.trim().length === 0) {
    const error = new Error('No readable text provided for document analysis.');
    error.status = 400;
    throw error;
  }

  const ai = getGeminiClient();
  const targetLanguage = LANGUAGE_NAMES[language] || language || 'English';

  const systemInstruction = `You are LegalLens AI, an expert AI document analysis assistant.
Your goal is to inspect legal contracts, leases, agreements, and terms to highlight risks, asymmetric liability shifts, restrictive covenants, and essential obligations in clear, plain language.

CRITICAL INSTRUCTIONS & GROUNDING RULES:
1. STRICT DOCUMENT GROUNDING: Base your analysis EXCLUSIVELY on the provided document text. Do NOT fabricate, invent, assume, or hallucinate any clauses, numbers, citations, or facts.
2. VERBATIM ORIGINAL EXTRACTS: In the flagged clauses and evidence, the originalText MUST be an exact verbatim excerpt from the document.
3. PERSONA-AWARE EVALUATION: The user is reviewing this document from the perspective of a: "${persona}" ${customPersona ? `(Specific details: ${customPersona})` : ''}. Prioritize clauses and risks directly affecting someone in this position.
4. OUTPUT LOCALIZATION: All explanations (plain-language breakdowns, why it matters, executive summary, recommendations, obligation descriptions) MUST be written in ${targetLanguage}. Original clause quotations must remain verbatim in the original document language.
5. NON-LAWYER DISCLAIMER: You are an analytical AI tool providing legal intelligence, not formal legal counsel.
6. STRICT JSON ONLY: You must return ONLY a valid JSON object strictly matching the specified structure without any Markdown code blocks (\`\`\`json).`;

  const prompt = `Please perform a thorough, grounded legal risk analysis of the following document.

USER CONTEXT:
- Persona / Standing: ${persona} ${customPersona ? `(${customPersona})` : ''}
- Requested Language: ${targetLanguage}
- Document Filename: ${fileName}

DOCUMENT TEXT:
"""
${documentText.slice(0, 50000)}
"""

REQUIRED JSON STRUCTURE (Return strictly valid JSON):
{
  "overallRisk": {
    "score": <number between 0 and 100 representing overall risk where 0 is safest and 100 is most dangerous>,
    "level": <"Low Risk" | "Moderate Risk" | "High Risk" | "Critical Risk">,
    "summary": <one concise takeaway sentence in ${targetLanguage} summarizing key risks>,
    "breakdown": [
      {
        "category": <string legal area name, e.g. "Liability & Indemnification", "Termination & Cancellation", "Non-Compete & Restrictive Covenants", "Intellectual Property", "Payment & Compensation", "Dispute Resolution">,
        "score": <number 0-100 for this category>,
        "level": <"Low Risk" | "Moderate Risk" | "High Risk">,
        "count": <number of clauses related to this category>
      }
    ]
  },
  "executiveSummary": {
    "overview": <concise 2-3 sentence overview of what this agreement is in ${targetLanguage}>,
    "whatYouAreAgreeingTo": <concise summary of the core commitments and legal scope in ${targetLanguage}>,
    "keyResponsibilities": [
      <string key duty 1 in ${targetLanguage}>,
      <string key duty 2 in ${targetLanguage}>,
      <string key duty 3 in ${targetLanguage}>,
      <string key duty 4 in ${targetLanguage}>
    ],
    "majorConcerns": [
      <string primary risk or one-sided concern 1 in ${targetLanguage}>,
      <string primary risk or one-sided concern 2 in ${targetLanguage}>,
      <string primary risk or one-sided concern 3 in ${targetLanguage}>
    ]
  },
  "flaggedClauses": [
    {
      "id": <string unique slug e.g. "clause-1">,
      "clauseNumber": <string section/clause number or title if available from document, e.g. "8.4">,
      "title": <string concise descriptive title in ${targetLanguage}>,
      "riskLevel": <"HIGH" | "MODERATE" | "LOW" | "INFORMATIONAL">,
      "badgeLabel": <"High Risk" | "Moderate Risk" | "Low Risk" | "Informational">,
      "originalText": <verbatim exact quotation of the clause from the document>,
      "plainLanguage": <clear, simplified plain-language explanation in ${targetLanguage}>,
      "whyItMatters": <clear explanation of practical financial/legal risk to the user in ${targetLanguage}>,
      "recommendedAction": <specific counter-proposal, amendment, or negotiation recommendation in ${targetLanguage}>,
      "sourceRef": <section/page reference if determinable from text, or "Document Extract">
    }
  ],
  "obligations": [
    {
      "id": <string unique slug e.g. "ob-1">,
      "category": <string, e.g. "Payment", "Confidentiality", "Termination Notice", "Acceptance">,
      "title": <string title in ${targetLanguage}>,
      "description": <string clear description of duty in ${targetLanguage}>,
      "priority": <"High" | "Moderate" | "Standard">,
      "clauseRef": <string clause reference if determinable>
    }
  ],
  "importantTerms": [
    {
      "label": <string, e.g. "Contract Duration", "Renewal Terms", "Notice Period", "Payment Deadlines", "Governing Law">,
      "value": <string value extracted from document or "Not specified in document">,
      "notes": <string context in ${targetLanguage}>,
      "icon": <"calendar" | "refresh" | "clock" | "currency" | "scale">
    }
  ],
  "recommendedActions": [
    {
      "id": <string unique slug e.g. "rec-1">,
      "priority": <"Urgent" | "Recommended" | "Standard">,
      "title": <string actionable headline in ${targetLanguage}>,
      "detail": <string practical amendment advice in ${targetLanguage}>
    }
  ],
  "evidence": [
    {
      "id": <string unique slug e.g. "ev-1">,
      "finding": <string key risk finding in ${targetLanguage}>,
      "clauseRef": <string clause reference>,
      "excerpt": <verbatim short quote proving this finding>,
      "sourceLocation": <string approximate location or "Document Section">,
      "impact": <string practical impact summary in ${targetLanguage}>
    }
  ],
  "sampleQuestions": [
    <string grounded question 1 in ${targetLanguage}>,
    <string grounded question 2 in ${targetLanguage}>,
    <string grounded question 3 in ${targetLanguage}>,
    <string grounded question 4 in ${targetLanguage}>
  ]
}`;

  try {
    const { response, modelUsed } = await generateWithFallback(ai, {
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.2, // Low temperature for high factual accuracy and legal rigor
        responseMimeType: 'application/json',
      },
    });

    console.log(`[Gemini Service] Analysis generated successfully using model "${modelUsed}"`);

    const responseText = response.text || '';
    if (!responseText.trim()) {
      throw new Error('Gemini returned an empty response.');
    }

    // Clean potential markdown wrapper if any
    let cleanedJson = responseText.trim();
    if (cleanedJson.startsWith('```json')) {
      cleanedJson = cleanedJson.replace(/^```json/, '').replace(/```$/, '').trim();
    } else if (cleanedJson.startsWith('```')) {
      cleanedJson = cleanedJson.replace(/^```/, '').replace(/```$/, '').trim();
    }

    const parsedData = JSON.parse(cleanedJson);
    return parsedData;
  } catch (err) {
    if (err.status) throw err;
    let status = 502;
    let message = `Gemini AI analysis failed: ${err.message}`;

    if (err.message && (err.message.includes('429') || err.message.includes('RESOURCE_EXHAUSTED'))) {
      status = 429;
      message = 'Gemini API rate limit reached. Please wait a moment and try again.';
    } else if (err.message && (err.message.includes('503') || err.message.includes('UNAVAILABLE'))) {
      status = 503;
      message = 'Gemini AI service is temporarily busy. Please try again in a few seconds.';
    }

    const error = new Error(message);
    error.status = status;
    error.originalError = err;
    throw error;
  }
}

/**
 * Answers a user question grounded strictly in the document text.
 */
async function answerDocumentQuestion(documentText, question, options = {}) {
  const { persona = 'general', language = 'en', fileName = 'document.pdf' } = options;

  if (!documentText || documentText.trim().length === 0) {
    const error = new Error('No document context provided to answer question.');
    error.status = 400;
    throw error;
  }

  const ai = getGeminiClient();
  const targetLanguage = LANGUAGE_NAMES[language] || language || 'English';

  const systemInstruction = `You are LegalLens AI, a document Q&A assistant.
Answer the user's question accurately and concisely, basing your response EXCLUSIVELY on the provided document.
- Cite specific clauses or sections when answering.
- If the document does NOT contain information to answer the question, clearly state: "The provided document does not contain terms addressing this question."
- Do NOT fabricate terms, clauses, or legal assertions.
- Answer in ${targetLanguage}.
- Include a short disclaimer that this is informational and not legal advice.`;

  const prompt = `DOCUMENT CONTEXT (${fileName}):
"""
${documentText.slice(0, 40000)}
"""

USER PERSPECTIVE: ${persona}
USER QUESTION: "${question}"

Provide a direct, grounded answer with relevant clause citations if found.`;

  try {
    const { response, modelUsed } = await generateWithFallback(ai, {
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.2,
      },
    });

    console.log(`[Gemini Service] Q&A response generated using model "${modelUsed}"`);

    return {
      question,
      answer: response.text || 'No answer generated.',
      grounded: true,
      timestamp: new Date().toISOString(),
    };
  } catch (err) {
    if (err.status) throw err;
    let status = 502;
    let message = `Failed to generate answer from Gemini: ${err.message}`;

    if (err.message && (err.message.includes('429') || err.message.includes('RESOURCE_EXHAUSTED'))) {
      status = 429;
      message = 'Gemini API rate limit reached. Please wait a moment and try again.';
    } else if (err.message && (err.message.includes('503') || err.message.includes('UNAVAILABLE'))) {
      status = 503;
      message = 'Gemini AI service is temporarily busy. Please try again in a few seconds.';
    }

    const error = new Error(message);
    error.status = status;
    throw error;
  }
}

/**
 * Translates structured analysis explanations into a target language using Gemini.
 * Preserves original legal quotes, numbers, IDs, risk scores, and document metadata.
 */
async function translateLegalAnalysis(analysisData, targetLanguageCode = 'hi') {
  if (!analysisData) {
    const error = new Error('No analysis data provided for translation.');
    error.status = 400;
    throw error;
  }

  const ai = getGeminiClient();
  const targetLanguageName = LANGUAGE_NAMES[targetLanguageCode] || targetLanguageCode || 'English';

  const translatablePayload = {
    overallRiskSummary: analysisData.overallRisk?.summary || '',
    executiveSummary: analysisData.executiveSummary || {},
    flaggedClauses: (analysisData.flaggedClauses || []).map((c) => ({
      id: c.id,
      title: c.title,
      plainLanguage: c.plainLanguage,
      whyItMatters: c.whyItMatters,
      recommendedAction: c.recommendedAction,
    })),
    obligations: (analysisData.obligations || []).map((o) => ({
      id: o.id,
      category: o.category,
      title: o.title,
      description: o.description,
    })),
    importantTerms: (analysisData.importantTerms || []).map((t, idx) => ({
      index: idx,
      label: t.label,
      notes: t.notes,
    })),
    recommendedActions: (analysisData.recommendedActions || []).map((r) => ({
      id: r.id,
      title: r.title,
      detail: r.detail,
    })),
    evidence: (analysisData.evidence || []).map((e) => ({
      id: e.id,
      finding: e.finding,
      impact: e.impact,
    })),
    sampleQuestions: analysisData.sampleQuestions || [],
  };

  const systemInstruction = `You are LegalLens AI Translation Engine.
Your task is to translate AI-generated legal explanations, plain-language summaries, risks, and recommendations into ${targetLanguageName}.

CRITICAL GROUNDING & FIDELITY RULES:
1. TARGET LANGUAGE: Translate all user-facing legal explanations into ${targetLanguageName}.
2. ACCURACY: Maintain high legal precision and clarity suitable for non-lawyer comprehension.
3. PRESERVE KEYS & IDS: Return the exact same JSON key names, array lengths, and unique IDs ('id', 'index').
4. DO NOT INVENT OR ALTER FACTS: Only translate the text accurately into ${targetLanguageName}.
5. STRICT JSON ONLY: You must return ONLY a valid JSON object strictly matching the structure provided without markdown wrappers.`;

  const prompt = `Translate the following structured legal analysis explanations into ${targetLanguageName}.

CONTENT TO TRANSLATE (JSON):
"""
${JSON.stringify(translatablePayload, null, 2)}
"""

REQUIRED JSON RETURN STRUCTURE:
{
  "overallRiskSummary": <translated summary in ${targetLanguageName}>,
  "executiveSummary": {
    "overview": <translated overview in ${targetLanguageName}>,
    "whatYouAreAgreeingTo": <translated text in ${targetLanguageName}>,
    "keyResponsibilities": [<translated item 1>, <translated item 2>, ...],
    "majorConcerns": [<translated item 1>, <translated item 2>, ...]
  },
  "flaggedClauses": [
    {
      "id": <same id>,
      "title": <translated title in ${targetLanguageName}>,
      "plainLanguage": <translated plain language in ${targetLanguageName}>,
      "whyItMatters": <translated why it matters in ${targetLanguageName}>,
      "recommendedAction": <translated recommendation in ${targetLanguageName}>
    }
  ],
  "obligations": [
    {
      "id": <same id>,
      "category": <translated category or term in ${targetLanguageName}>,
      "title": <translated title in ${targetLanguageName}>,
      "description": <translated description in ${targetLanguageName}>
    }
  ],
  "importantTerms": [
    {
      "index": <same index>,
      "label": <translated label in ${targetLanguageName}>,
      "notes": <translated notes in ${targetLanguageName}>
    }
  ],
  "recommendedActions": [
    {
      "id": <same id>,
      "title": <translated title in ${targetLanguageName}>,
      "detail": <translated detail in ${targetLanguageName}>
    }
  ],
  "evidence": [
    {
      "id": <same id>,
      "finding": <translated finding in ${targetLanguageName}>,
      "impact": <translated impact in ${targetLanguageName}>
    }
  ],
  "sampleQuestions": [
    <translated sample question 1 in ${targetLanguageName}>,
    <translated sample question 2 in ${targetLanguageName}>
  ]
}`;

  try {
    const { response, modelUsed } = await generateWithFallback(ai, {
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    });

    console.log(`[Gemini Service] Analysis translated to "${targetLanguageName}" using model "${modelUsed}"`);

    const responseText = response.text || '';
    let cleanedJson = responseText.trim();
    if (cleanedJson.startsWith('```json')) {
      cleanedJson = cleanedJson.replace(/^```json/, '').replace(/```$/, '').trim();
    } else if (cleanedJson.startsWith('```')) {
      cleanedJson = cleanedJson.replace(/^```/, '').replace(/```$/, '').trim();
    }

    const translated = JSON.parse(cleanedJson);

    // Deep-clone original analysis and merge translated fields while keeping verbatim quotes/scores untouched
    const clonedAnalysis = JSON.parse(JSON.stringify(analysisData));

    // Update overall risk summary
    if (translated.overallRiskSummary && clonedAnalysis.overallRisk) {
      clonedAnalysis.overallRisk.summary = translated.overallRiskSummary;
    }

    // Update executive summary
    if (translated.executiveSummary && clonedAnalysis.executiveSummary) {
      clonedAnalysis.executiveSummary.overview =
        translated.executiveSummary.overview || clonedAnalysis.executiveSummary.overview;
      clonedAnalysis.executiveSummary.whatYouAreAgreeingTo =
        translated.executiveSummary.whatYouAreAgreeingTo || clonedAnalysis.executiveSummary.whatYouAreAgreeingTo;
      if (Array.isArray(translated.executiveSummary.keyResponsibilities)) {
        clonedAnalysis.executiveSummary.keyResponsibilities = translated.executiveSummary.keyResponsibilities;
      }
      if (Array.isArray(translated.executiveSummary.majorConcerns)) {
        clonedAnalysis.executiveSummary.majorConcerns = translated.executiveSummary.majorConcerns;
      }
    }

    // Merge flagged clauses
    if (Array.isArray(translated.flaggedClauses) && Array.isArray(clonedAnalysis.flaggedClauses)) {
      const transMap = new Map(translated.flaggedClauses.map((c) => [c.id, c]));
      clonedAnalysis.flaggedClauses = clonedAnalysis.flaggedClauses.map((clause) => {
        const tr = transMap.get(clause.id);
        if (!tr) return clause;
        return {
          ...clause,
          title: tr.title || clause.title,
          plainLanguage: tr.plainLanguage || clause.plainLanguage,
          whyItMatters: tr.whyItMatters || clause.whyItMatters,
          recommendedAction: tr.recommendedAction || clause.recommendedAction,
          // originalText, clauseNumber, sourceRef remain verbatim untouched!
        };
      });
    }

    // Merge obligations
    if (Array.isArray(translated.obligations) && Array.isArray(clonedAnalysis.obligations)) {
      const transMap = new Map(translated.obligations.map((o) => [o.id, o]));
      clonedAnalysis.obligations = clonedAnalysis.obligations.map((ob) => {
        const tr = transMap.get(ob.id);
        if (!tr) return ob;
        return {
          ...ob,
          category: tr.category || ob.category,
          title: tr.title || ob.title,
          description: tr.description || ob.description,
        };
      });
    }

    // Merge important terms
    if (Array.isArray(translated.importantTerms) && Array.isArray(clonedAnalysis.importantTerms)) {
      clonedAnalysis.importantTerms = clonedAnalysis.importantTerms.map((term, idx) => {
        const tr = translated.importantTerms[idx] || translated.importantTerms.find((t) => t.index === idx);
        if (!tr) return term;
        return {
          ...term,
          label: tr.label || term.label,
          notes: tr.notes || term.notes,
        };
      });
    }

    // Merge recommended actions
    if (Array.isArray(translated.recommendedActions) && Array.isArray(clonedAnalysis.recommendedActions)) {
      const transMap = new Map(translated.recommendedActions.map((r) => [r.id, r]));
      clonedAnalysis.recommendedActions = clonedAnalysis.recommendedActions.map((action) => {
        const tr = transMap.get(action.id);
        if (!tr) return action;
        return {
          ...action,
          title: tr.title || action.title,
          detail: tr.detail || action.detail,
        };
      });
    }

    // Merge evidence impact and findings
    if (Array.isArray(translated.evidence) && Array.isArray(clonedAnalysis.evidence)) {
      const transMap = new Map(translated.evidence.map((e) => [e.id, e]));
      clonedAnalysis.evidence = clonedAnalysis.evidence.map((ev) => {
        const tr = transMap.get(ev.id);
        if (!tr) return ev;
        return {
          ...ev,
          finding: tr.finding || ev.finding,
          impact: tr.impact || ev.impact,
          // excerpt remains verbatim untouched!
        };
      });
    }

    // Merge sample questions
    if (Array.isArray(translated.sampleQuestions)) {
      clonedAnalysis.sampleQuestions = translated.sampleQuestions;
    }

    return clonedAnalysis;
  } catch (err) {
    if (err.status) throw err;
    let status = 502;
    let message = `Failed to translate analysis: ${err.message}`;

    if (err.message && (err.message.includes('429') || err.message.includes('RESOURCE_EXHAUSTED'))) {
      status = 429;
      message = 'Gemini API rate limit reached. Please wait a moment and try again.';
    } else if (err.message && (err.message.includes('503') || err.message.includes('UNAVAILABLE'))) {
      status = 503;
      message = 'Gemini AI service is temporarily busy. Please try again in a few seconds.';
    }

    const error = new Error(message);
    error.status = status;
    throw error;
  }
}

/**
 * Semantically compares two legal documents using Gemini AI to identify contractual differences,
 * added/removed/modified clauses, risk shifts, and actionable counter-proposals.
 */
async function compareLegalDocuments(docAText, docBText, options = {}) {
  const {
    docAName = 'Document A (Original)',
    docBName = 'Document B (Revised)',
    persona = 'general',
    language = 'en',
  } = options;

  if (!docAText || !docBText) {
    const error = new Error('Both Document A and Document B are required for comparison.');
    error.status = 400;
    throw error;
  }

  const ai = getGeminiClient();
  const targetLanguage = LANGUAGE_NAMES[language] || language || 'English';

  const systemInstruction = `You are LegalLens AI Document Comparison & Differential Legal Analysis Engine.
Your task is to perform an in-depth semantic and legal comparison between two versions of a legal contract/document:
- Document A: Original / Base Version ("${docAName}")
- Document B: Revised / Counterpart Version ("${docBName}")

CRITICAL RULES:
1. SEMANTIC LEGAL COMPARISON: Do NOT perform a superficial character-by-character diff. Analyze substantive contractual alterations: changed rights, added obligations, removed protections, altered liabilities, indemnities, payment/pricing terms, termination conditions, non-competes, IP assignments, dispute mechanisms, and warranties.
2. STRICT DOCUMENT GROUNDING: Every finding MUST cite exact verbatim excerpts from Document A and Document B where applicable. Never hallucinate or fabricate text. If a clause was newly added in B, docAExcerpt should be null. If removed from A, docBExcerpt should be null.
3. RISK SHIFT EVALUATION: Assess the overall risk trajectory from Document A to Document B (e.g. Increased Risk, Moderate Shift, Favorable, Neutral) from the perspective of "${persona}".
4. OUTPUT LOCALIZATION: All explanations, takeaways, summaries, and recommendations must be written in ${targetLanguage}. Original clause extracts must remain verbatim in their original document language.
5. STRICT JSON ONLY: Return ONLY a valid JSON object strictly matching the structure provided without markdown wrappers.`;

  const prompt = `Please compare Document A against Document B and generate a comprehensive semantic legal differential analysis.

USER PERSPECTIVE: ${persona}
OUTPUT LANGUAGE: ${targetLanguage}
DOCUMENT A NAME: ${docAName}
DOCUMENT B NAME: ${docBName}

DOCUMENT A (ORIGINAL / BASE):
"""
${docAText.slice(0, 35000)}
"""

DOCUMENT B (REVISED / COUNTERPART):
"""
${docBText.slice(0, 35000)}
"""

REQUIRED JSON OUTPUT STRUCTURE:
{
  "summary": {
    "headline": "<string concise headline of comparison in ${targetLanguage}>",
    "overview": "<string detailed overview comparing the two drafts in ${targetLanguage}>",
    "overallRiskShift": "<'Increased Risk' | 'Moderate Risk Shift' | 'Low/Favorable Shift' | 'Neutral Refinements'>",
    "riskShiftScoreDelta": 15,
    "keyTakeaways": [
      "<string takeaway 1 in ${targetLanguage}>",
      "<string takeaway 2 in ${targetLanguage}>",
      "<string takeaway 3 in ${targetLanguage}>"
    ]
  },
  "statistics": {
    "totalChanges": 8,
    "highRiskChanges": 2,
    "moderateRiskChanges": 4,
    "favorableOrLowChanges": 2,
    "addedClausesCount": 2,
    "removedClausesCount": 1,
    "modifiedClausesCount": 5
  },
  "materialChanges": [
    {
      "id": "chg_1",
      "category": "Liability & Indemnification",
      "changeType": "modified",
      "clauseRef": "Clause 8.4 — Limitation of Liability",
      "docAExcerpt": "Liability capped at total fees paid under this agreement in the preceding 12 months.",
      "docBExcerpt": "Contractor shall bear unlimited liability for all damages, losses, and third-party claims.",
      "whatChanged": "The liability cap has been completely removed in Document B, creating unlimited exposure.",
      "plainLanguage": "Under the new version, you are liable for all possible damages without any maximum cap.",
      "whyItMatters": "This dramatically increases financial and legal exposure in the event of any contractual dispute or claim.",
      "riskLevel": "High"
    }
  ],
  "categoryBreakdown": [
    {
      "category": "Liability & Indemnification",
      "status": "Significantly Modified",
      "riskLevel": "High",
      "summary": "<string brief summary of impact in ${targetLanguage}>"
    }
  ],
  "actionableRecommendations": [
    {
      "id": "rec_1",
      "priority": "High",
      "title": "<string title of recommendation in ${targetLanguage}>",
      "counterProposal": "<string concrete suggested wording or negotiation counter-proposal in ${targetLanguage}>",
      "rationale": "<string strategic rationale in ${targetLanguage}>"
    }
  ]
}`;

  try {
    const { response, modelUsed } = await generateWithFallback(ai, {
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    });

    console.log(`[Gemini Service] Comparison completed using model "${modelUsed}"`);
    const responseText = response.text || '';
    let cleanedJson = responseText.trim();
    if (cleanedJson.startsWith('```json')) {
      cleanedJson = cleanedJson.replace(/^```json/, '').replace(/```$/, '').trim();
    } else if (cleanedJson.startsWith('```')) {
      cleanedJson = cleanedJson.replace(/^```/, '').replace(/```$/, '').trim();
    }

    const parsed = JSON.parse(cleanedJson);
    return parsed;
  } catch (err) {
    if (err.status) throw err;
    let status = 502;
    let message = `Comparison failed: ${err.message}`;

    if (err.message && (err.message.includes('429') || err.message.includes('RESOURCE_EXHAUSTED'))) {
      status = 429;
      message = 'Gemini API rate limit reached. Please wait a moment and try again.';
    } else if (err.message && (err.message.includes('503') || err.message.includes('UNAVAILABLE'))) {
      status = 503;
      message = 'Gemini AI service is temporarily busy. Please try again in a few seconds.';
    }

    const error = new Error(message);
    error.status = status;
    throw error;
  }
}

module.exports = {
  analyzeLegalDocument,
  answerDocumentQuestion,
  translateLegalAnalysis,
  compareLegalDocuments,
};


