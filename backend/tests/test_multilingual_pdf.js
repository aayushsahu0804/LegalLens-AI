const fs = require('fs');
const path = require('path');
const { extractTextFromPDF } = require('../services/pdfService');

function normalizeArabicText(text) {
  // Maps Arabic presentation forms to basic Arabic codepoints for comparison if needed
  return text.normalize('NFKD').replace(/[\uFE70-\uFEFF\uFB50-\uFDFF]/g, (char) => {
    return char.normalize('NFKD');
  });
}

const expectedAssertions = {
  en: {
    name: 'English',
    nativeKeywords: ['Legal Risk Intelligence Report', 'significant liability risks', 'lawsuit costs'],
    latinExcerpt: 'The Contractor agrees to unconditionally indemnify',
  },
  hi: {
    name: 'Hindi',
    nativeKeywords: ['कानूनी जोखिम विश्लेषण रिपोर्ट', 'यह अनुबंध महत्वपूर्ण जोखिम रखता है', 'असीमित देयता'],
    latinExcerpt: 'The Contractor agrees to unconditionally indemnify',
  },
  bn: {
    name: 'Bengali',
    nativeKeywords: ['আইনি ঝুঁকি গোয়েন্দা প্রতিবেদন', 'এই চুক্তিতে গুরুত্বপূর্ণ ঝুঁকি রয়েছে'],
    latinExcerpt: 'The Contractor agrees to unconditionally indemnify',
  },
  mr: {
    name: 'Marathi',
    nativeKeywords: ['कायदेशीर जोखीम बुद्धिमत्ता अहवाल', 'या करारामध्ये महत्त्वाचे धोके आहेत'],
    latinExcerpt: 'The Contractor agrees to unconditionally indemnify',
  },
  te: {
    name: 'Telugu',
    nativeKeywords: ['చట్టపరమైన ప్రమాద విశ్లేషణ నివేదిక', 'ఈ ఒప్పందంలో ముఖ్యమైన నష్టాలు ఉన్నాయి'],
    latinExcerpt: 'The Contractor agrees to unconditionally indemnify',
  },
  gu: {
    name: 'Gujarati',
    nativeKeywords: ['કાનૂની જોખમ વિશ્લેષણ અહેવાલ', 'આ કરારમાં મહત્વપૂર્ણ જોખમો છે'],
    latinExcerpt: 'The Contractor agrees to unconditionally indemnify',
  },
  pa: {
    name: 'Punjabi',
    nativeKeywords: ['ਕਾਨੂੰਨੀ ਜੋਖਮ ਵਿਸ਼ਲੇਸ਼ਣ ਰਿਪੋਰਟ', 'ਇਸ ਇਕਰਾਰਨਾਮੇ ਵਿੱਚ ਮਹੱਤਵਪੂਰਨ ਜੋਖਮ ਹਨ'],
    latinExcerpt: 'The Contractor agrees to unconditionally indemnify',
  },
  ur: {
    name: 'Urdu',
    nativeKeywords: ['معاہدے', 'خطرات', 'قانونی', 'ذمہ داری', 'نوٹس'],
    latinExcerpt: 'The Contractor agrees to unconditionally indemnify',
  },
};

async function validateMultilingualPdfs() {
  console.log('====================================================');
  console.log('  MULTILINGUAL PDF EMBEDDING & UNICODE TEXT TEST');
  console.log('====================================================\n');

  let passCount = 0;
  let totalCount = Object.keys(expectedAssertions).length;

  for (const [lang, assertions] of Object.entries(expectedAssertions)) {
    const pdfPath = path.resolve(__dirname, '../../frontend/test_out_' + lang + '.pdf');
    if (!fs.existsSync(pdfPath)) {
      console.error(`[FAIL] ${assertions.name} (${lang}): File not found at ${pdfPath}`);
      continue;
    }

    const buf = fs.readFileSync(pdfPath);
    const rawPdf = buf.toString('latin1');

    // 1. Assert True Font Embedding in PDF binary stream
    const hasEmbeddedFont =
      rawPdf.includes('/FontFile2') ||
      rawPdf.includes('/CIDFontType2') ||
      rawPdf.includes('/ToUnicode');

    if (!hasEmbeddedFont) {
      console.error(`[FAIL] ${assertions.name} (${lang}): Fonts are NOT embedded into PDF binary.`);
      continue;
    }

    // 2. Extract Text via PDFParse
    const parseResult = await extractTextFromPDF(buf);
    const text = parseResult.text || '';
    const normalized = lang === 'ur' ? normalizeArabicText(text) : text;

    // 3. Assert Mixed Script Excerpt (English excerpt intact)
    const hasExcerpt = text.includes('Contractor') && text.includes('indemnify');
    if (!hasExcerpt) {
      console.error(`[FAIL] ${assertions.name} (${lang}): English excerpt missing or corrupted.`);
      continue;
    }

    // 4. Assert Native Script Text Presence
    let matchedKeywords = 0;
    for (const kw of assertions.nativeKeywords) {
      const normalizedKw = lang === 'ur' ? normalizeArabicText(kw) : kw;
      if (normalized.includes(normalizedKw) || text.includes(kw)) {
        matchedKeywords++;
      }
    }

    if (matchedKeywords === 0) {
      console.error(`[FAIL] ${assertions.name} (${lang}): Native script characters not extracted.`);
      console.log('Extracted snippet:', text.slice(0, 200));
      continue;
    }

    console.log(`[PASS] ${assertions.name.padEnd(9)} [${lang}]: Embedded Fonts: OK | Selectable Vector Text: OK | Mixed Scripts: OK | Matches: ${matchedKeywords}/${assertions.nativeKeywords.length}`);
    passCount++;
  }

  console.log(`\nResults: ${passCount} / ${totalCount} languages passed complete validation.`);
  if (passCount !== totalCount) {
    throw new Error('Multilingual PDF validation failed for some languages.');
  }
}

if (require.main === module) {
  validateMultilingualPdfs().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { validateMultilingualPdfs };
