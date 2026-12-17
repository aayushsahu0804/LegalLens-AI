import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

// ============================================================================
// 1. TYPOGRAPHY & MULTILINGUAL FONT REGISTRY
// ============================================================================

const LANGUAGE_FONT_MAP = {
  en: {
    family: 'NotoSans',
    regFile: 'NotoSans-Regular.ttf',
    boldFile: 'NotoSans-Bold.ttf',
    isRTL: false,
  },
  hi: {
    family: 'NotoSansDevanagari',
    regFile: 'NotoSansDevanagari-Regular.ttf',
    boldFile: 'NotoSansDevanagari-Bold.ttf',
    isRTL: false,
  },
  bn: {
    family: 'NotoSansBengali',
    regFile: 'NotoSansBengali-Regular.ttf',
    boldFile: 'NotoSansBengali-Bold.ttf',
    isRTL: false,
  },
  mr: {
    family: 'NotoSansDevanagari',
    regFile: 'NotoSansDevanagari-Regular.ttf',
    boldFile: 'NotoSansDevanagari-Bold.ttf',
    isRTL: false,
  },
  te: {
    family: 'NotoSansTelugu',
    regFile: 'NotoSansTelugu-Regular.ttf',
    boldFile: 'NotoSansTelugu-Bold.ttf',
    isRTL: false,
  },
  gu: {
    family: 'NotoSansGujarati',
    regFile: 'NotoSansGujarati-Regular.ttf',
    boldFile: 'NotoSansGujarati-Bold.ttf',
    isRTL: false,
  },
  pa: {
    family: 'NotoSansGurmukhi',
    regFile: 'NotoSansGurmukhi-Regular.ttf',
    boldFile: 'NotoSansGurmukhi-Bold.ttf',
    isRTL: false,
  },
  ur: {
    family: 'NotoSansArabic',
    regFile: 'NotoSansArabic-Regular.ttf',
    boldFile: 'NotoSansArabic-Bold.ttf',
    isRTL: true,
  },
};

const fontBase64Cache = {};

/**
 * Loads font file as base64 string across Browser and Node environments.
 */
async function loadFontBase64(fontFileName) {
  if (fontBase64Cache[fontFileName]) {
    return fontBase64Cache[fontFileName];
  }

  // 1. Browser environment: Fetch from /fonts/
  if (typeof window !== 'undefined' && typeof window.fetch === 'function') {
    try {
      const res = await fetch(`/fonts/${fontFileName}`);
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const buffer = await res.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = '';
      const len = bytes.byteLength;
      for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const b64 = btoa(binary);
      fontBase64Cache[fontFileName] = b64;
      return b64;
    } catch (err) {
      console.warn(`[PDF Font Loader] Browser fetch failed for ${fontFileName}:`, err);
    }
  }

  // 2. Node.js environment (for automated validation & test scripts)
  try {
    const fs = await import('fs');
    const path = await import('path');
    const candidates = [
      path.resolve('public/fonts', fontFileName),
      path.resolve('frontend/public/fonts', fontFileName),
      path.resolve('../frontend/public/fonts', fontFileName),
    ];
    for (const p of candidates) {
      if (fs.existsSync(p)) {
        const b64 = fs.readFileSync(p).toString('base64');
        fontBase64Cache[fontFileName] = b64;
        return b64;
      }
    }
  } catch {
    // Ignore in bundled browser builds
  }

  return null;
}

/**
 * Initializes and registers Unicode TrueType fonts into jsPDF Virtual File System.
 */
async function setupPdfFonts(doc, langCode = 'en') {
  const langConfig = LANGUAGE_FONT_MAP[langCode] || LANGUAGE_FONT_MAP.en;

  // Always load base NotoSans (for Latin numbers, headers, badges)
  const baseRegB64 = await loadFontBase64('NotoSans-Regular.ttf');
  const baseBoldB64 = await loadFontBase64('NotoSans-Bold.ttf');

  if (baseRegB64) {
    doc.addFileToVFS('NotoSans-Regular.ttf', baseRegB64);
    doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal');
  }
  if (baseBoldB64) {
    doc.addFileToVFS('NotoSans-Bold.ttf', baseBoldB64);
    doc.addFont('NotoSans-Bold.ttf', 'NotoSans', 'bold');
  }

  // If the target language is not English, load the language-specific Unicode font
  if (langCode !== 'en' && langConfig.regFile) {
    const [langRegB64, langBoldB64] = await Promise.all([
      loadFontBase64(langConfig.regFile),
      loadFontBase64(langConfig.boldFile),
    ]);

    if (langRegB64) {
      doc.addFileToVFS(langConfig.regFile, langRegB64);
      doc.addFont(langConfig.regFile, langConfig.family, 'normal');
    }
    if (langBoldB64) {
      doc.addFileToVFS(langConfig.boldFile, langBoldB64);
      doc.addFont(langConfig.boldFile, langConfig.family, 'bold');
    }
  }

  return langConfig;
}

// ============================================================================
// 2. DESIGN TOKENS & COLOR PALETTE (PREMIUM EXECUTIVE SAAS AESTHETIC)
// ============================================================================

const PALETTE = {
  // Brand / Executive Colors
  navy: [15, 23, 42], // Slate-900 / Deep Executive Navy
  indigo: [67, 56, 202], // Indigo-700 / Brand Primary
  indigoLight: [238, 242, 255], // Indigo-50
  indigoBorder: [199, 210, 254], // Indigo-200
  sky: [2, 132, 199], // Sky-600 / Perspective badge
  skyLight: [240, 249, 255], // Sky-50

  // Risk Tiers
  riskHigh: [220, 38, 38], // Red-600
  riskHighDark: [185, 28, 28], // Red-700
  riskHighBg: [254, 242, 242], // Red-50
  riskHighBorder: [254, 202, 202], // Red-200

  riskModerate: [217, 119, 6], // Amber-600
  riskModerateDark: [180, 83, 9], // Amber-700
  riskModerateBg: [255, 251, 235], // Amber-50
  riskModerateBorder: [253, 230, 138], // Amber-200

  riskLow: [5, 150, 105], // Emerald-600
  riskLowDark: [4, 120, 87], // Emerald-700
  riskLowBg: [236, 253, 245], // Emerald-50
  riskLowBorder: [167, 243, 208], // Emerald-200

  // Surfaces & Borders
  white: [255, 255, 255],
  cardBg: [248, 250, 252], // Slate-50
  cardBorder: [226, 232, 240], // Slate-200
  quoteBg: [241, 245, 249], // Slate-100
  quoteBorder: [203, 213, 225], // Slate-300

  // Text Hierarchy
  textPrimary: [15, 23, 42], // Slate-900
  textSecondary: [71, 85, 105], // Slate-600
  textMuted: [148, 163, 184], // Slate-400
};

function getRiskTokens(level = '') {
  const l = String(level).toLowerCase();
  if (l.includes('high') || l.includes('critical')) {
    return {
      text: PALETTE.riskHighDark,
      fill: PALETTE.riskHigh,
      bg: PALETTE.riskHighBg,
      border: PALETTE.riskHighBorder,
      label: 'HIGH RISK',
    };
  }
  if (l.includes('mod') || l.includes('medium')) {
    return {
      text: PALETTE.riskModerateDark,
      fill: PALETTE.riskModerate,
      bg: PALETTE.riskModerateBg,
      border: PALETTE.riskModerateBorder,
      label: 'MODERATE RISK',
    };
  }
  return {
    text: PALETTE.riskLowDark,
    fill: PALETTE.riskLow,
    bg: PALETTE.riskLowBg,
    border: PALETTE.riskLowBorder,
    label: 'LOW RISK',
  };
}

// ============================================================================
// 3. TEXT SANITIZATION & SHAPING HELPERS
// ============================================================================

/**
 * Strips corrupted control codes and formatting artifacts.
 * Prevents mojibake (like "& þ" caused by emoji decoding in 8-bit PDF encoders).
 */
function sanitizeText(text) {
  if (!text) return '';
  return String(text)
    .replace(/[\u0000-\u0008\u000B-\u000C\u000E-\u001F\uD800-\uDFFF]/g, '')
    // Replace problematic emojis with clean ASCII indicators
    .replace(/⚠️/g, '▲')
    .replace(/💡/g, '•')
    .replace(/•\s*/g, '')
    .trim();
}

/**
 * Prepares text for rendering in jsPDF, with bidirectional Arabic/Urdu shaping if required.
 */
function shapeText(text, isUrdu, doc) {
  if (!text) return '';
  const clean = sanitizeText(text);
  if (isUrdu && typeof doc.processArabic === 'function') {
    return doc.processArabic(clean);
  }
  return clean;
}

// ============================================================================
// 4. MAIN REPORT GENERATION FUNCTION
// ============================================================================

/**
 * Generates and downloads a publication-grade, multi-page vector color PDF report
 * representing the current LegalLens document analysis view.
 */
export async function generateAnalysisPdf(analysis) {
  if (!analysis) {
    throw new Error('No analysis data available to generate PDF.');
  }

  const langCode = analysis.language?.code || 'en';
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const langConfig = await setupPdfFonts(doc, langCode);
  const activeFontFamily = langConfig.family;
  const isUrdu = langConfig.isRTL;

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;

  let y = margin;

  // Helper font switchers
  const useContentFont = (isBold = false) => {
    doc.setFont(activeFontFamily, isBold ? 'bold' : 'normal');
  };

  const useLatinFont = (isBold = false) => {
    doc.setFont('NotoSans', isBold ? 'bold' : 'normal');
  };

  // Helper for smart page-breaking with running footer awareness
  const checkPageBreak = (neededHeight = 40) => {
    if (y + neededHeight > pageHeight - margin - 35) {
      doc.addPage();
      y = margin + 24;
      return true;
    }
    return false;
  };

  // --------------------------------------------------------------------------
  // PAGE 1: HEADER & IDENTITY BANNER
  // --------------------------------------------------------------------------

  // Top Indigo Accent Line
  doc.setFillColor(...PALETTE.indigo);
  doc.rect(0, 0, pageWidth, 5, 'F');

  // Brand Logo & Title Row
  useLatinFont(true);
  doc.setFontSize(18);
  doc.setTextColor(...PALETTE.navy);
  doc.text('LegalLens AI', margin, y + 8);

  useLatinFont(true);
  doc.setFontSize(8.5);
  doc.setTextColor(...PALETTE.indigo);
  doc.text('LEGAL RISK INTELLIGENCE REPORT', margin + 125, y + 6.5);

  // Status Badge Pill
  const isDemo = Boolean(analysis.isDemoMode);
  const statusText = isDemo ? 'SAMPLE REPORT' : '● VERIFIED AI ANALYSIS';
  const statusBg = isDemo ? PALETTE.riskModerateBg : PALETTE.riskLowBg;
  const statusColor = isDemo ? PALETTE.riskModerateDark : PALETTE.riskLowDark;
  const statusBorder = isDemo ? PALETTE.riskModerateBorder : PALETTE.riskLowBorder;

  const badgeWidth = 115;
  doc.setFillColor(...statusBg);
  doc.setDrawColor(...statusBorder);
  doc.setLineWidth(0.7);
  doc.roundedRect(pageWidth - margin - badgeWidth, y - 5, badgeWidth, 17, 3, 3, 'FD');

  useLatinFont(true);
  doc.setFontSize(7.5);
  doc.setTextColor(...statusColor);
  doc.text(statusText, pageWidth - margin - badgeWidth + 8, y + 6.5);

  y += 24;

  // Thin dividing header line
  doc.setDrawColor(...PALETTE.cardBorder);
  doc.setLineWidth(0.6);
  doc.line(margin, y, pageWidth - margin, y);
  y += 10;

  // --------------------------------------------------------------------------
  // DOCUMENT METADATA CARD
  // --------------------------------------------------------------------------
  const docMetaHeight = 44;
  doc.setFillColor(...PALETTE.cardBg);
  doc.setDrawColor(...PALETTE.cardBorder);
  doc.setLineWidth(0.8);
  doc.roundedRect(margin, y, contentWidth, docMetaHeight, 4, 4, 'FD');

  // Document Name
  useContentFont(true);
  doc.setFontSize(11);
  doc.setTextColor(...PALETTE.navy);
  const docName = analysis.document?.name || 'Document.pdf';
  const shapedDocName = shapeText(docName, isUrdu, doc);
  doc.text(doc.splitTextToSize(shapedDocName, contentWidth - 20)[0], margin + 10, y + 15);

  // Metadata Sub-line Chips
  useLatinFont(false);
  doc.setFontSize(8);
  doc.setTextColor(...PALETTE.textSecondary);

  const docSize = analysis.document?.sizeFormatted || '1.8 MB';
  const personaTitle = analysis.persona?.title || 'General';
  const langLabel = analysis.language?.label || 'English';
  const dateStr = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const metaText = `Size: ${docSize}   •   Perspective: ${personaTitle}   •   Language: ${langLabel}   •   Date: ${dateStr}`;
  doc.text(metaText, margin + 10, y + 31);

  y += docMetaHeight + 10;

  // --------------------------------------------------------------------------
  // OVERALL RISK SCORE CARD
  // --------------------------------------------------------------------------
  const overallRisk = analysis.overallRisk || {
    score: 50,
    level: 'Moderate Risk',
    summary: 'Document analysis summary.',
  };
  const riskTokens = getRiskTokens(overallRisk.level);
  const riskCardHeight = 52;

  doc.setFillColor(...riskTokens.bg);
  doc.setDrawColor(...riskTokens.border);
  doc.setLineWidth(1);
  doc.roundedRect(margin, y, contentWidth, riskCardHeight, 4, 4, 'FD');

  // Left: Score Number Box
  useLatinFont(true);
  doc.setFontSize(22);
  doc.setTextColor(...riskTokens.fill);
  const scoreStr = `${overallRisk.score || 0}`;
  doc.text(scoreStr, margin + 12, y + 25);

  const scoreNumWidth = doc.getTextWidth(scoreStr);
  doc.setFontSize(8.5);
  doc.setTextColor(...PALETTE.textMuted);
  doc.text('/ 100', margin + 12 + scoreNumWidth + 3, y + 21);

  // Risk Level Pill
  doc.setFillColor(...riskTokens.fill);
  doc.roundedRect(margin + 12, y + 32, 74, 13, 2, 2, 'F');
  useLatinFont(true);
  doc.setFontSize(7);
  doc.setTextColor(...PALETTE.white);
  doc.text(riskTokens.label, margin + 16, y + 41);

  // Vertical Separator
  doc.setDrawColor(...riskTokens.border);
  doc.setLineWidth(0.8);
  doc.line(margin + 96, y + 8, margin + 96, y + riskCardHeight - 8);

  // Right: Overall Risk Summary
  useLatinFont(true);
  doc.setFontSize(7.5);
  doc.setTextColor(...riskTokens.text);
  doc.text('OVERALL RISK ASSESSMENT & IMPACT', margin + 106, y + 15);

  useContentFont(false);
  doc.setFontSize(8.5);
  doc.setTextColor(...PALETTE.navy);
  const rawRiskSummary = overallRisk.summary || 'Summary not available.';
  const shapedRiskSummary = shapeText(rawRiskSummary, isUrdu, doc);
  const riskSummaryLines = doc.splitTextToSize(shapedRiskSummary, contentWidth - 120);

  if (isUrdu) {
    riskSummaryLines.slice(0, 2).forEach((line, idx) => {
      doc.text(doc.processArabic(line), margin + 106, y + 27 + idx * 11);
    });
  } else {
    doc.text(riskSummaryLines.slice(0, 2), margin + 106, y + 27);
  }

  y += riskCardHeight + 12;

  // --------------------------------------------------------------------------
  // EXECUTIVE SUMMARY & CORE SCOPE
  // --------------------------------------------------------------------------
  checkPageBreak(100);

  useLatinFont(true);
  doc.setFontSize(9.5);
  doc.setTextColor(...PALETTE.indigo);
  doc.text('01 • EXECUTIVE SUMMARY & CONTRACTUAL SCOPE', margin, y);
  y += 12;

  const exec = analysis.executiveSummary || {};

  // Overview Paragraph
  if (exec.overview) {
    useContentFont(false);
    doc.setFontSize(8.5);
    doc.setTextColor(...PALETTE.navy);
    const rawOverview = sanitizeText(exec.overview);

    if (isUrdu) {
      const overviewLines = doc.splitTextToSize(rawOverview, contentWidth);
      overviewLines.forEach((line) => {
        doc.text(doc.processArabic(line), margin, y);
        y += 11;
      });
      y += 2;
    } else {
      const overviewLines = doc.splitTextToSize(rawOverview, contentWidth);
      doc.text(overviewLines, margin, y);
      y += overviewLines.length * 11 + 4;
    }
  }

  // Core Scope & Commitments Highlight Box
  if (exec.whatYouAreAgreeingTo) {
    checkPageBreak(40);
    const rawScope = sanitizeText(exec.whatYouAreAgreeingTo);
    useContentFont(false);
    doc.setFontSize(8);

    const scopePrefix = isUrdu ? '' : 'Core Scope & Commitments: ';
    const fullScope = `${scopePrefix}${rawScope}`;
    const scopeLines = doc.splitTextToSize(fullScope, contentWidth - 20);
    const scopeBoxHeight = Math.max(28, scopeLines.length * 10.5 + 12);

    doc.setFillColor(...PALETTE.indigoLight);
    doc.setDrawColor(...PALETTE.indigoBorder);
    doc.setLineWidth(0.8);
    doc.roundedRect(margin, y, contentWidth, scopeBoxHeight, 3, 3, 'FD');

    doc.setTextColor(...PALETTE.navy);
    if (isUrdu) {
      scopeLines.forEach((line, idx) => {
        doc.text(doc.processArabic(line), margin + 10, y + 12 + idx * 10.5);
      });
    } else {
      useContentFont(true);
      doc.text('Core Scope & Commitments:', margin + 10, y + 12);
      useContentFont(false);
      doc.text(doc.splitTextToSize(rawScope, contentWidth - 20), margin + 10, y + 22);
    }

    y += scopeBoxHeight + 10;
  }

  // --------------------------------------------------------------------------
  // BALANCED TWO-COLUMN: RESPONSIBILITIES & LEGAL CONCERNS
  // --------------------------------------------------------------------------
  const respList = Array.isArray(exec.keyResponsibilities)
    ? exec.keyResponsibilities.map(sanitizeText).filter(Boolean)
    : [];
  const concernList = Array.isArray(exec.majorConcerns)
    ? exec.majorConcerns.map(sanitizeText).filter(Boolean)
    : [];

  if (respList.length > 0 || concernList.length > 0) {
    checkPageBreak(90);

    const colGap = 12;
    const colWidth = (contentWidth - colGap) / 2;

    // Measure wrapped height for each column
    useContentFont(false);
    doc.setFontSize(7.5);

    let leftTextHeight = 0;
    const leftWrappedItems = respList.map((item) => {
      const lines = doc.splitTextToSize(item, colWidth - 24);
      leftTextHeight += lines.length * 9.5 + 5;
      return lines;
    });

    let rightTextHeight = 0;
    const rightWrappedItems = concernList.map((item) => {
      const lines = doc.splitTextToSize(item, colWidth - 24);
      rightTextHeight += lines.length * 9.5 + 5;
      return lines;
    });

    const headerBarHeight = 18;
    const dualCardHeight = Math.max(leftTextHeight, rightTextHeight) + headerBarHeight + 14;

    // --- LEFT CARD: Key Responsibilities ---
    doc.setFillColor(...PALETTE.cardBg);
    doc.setDrawColor(...PALETTE.cardBorder);
    doc.setLineWidth(0.8);
    doc.roundedRect(margin, y, colWidth, dualCardHeight, 3, 3, 'FD');

    // Header strip
    doc.setFillColor(...PALETTE.indigo);
    doc.roundedRect(margin, y, colWidth, headerBarHeight, 3, 3, 'F');
    doc.rect(margin, y + headerBarHeight - 3, colWidth, 3, 'F'); // square bottom corners of header
    useLatinFont(true);
    doc.setFontSize(7.5);
    doc.setTextColor(...PALETTE.white);
    doc.text('KEY RESPONSIBILITIES', margin + 8, y + 12);

    // Render Responsibility Items
    let curLeftY = y + headerBarHeight + 10;
    leftWrappedItems.forEach((lines) => {
      // Bullet Dot
      doc.setFillColor(...PALETTE.indigo);
      doc.circle(margin + 10, curLeftY - 2.5, 1.8, 'F');

      useContentFont(false);
      doc.setFontSize(7.5);
      doc.setTextColor(...PALETTE.navy);

      if (isUrdu) {
        lines.forEach((line) => {
          doc.text(doc.processArabic(line), margin + 17, curLeftY);
          curLeftY += 9.5;
        });
      } else {
        doc.text(lines, margin + 17, curLeftY);
        curLeftY += lines.length * 9.5;
      }
      curLeftY += 4;
    });

    // --- RIGHT CARD: Major Legal Concerns ---
    const rightColX = margin + colWidth + colGap;
    doc.setFillColor(...PALETTE.riskHighBg);
    doc.setDrawColor(...PALETTE.riskHighBorder);
    doc.setLineWidth(0.8);
    doc.roundedRect(rightColX, y, colWidth, dualCardHeight, 3, 3, 'FD');

    // Header strip
    doc.setFillColor(...PALETTE.riskHighDark);
    doc.roundedRect(rightColX, y, colWidth, headerBarHeight, 3, 3, 'F');
    doc.rect(rightColX, y + headerBarHeight - 3, colWidth, 3, 'F');
    useLatinFont(true);
    doc.setFontSize(7.5);
    doc.setTextColor(...PALETTE.white);
    doc.text('MAJOR LEGAL CONCERNS', rightColX + 8, y + 12);

    // Render Concern Items
    let curRightY = y + headerBarHeight + 10;
    rightWrappedItems.forEach((lines) => {
      // Risk Bullet Indicator (Clean triangle/bullet)
      doc.setFillColor(...PALETTE.riskHighDark);
      doc.circle(rightColX + 10, curRightY - 2.5, 1.8, 'F');

      useContentFont(false);
      doc.setFontSize(7.5);
      doc.setTextColor(...PALETTE.riskHighDark);

      if (isUrdu) {
        lines.forEach((line) => {
          doc.text(doc.processArabic(line), rightColX + 17, curRightY);
          curRightY += 9.5;
        });
      } else {
        doc.text(lines, rightColX + 17, curRightY);
        curRightY += lines.length * 9.5;
      }
      curRightY += 4;
    });

    y += dualCardHeight + 14;
  }

  // --------------------------------------------------------------------------
  // FLAGGED LEGAL CLAUSES (EXECUTIVE CLAUSE CARDS)
  // --------------------------------------------------------------------------
  const clauses = Array.isArray(analysis.flaggedClauses) ? analysis.flaggedClauses : [];

  if (clauses.length > 0) {
    checkPageBreak(80);

    useLatinFont(true);
    doc.setFontSize(9.5);
    doc.setTextColor(...PALETTE.indigo);
    doc.text(`02 • FLAGGED LEGAL CLAUSES (${clauses.length} DETECTED)`, margin, y);
    y += 12;

    clauses.forEach((clause, idx) => {
      const clauseTokens = getRiskTokens(clause.riskLevel);
      const titleText = sanitizeText(clause.title || 'Flagged Clause');
      const clauseNum = clause.clauseNumber || `${idx + 1}`;
      const sourceRef = sanitizeText(clause.sourceRef || '');

      // Estimate card height dynamically
      let cardInnerHeight = 22; // header bar

      // Excerpt height
      let origLines = [];
      if (clause.originalText) {
        useContentFont(false);
        doc.setFontSize(7.5);
        origLines = doc.splitTextToSize(`"${sanitizeText(clause.originalText)}"`, contentWidth - 20);
        cardInnerHeight += origLines.length * 9.5 + 20;
      }

      // Plain language height
      let plainLines = [];
      if (clause.plainLanguage) {
        useContentFont(false);
        doc.setFontSize(7.5);
        plainLines = doc.splitTextToSize(sanitizeText(clause.plainLanguage), contentWidth - 110);
        cardInnerHeight += plainLines.length * 9.5 + 8;
      }

      // Why it matters height
      let whyLines = [];
      if (clause.whyItMatters) {
        useContentFont(false);
        doc.setFontSize(7.5);
        whyLines = doc.splitTextToSize(sanitizeText(clause.whyItMatters), contentWidth - 110);
        cardInnerHeight += whyLines.length * 9.5 + 8;
      }

      // Recommended action height
      let recLines = [];
      if (clause.recommendedAction) {
        useContentFont(false);
        doc.setFontSize(7.5);
        recLines = doc.splitTextToSize(sanitizeText(clause.recommendedAction), contentWidth - 110);
        cardInnerHeight += recLines.length * 9.5 + 8;
      }

      const totalCardHeight = cardInnerHeight + 10;
      checkPageBreak(totalCardHeight);

      // Card Container Outer Box
      doc.setFillColor(...PALETTE.white);
      doc.setDrawColor(...clauseTokens.border);
      doc.setLineWidth(0.8);
      doc.roundedRect(margin, y, contentWidth, totalCardHeight, 3, 3, 'FD');

      // Card Header Strip
      doc.setFillColor(...clauseTokens.bg);
      doc.roundedRect(margin, y, contentWidth, 20, 3, 3, 'F');
      doc.rect(margin, y + 17, contentWidth, 3, 'F');

      // Risk Pill Badge
      doc.setFillColor(...clauseTokens.fill);
      doc.roundedRect(margin + 6, y + 4, 46, 12, 2, 2, 'F');
      useLatinFont(true);
      doc.setFontSize(6.5);
      doc.setTextColor(...PALETTE.white);
      doc.text(clauseTokens.label.split(' ')[0], margin + 10, y + 12.5);

      // Clause Title
      useContentFont(true);
      doc.setFontSize(8);
      doc.setTextColor(...PALETTE.navy);
      const headerTitle = `Clause ${clauseNum}: ${titleText}`;
      if (isUrdu) {
        doc.text(doc.processArabic(headerTitle), margin + 58, y + 13);
      } else {
        doc.text(doc.splitTextToSize(headerTitle, contentWidth - 170)[0], margin + 58, y + 13);
      }

      // Source Reference on Right
      if (sourceRef) {
        useLatinFont(false);
        doc.setFontSize(7);
        doc.setTextColor(...PALETTE.textSecondary);
        doc.text(sourceRef, pageWidth - margin - 8, y + 13, { align: 'right' });
      }

      let innerY = y + 28;

      // 1. Original Verbatim Excerpt Box (Unchanged Document Language)
      if (clause.originalText && origLines.length > 0) {
        const excerptBoxH = origLines.length * 9.5 + 14;
        doc.setFillColor(...PALETTE.quoteBg);
        doc.setDrawColor(...PALETTE.quoteBorder);
        doc.setLineWidth(0.5);
        doc.roundedRect(margin + 8, innerY, contentWidth - 16, excerptBoxH, 2, 2, 'FD');

        useLatinFont(true);
        doc.setFontSize(6.5);
        doc.setTextColor(...PALETTE.textMuted);
        doc.text('ORIGINAL DOCUMENT EXCERPT (VERBATIM):', margin + 14, innerY + 9);

        useLatinFont(false);
        doc.setFontSize(7.5);
        doc.setTextColor(...PALETTE.textSecondary);
        doc.text(origLines, margin + 14, innerY + 20);

        innerY += excerptBoxH + 6;
      }

      // 2. Plain-Language Meaning
      if (clause.plainLanguage && plainLines.length > 0) {
        useContentFont(true);
        doc.setFontSize(7.5);
        doc.setTextColor(...PALETTE.navy);
        doc.text('Plain-Language Meaning:', margin + 10, innerY);

        useContentFont(false);
        doc.setTextColor(...PALETTE.textPrimary);
        if (isUrdu) {
          plainLines.forEach((line) => {
            doc.text(doc.processArabic(line), margin + 115, innerY);
            innerY += 9.5;
          });
        } else {
          doc.text(plainLines, margin + 115, innerY);
          innerY += plainLines.length * 9.5;
        }
        innerY += 3;
      }

      // 3. Why It Matters
      if (clause.whyItMatters && whyLines.length > 0) {
        useContentFont(true);
        doc.setFontSize(7.5);
        doc.setTextColor(...PALETTE.riskModerateDark);
        doc.text('Why It Matters:', margin + 10, innerY);

        useContentFont(false);
        doc.setTextColor(...PALETTE.textPrimary);
        if (isUrdu) {
          whyLines.forEach((line) => {
            doc.text(doc.processArabic(line), margin + 115, innerY);
            innerY += 9.5;
          });
        } else {
          doc.text(whyLines, margin + 115, innerY);
          innerY += whyLines.length * 9.5;
        }
        innerY += 3;
      }

      // 4. Recommended Action
      if (clause.recommendedAction && recLines.length > 0) {
        useContentFont(true);
        doc.setFontSize(7.5);
        doc.setTextColor(...PALETTE.indigo);
        doc.text('Recommended Action:', margin + 10, innerY);

        useContentFont(false);
        doc.setTextColor(...PALETTE.textPrimary);
        if (isUrdu) {
          recLines.forEach((line) => {
            doc.text(doc.processArabic(line), margin + 115, innerY);
            innerY += 9.5;
          });
        } else {
          doc.text(recLines, margin + 115, innerY);
          innerY += recLines.length * 9.5;
        }
        innerY += 3;
      }

      y += totalCardHeight + 10;
    });
  }

  // --------------------------------------------------------------------------
  // KEY CONTRACTUAL OBLIGATIONS TABLE
  // --------------------------------------------------------------------------
  const obligations = Array.isArray(analysis.obligations) ? analysis.obligations : [];
  if (obligations.length > 0) {
    checkPageBreak(85);

    useLatinFont(true);
    doc.setFontSize(9.5);
    doc.setTextColor(...PALETTE.indigo);
    doc.text('03 • KEY CONTRACTUAL OBLIGATIONS', margin, y);
    y += 10;

    const obTable = obligations.map((o) => [
      sanitizeText(o.priority || 'Standard'),
      sanitizeText(o.category || 'General'),
      shapeText(o.title || '', isUrdu, doc),
      shapeText(o.description || '', isUrdu, doc),
    ]);

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Priority', 'Category', 'Obligation', 'Description']],
      body: obTable,
      theme: 'grid',
      headStyles: {
        fillColor: PALETTE.navy,
        textColor: PALETTE.white,
        font: 'NotoSans',
        fontStyle: 'bold',
        fontSize: 7.5,
        cellPadding: 4,
      },
      styles: {
        font: activeFontFamily,
        fontStyle: 'normal',
        fontSize: 7.5,
        textColor: PALETTE.navy,
        cellPadding: 4.5,
        overflow: 'linebreak',
        lineColor: PALETTE.cardBorder,
        lineWidth: 0.5,
      },
      alternateRowStyles: {
        fillColor: PALETTE.cardBg,
      },
      columnStyles: {
        0: { cellWidth: 52, font: 'NotoSans', fontStyle: 'bold' },
        1: { cellWidth: 70, font: 'NotoSans' },
        2: { cellWidth: 105, fontStyle: 'bold' },
        3: { cellWidth: contentWidth - 227 },
      },
    });

    y = doc.lastAutoTable.finalY + 14;
  }

  // --------------------------------------------------------------------------
  // RECOMMENDED COUNTER-ACTIONS & NEGOTIATION GUIDE
  // --------------------------------------------------------------------------
  const actions = Array.isArray(analysis.recommendedActions) ? analysis.recommendedActions : [];
  if (actions.length > 0) {
    checkPageBreak(75);

    useLatinFont(true);
    doc.setFontSize(9.5);
    doc.setTextColor(...PALETTE.indigo);
    doc.text('04 • RECOMMENDED COUNTER-ACTIONS & NEGOTIATION GUIDE', margin, y);
    y += 12;

    actions.forEach((act, i) => {
      const actTitle = sanitizeText(act.title || '');
      const actDetail = sanitizeText(act.detail || '');
      const actPriority = sanitizeText(act.priority || 'Recommended');

      useContentFont(false);
      doc.setFontSize(7.5);
      const detailLines = doc.splitTextToSize(actDetail, contentWidth - 55);
      const actCardHeight = Math.max(34, detailLines.length * 9.5 + 24);

      checkPageBreak(actCardHeight);

      // Card Container Box
      doc.setFillColor(...PALETTE.cardBg);
      doc.setDrawColor(...PALETTE.cardBorder);
      doc.setLineWidth(0.7);
      doc.roundedRect(margin, y, contentWidth, actCardHeight, 3, 3, 'FD');

      // Left Number Box
      doc.setFillColor(...PALETTE.indigoLight);
      doc.setDrawColor(...PALETTE.indigoBorder);
      doc.setLineWidth(0.6);
      doc.roundedRect(margin + 6, y + 6, 26, 22, 2, 2, 'FD');

      useLatinFont(true);
      doc.setFontSize(9);
      doc.setTextColor(...PALETTE.indigo);
      const numStr = String(i + 1).padStart(2, '0');
      doc.text(numStr, margin + 12, y + 20);

      // Priority Pill
      const isUrgent = actPriority.toLowerCase().includes('urgent');
      const priBg = isUrgent ? PALETTE.riskHighBg : PALETTE.indigoLight;
      const priColor = isUrgent ? PALETTE.riskHighDark : PALETTE.indigo;
      const priBorder = isUrgent ? PALETTE.riskHighBorder : PALETTE.indigoBorder;

      const priBadgeW = 54;
      doc.setFillColor(...priBg);
      doc.setDrawColor(...priBorder);
      doc.setLineWidth(0.5);
      doc.roundedRect(margin + 38, y + 6, priBadgeW, 11, 2, 2, 'FD');

      useLatinFont(true);
      doc.setFontSize(6);
      doc.setTextColor(...priColor);
      doc.text(actPriority.toUpperCase(), margin + 42, y + 14);

      // Action Title
      useContentFont(true);
      doc.setFontSize(8);
      doc.setTextColor(...PALETTE.navy);
      const shapedTitle = shapeText(actTitle, isUrdu, doc);
      doc.text(doc.splitTextToSize(shapedTitle, contentWidth - 110)[0], margin + 98, y + 14.5);

      // Action Detail Explanation
      useContentFont(false);
      doc.setFontSize(7.5);
      doc.setTextColor(...PALETTE.textSecondary);
      if (isUrdu) {
        detailLines.forEach((line, lineIdx) => {
          doc.text(doc.processArabic(line), margin + 38, y + 26 + lineIdx * 9.5);
        });
      } else {
        doc.text(detailLines, margin + 38, y + 26);
      }

      y += actCardHeight + 8;
    });
  }

  // --------------------------------------------------------------------------
  // RUNNING HEADER (PAGES 2+) & RUNNING FOOTER (ALL PAGES)
  // --------------------------------------------------------------------------
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Running Header (Pages 2+)
    if (i > 1) {
      useLatinFont(true);
      doc.setFontSize(7);
      doc.setTextColor(...PALETTE.textSecondary);
      doc.text(`LegalLens AI • Legal Risk Intelligence Report`, margin, margin - 14);

      useLatinFont(false);
      doc.setFontSize(7);
      doc.setTextColor(...PALETTE.textMuted);
      doc.text(
        `${doc.splitTextToSize(docName, 180)[0]} • ${langLabel}`,
        pageWidth - margin,
        margin - 14,
        { align: 'right' }
      );

      doc.setDrawColor(...PALETTE.cardBorder);
      doc.setLineWidth(0.5);
      doc.line(margin, margin - 8, pageWidth - margin, margin - 8);
    }

    // Running Footer (All Pages)
    doc.setDrawColor(...PALETTE.cardBorder);
    doc.setLineWidth(0.5);
    doc.line(margin, pageHeight - margin + 12, pageWidth - margin, pageHeight - margin + 12);

    useLatinFont(false);
    doc.setFontSize(7);
    doc.setTextColor(...PALETTE.textMuted);
    doc.text(
      'Confidential Legal Intelligence • For informational analysis purposes only (does not constitute formal legal counsel).',
      margin,
      pageHeight - margin + 24
    );

    useLatinFont(true);
    doc.setFontSize(7.5);
    doc.setTextColor(...PALETTE.textSecondary);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - margin + 24, {
      align: 'right',
    });
  }

  // Safe Filename & Trigger Download
  const cleanDocName = (analysis.document?.name || 'Document')
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `LegalLens_${cleanDocName}_${langCode}_Report.pdf`;

  if (typeof doc.save === 'function') {
    doc.save(filename);
  }
  return doc;
}

// ============================================================================
// 5. DOCUMENT COMPARISON REPORT GENERATOR
// ============================================================================

/**
 * Generates and downloads a publication-grade PDF report for Document Comparison results.
 */
export async function generateComparisonPdf(comparison) {
  if (!comparison) {
    throw new Error('No comparison data available to generate PDF.');
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  await setupPdfFonts(doc, 'en');

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;

  let y = margin;

  // Top Indigo Accent Line
  doc.setFillColor(...PALETTE.indigo);
  doc.rect(0, 0, pageWidth, 5, 'F');

  // Title
  doc.setFont('NotoSans', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...PALETTE.navy);
  doc.text('LegalLens AI', margin, y + 8);

  doc.setFontSize(8.5);
  doc.setTextColor(...PALETTE.indigo);
  doc.text('CONTRACT COMPARISON & DIFFERENTIAL REPORT', margin + 125, y + 6.5);

  y += 24;

  doc.setDrawColor(...PALETTE.cardBorder);
  doc.setLineWidth(0.6);
  doc.line(margin, y, pageWidth - margin, y);
  y += 10;

  // Documents Compared Box
  doc.setFillColor(...PALETTE.cardBg);
  doc.setDrawColor(...PALETTE.cardBorder);
  doc.setLineWidth(0.8);
  doc.roundedRect(margin, y, contentWidth, 42, 4, 4, 'FD');

  doc.setFont('NotoSans', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...PALETTE.navy);
  doc.text(`Document A (Original / Base): ${comparison.documentA?.name || 'Document A'}`, margin + 10, y + 15);
  doc.text(`Document B (Revised / Counterpart): ${comparison.documentB?.name || 'Document B'}`, margin + 10, y + 29);

  y += 52;

  // Summary
  const summary = comparison.summary || {};
  doc.setFont('NotoSans', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...PALETTE.indigo);
  doc.text('01 • COMPARISON SUMMARY & RISK SHIFT', margin, y);
  y += 12;

  if (summary.overview) {
    doc.setFont('NotoSans', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...PALETTE.navy);
    const overviewLines = doc.splitTextToSize(sanitizeText(summary.overview), contentWidth);
    doc.text(overviewLines, margin, y);
    y += overviewLines.length * 11 + 10;
  }

  // Material Changes Table
  const changes = Array.isArray(comparison.materialChanges) ? comparison.materialChanges : [];
  if (changes.length > 0) {
    const tableData = changes.map((c) => [
      sanitizeText(c.riskLevel || 'Moderate'),
      sanitizeText(c.changeType?.toUpperCase() || 'MODIFIED'),
      sanitizeText(c.clauseRef || c.category || 'Clause'),
      `${sanitizeText(c.whatChanged || '')}\n\nWhy It Matters: ${sanitizeText(c.whyItMatters || '')}`,
    ]);

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Risk', 'Type', 'Clause Reference', 'Description & Impact']],
      body: tableData,
      theme: 'grid',
      headStyles: {
        fillColor: PALETTE.navy,
        textColor: PALETTE.white,
        fontSize: 7.5,
        font: 'NotoSans',
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 7.5,
        font: 'NotoSans',
        textColor: PALETTE.navy,
        cellPadding: 4.5,
      },
      columnStyles: {
        0: { cellWidth: 50, fontStyle: 'bold' },
        1: { cellWidth: 60, fontStyle: 'bold' },
        2: { cellWidth: 100 },
        3: { cellWidth: contentWidth - 210 },
      },
    });
  }

  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...PALETTE.cardBorder);
    doc.setLineWidth(0.5);
    doc.line(margin, pageHeight - margin + 12, pageWidth - margin, pageHeight - margin + 12);

    doc.setFont('NotoSans', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...PALETTE.textMuted);
    doc.text(
      'Confidential Legal Intelligence • For informational analysis purposes only.',
      margin,
      pageHeight - margin + 24
    );

    doc.setFont('NotoSans', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...PALETTE.textSecondary);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - margin + 24, {
      align: 'right',
    });
  }

  const docNameA = (comparison.documentA?.name || 'DocA').replace(/[^a-zA-Z0-9_-]/g, '_');
  const docNameB = (comparison.documentB?.name || 'DocB').replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `LegalLens_Comparison_${docNameA}_vs_${docNameB}.pdf`;

  if (typeof doc.save === 'function') {
    doc.save(filename);
  }
  return doc;
}
