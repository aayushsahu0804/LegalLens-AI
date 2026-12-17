const { PDFParse } = require('pdf-parse');

/**
 * Extracts raw text and page count from a PDF buffer in-memory.
 * @param {Buffer} buffer - In-memory file buffer from multer.
 * @returns {Promise<{ text: string, pageCount: number, info: object }>}
 */
async function extractTextFromPDF(buffer) {
  if (!buffer || buffer.length === 0) {
    const error = new Error('Empty file buffer received. Please upload a valid PDF document.');
    error.status = 400;
    throw error;
  }

  let parser;
  try {
    parser = new PDFParse({ data: buffer });
    const textResult = await parser.getText();

    const extractedText = (textResult?.text || '').trim();

    if (!extractedText || extractedText.length < 20) {
      const error = new Error(
        'Unable to extract readable text from the uploaded PDF. The file may be empty, password-protected, or contain scanned images without OCR text.'
      );
      error.status = 400;
      throw error;
    }

    let info = {};
    try {
      const infoResult = await parser.getInfo();
      if (infoResult && infoResult.info) {
        info = infoResult.info;
      }
    } catch {
      // Non-fatal if metadata cannot be parsed
    }

    const pageCount =
      textResult?.total ||
      (Array.isArray(textResult?.pages) ? textResult.pages.length : 1) ||
      1;

    return {
      text: extractedText,
      pageCount,
      info,
    };
  } catch (err) {
    if (err.status) throw err;
    const error = new Error(`Failed to parse PDF document: ${err.message}`);
    error.status = 400;
    throw error;
  } finally {
    if (parser) {
      try {
        await parser.destroy();
      } catch {
        // Suppress cleanup error to prevent masking primary error/result
      }
    }
  }
}

module.exports = {
  extractTextFromPDF,
};

