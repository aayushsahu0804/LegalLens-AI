/**
 * LegalLens AI API Client
 * Manages communication with the backend document analysis & Q&A endpoints.
 */

export async function checkBackendHealth() {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) {
      throw new Error(`Backend health check failed (${res.status})`);
    }
    return await res.json();
  } catch (err) {
    return {
      success: false,
      message: err.message,
      geminiConfigured: false,
    };
  }
}

export async function analyzeDocument({ file, persona = 'student', customPersona = '', language = 'en' }) {
  if (!file) {
    throw new Error('No PDF file provided for analysis.');
  }

  const formData = new FormData();
  formData.append('document', file);
  formData.append('persona', persona);
  if (customPersona) {
    formData.append('customPersona', customPersona);
  }
  formData.append('language', language);

  const res = await fetch('/api/analyze', {
    method: 'POST',
    body: formData,
  });

  let json;
  try {
    json = await res.json();
  } catch {
    throw new Error(`Server returned non-JSON response (HTTP ${res.status}).`);
  }

  if (!res.ok || !json.success) {
    const errorMessage = json?.message || `Document analysis failed with status ${res.status}.`;
    const error = new Error(errorMessage);
    error.status = res.status;
    throw error;
  }

  return json.data;
}

export async function askDocumentQuestion({
  documentText = '',
  analysisContext = '',
  question,
  persona = 'general',
  language = 'en',
  fileName = 'document.pdf',
}) {
  if (!question || !question.trim()) {
    throw new Error('Please enter a question to ask.');
  }

  const res = await fetch('/api/ask', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      documentText,
      analysisContext,
      question,
      persona,
      language,
      fileName,
    }),
  });

  let json;
  try {
    json = await res.json();
  } catch {
    throw new Error(`Server returned non-JSON response (HTTP ${res.status}).`);
  }

  if (!res.ok || !json.success) {
    const errorMessage = json?.message || 'Failed to get answer from AI.';
    const error = new Error(errorMessage);
    error.status = res.status;
    throw error;
  }

  return json.data;
}

export async function translateAnalysis({ analysis, targetLanguage }) {
  if (!analysis) {
    throw new Error('No analysis data provided for translation.');
  }

  const res = await fetch('/api/translate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      analysis,
      targetLanguage,
    }),
  });

  let json;
  try {
    json = await res.json();
  } catch {
    throw new Error(`Server returned non-JSON response (HTTP ${res.status}).`);
  }

  if (!res.ok || !json.success) {
    const errorMessage = json?.message || 'Failed to translate document analysis.';
    const error = new Error(errorMessage);
    error.status = res.status;
    throw error;
  }

  return json.data;
}

// ----------------------------------------------------
// Authentication & User Subscription APIs
// ----------------------------------------------------

export async function registerUserApi({ name, email, password }) {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    const error = new Error(json?.message || 'Registration failed.');
    error.status = res.status;
    throw error;
  }
  return json.data;
}

export async function loginUserApi({ email, password }) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    const error = new Error(json?.message || 'Authentication failed.');
    error.status = res.status;
    throw error;
  }
  return json.data;
}

export async function fetchCurrentUserApi(token) {
  if (!token) return null;
  const res = await fetch('/api/auth/me', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json?.message || 'Session expired.');
  }
  return json.data.user;
}

export async function updateSubscriptionApi(token, { tier, billingCycle }) {
  const res = await fetch('/api/auth/subscription', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ tier, billingCycle }),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json?.message || 'Failed to update subscription.');
  }
  return json.data.user;
}

export async function recordAnalysisApi(token, analysisMeta) {
  if (!token) return null;
  const res = await fetch('/api/auth/record-analysis', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(analysisMeta),
  });

  const json = await res.json();
  return json?.data?.user || null;
}

export async function fetchUserHistoryApi(token) {
  if (!token) return [];
  const res = await fetch('/api/auth/history', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const json = await res.json();
  return json?.data?.history || [];
}

/**
 * Compares two PDF legal documents using the server-side comparison endpoint.
 * Requires Pro or Premium authenticated token.
 */
export async function compareDocumentsApi(token, { fileA, fileB, persona = 'General Business Perspective', language = 'en' }) {
  if (!fileA || !fileB) {
    throw new Error('Both Document A and Document B must be selected.');
  }

  const formData = new FormData();
  formData.append('documentA', fileA);
  formData.append('documentB', fileB);
  formData.append('persona', persona);
  formData.append('language', language);

  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch('/api/compare', {
    method: 'POST',
    headers,
    body: formData,
  });

  let json;
  try {
    json = await res.json();
  } catch {
    throw new Error(`Server returned non-JSON response (HTTP ${res.status}).`);
  }

  if (!res.ok || !json.success) {
    const error = new Error(json?.message || 'Document comparison failed.');
    error.status = res.status;
    error.code = json?.error;
    error.currentTier = json?.currentTier;
    error.requiredTiers = json?.requiredTiers;
    throw error;
  }

  return json.data;
}

