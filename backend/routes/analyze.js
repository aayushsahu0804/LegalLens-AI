const express = require('express');
const multer = require('multer');
const { extractTextFromPDF } = require('../services/pdfService');
const {
  analyzeLegalDocument,
  answerDocumentQuestion,
  translateLegalAnalysis,
  compareLegalDocuments,
} = require('../services/geminiService');
const { normalizeGeminiAnalysis, LANGUAGE_METADATA } = require('../services/normalizerService');
const { requireEntitlement } = require('../services/entitlementService');

const router = express.Router();

// Configure multer for in-memory upload (25 MB max)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB
  },
  fileFilter: (req, file, cb) => {
    const isPdfMime = file.mimetype === 'application/pdf' || file.mimetype === 'application/x-pdf';
    const isPdfExt = (file.originalname || '').toLowerCase().endsWith('.pdf');
    if (!isPdfMime && !isPdfExt) {
      const err = new Error('Invalid file format. Only PDF documents are supported.');
      err.status = 400;
      return cb(err, false);
    }
    cb(null, true);
  },
});

/**
 * POST /api/analyze
 * Analyzes an uploaded PDF legal document with Google Gemini.
 */
router.post('/analyze', upload.single('document'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No document uploaded. Please attach a valid PDF document.',
      });
    }

    let { persona = 'student', customPersona = '', language = 'en' } = req.body;
    if (!LANGUAGE_METADATA[language]) {
      language = 'en';
    }

    console.log(
      `[LegalLens Analysis] Received "${req.file.originalname}" (${req.file.size} bytes), Persona: "${persona}", Language: "${language}"`
    );

    // 1. Extract text from PDF buffer in-memory
    const { text: documentText, pageCount } = await extractTextFromPDF(req.file.buffer);

    console.log(
      `[LegalLens Analysis] Extracted ${documentText.length} chars across ${pageCount} page(s). Sending to Gemini AI...`
    );

    // 2. Query Gemini AI with structured schema and persona/language weighting
    const rawGeminiData = await analyzeLegalDocument(documentText, {
      persona,
      customPersona,
      language,
      fileName: req.file.originalname,
    });

    // 3. Normalize into LegalLens standard data contract
    const fileMeta = {
      name: req.file.originalname,
      size: req.file.size,
      pageCount,
    };

    const normalizedData = normalizeGeminiAnalysis(rawGeminiData, fileMeta, {
      persona,
      customPersona,
      language,
    });

    console.log(
      `[LegalLens Analysis] Gemini analysis completed successfully for "${req.file.originalname}". Risk Score: ${normalizedData.overallRisk.score}/100`
    );

    return res.status(200).json({
      success: true,
      data: normalizedData,
    });
  } catch (err) {
    console.error('[LegalLens Analysis Error]:', err.message);
    return res.status(err.status || 500).json({
      success: false,
      message: err.message || 'An unexpected error occurred during document analysis.',
    });
  }
});

/**
 * POST /api/ask
 * Answers user questions grounded in document text/context.
 */
router.post('/ask', async (req, res, next) => {
  try {
    let { documentText, analysisContext, question, persona = 'general', language = 'en', fileName = 'document.pdf' } = req.body;
    if (!LANGUAGE_METADATA[language]) {
      language = 'en';
    }

    if (!question || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid question.',
      });
    }

    const textContext = documentText || analysisContext || '';
    if (!textContext.trim()) {
      return res.status(400).json({
        success: false,
        message: 'No document context provided to answer this question.',
      });
    }

    console.log(`[LegalLens Q&A] Processing question: "${question}"`);

    const answerData = await answerDocumentQuestion(textContext, question, {
      persona,
      language,
      fileName,
    });

    return res.status(200).json({
      success: true,
      data: answerData,
    });
  } catch (err) {
    console.error('[LegalLens Q&A Error]:', err.message);
    return res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Failed to generate answer for the question.',
    });
  }
});

/**
 * POST /api/translate
 * Translates an existing analysis into a target language in-place using Gemini.
 * Preserves original legal quotes, numbers, IDs, risk scores, and document workflow context.
 */
router.post('/translate', async (req, res, next) => {
  try {
    const { analysis, targetLanguage = 'hi' } = req.body;

    if (!analysis) {
      return res.status(400).json({
        success: false,
        message: 'No analysis data provided to translate.',
      });
    }

    if (!targetLanguage || !LANGUAGE_METADATA[targetLanguage]) {
      return res.status(400).json({
        success: false,
        message: `Unsupported target language "${targetLanguage}". Supported languages are: ${Object.keys(LANGUAGE_METADATA).join(', ')}`,
      });
    }

    console.log(
      `[LegalLens Translation] Translating analysis for "${analysis.document?.name || 'Document'}" to language code "${targetLanguage}"`
    );

    const translatedAnalysis = await translateLegalAnalysis(analysis, targetLanguage);

    const langInfo = LANGUAGE_METADATA[targetLanguage];

    translatedAnalysis.language = {
      code: targetLanguage,
      label: langInfo.label,
      nativeLabel: langInfo.nativeLabel,
      flag: langInfo.flag,
    };

    console.log(
      `[LegalLens Translation] Successfully translated analysis to ${langInfo.label} (${targetLanguage})`
    );

    return res.status(200).json({
      success: true,
      data: translatedAnalysis,
    });
  } catch (err) {
    console.error('[LegalLens Translation Error]:', err.message);
    return res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Failed to translate document analysis.',
    });
  }
});

/**
 * POST /api/compare
 * Semantically compares Document A vs Document B.
 * Entitlement Restricted: Pro and Premium subscription required.
 */
router.post(
  '/compare',
  requireEntitlement('documentComparison'),
  upload.fields([
    { name: 'documentA', maxCount: 1 },
    { name: 'documentB', maxCount: 1 },
  ]),
  async (req, res, next) => {
    try {
      const fileA = req.files?.documentA?.[0];
      const fileB = req.files?.documentB?.[0];

      if (!fileA || !fileB) {
        return res.status(400).json({
          success: false,
          error: 'MISSING_DOCUMENTS',
          message: 'Both Document A (Original) and Document B (Revised) are required for comparison.',
        });
      }

      let { persona = 'General Business Perspective', language = 'en' } = req.body;
      if (!LANGUAGE_METADATA[language]) {
        language = 'en';
      }

      console.log(
        `[LegalLens Comparison] Comparing "${fileA.originalname}" (${fileA.size} bytes) vs "${fileB.originalname}" (${fileB.size} bytes) for user "${req.user.name}" (${req.user.subscription?.tier})`
      );

      // 1. Extract text from both PDF buffers in memory
      const [parsedA, parsedB] = await Promise.all([
        extractTextFromPDF(fileA.buffer),
        extractTextFromPDF(fileB.buffer),
      ]);

      console.log(
        `[LegalLens Comparison] Extracted Doc A (${parsedA.text.length} chars, ${parsedA.pageCount} pgs) and Doc B (${parsedB.text.length} chars, ${parsedB.pageCount} pgs). Running semantic comparison with Gemini...`
      );

      // 2. Perform deep semantic legal comparison with Gemini
      const rawComparison = await compareLegalDocuments(parsedA.text, parsedB.text, {
        docAName: fileA.originalname,
        docBName: fileB.originalname,
        persona,
        language,
      });

      // 3. Assemble structured comparison response
      const comparisonResult = {
        documentA: {
          name: fileA.originalname,
          size: fileA.size,
          sizeFormatted: `${(fileA.size / (1024 * 1024)).toFixed(2)} MB`,
          pageCount: parsedA.pageCount,
        },
        documentB: {
          name: fileB.originalname,
          size: fileB.size,
          sizeFormatted: `${(fileB.size / (1024 * 1024)).toFixed(2)} MB`,
          pageCount: parsedB.pageCount,
        },
        persona,
        language,
        comparedAt: new Date().toISOString(),
        summary: rawComparison.summary || {
          headline: 'Contract Version Comparison Complete',
          overview: 'Substantive contractual differences analyzed.',
          overallRiskShift: 'Moderate Risk Shift',
          riskShiftScoreDelta: 0,
          keyTakeaways: [],
        },
        statistics: rawComparison.statistics || {
          totalChanges: (rawComparison.materialChanges || []).length,
          highRiskChanges: 0,
          moderateRiskChanges: 0,
          favorableOrLowChanges: 0,
          addedClausesCount: 0,
          removedClausesCount: 0,
          modifiedClausesCount: (rawComparison.materialChanges || []).length,
        },
        materialChanges: Array.isArray(rawComparison.materialChanges)
          ? rawComparison.materialChanges
          : [],
        categoryBreakdown: Array.isArray(rawComparison.categoryBreakdown)
          ? rawComparison.categoryBreakdown
          : [],
        actionableRecommendations: Array.isArray(rawComparison.actionableRecommendations)
          ? rawComparison.actionableRecommendations
          : [],
      };

      console.log(
        `[LegalLens Comparison] Comparison completed. Identified ${comparisonResult.materialChanges.length} material contractual differences.`
      );

      return res.status(200).json({
        success: true,
        data: comparisonResult,
      });
    } catch (err) {
      console.error('[LegalLens Comparison Error]:', err.message);
      return res.status(err.status || 500).json({
        success: false,
        message: err.message || 'An unexpected error occurred during document comparison.',
      });
    }
  }
);

module.exports = router;
