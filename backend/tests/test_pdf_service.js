const assert = require('assert');
const { extractTextFromPDF } = require('../services/pdfService');

// Valid PDF buffer containing readable text (> 20 characters)
const validPdfBuffer = Buffer.from(
  '%PDF-1.4\n' +
  '1 0 obj <</Type /Catalog /Pages 2 0 R>> endobj\n' +
  '2 0 obj <</Type /Pages /Kids [3 0 R] /Count 1>> endobj\n' +
  '3 0 obj <</Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n' +
  '4 0 obj <</Length 75>> stream\n' +
  'BT /F1 12 Tf 100 700 Td (This is a valid legal contract for LegalLens AI analysis testing.) Tj ET\n' +
  'endstream\n' +
  'endobj\n' +
  '5 0 obj <</Type /Font /Subtype /Type1 /BaseFont /Helvetica>> endobj\n' +
  'xref\n' +
  '0 6\n' +
  '0000000000 65535 f \n' +
  '0000000009 00000 n \n' +
  '0000000058 00000 n \n' +
  '0000000115 00000 n \n' +
  '0000000244 00000 n \n' +
  '0000000370 00000 n \n' +
  'trailer <</Size 6 /Root 1 0 R>>\n' +
  'startxref\n' +
  '448\n' +
  '%%EOF'
);

// Valid PDF buffer with very short text (< 20 characters)
const shortTextPdfBuffer = Buffer.from(
  '%PDF-1.4\n' +
  '1 0 obj <</Type /Catalog /Pages 2 0 R>> endobj\n' +
  '2 0 obj <</Type /Pages /Kids [3 0 R] /Count 1>> endobj\n' +
  '3 0 obj <</Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n' +
  '4 0 obj <</Length 25>> stream\n' +
  'BT /F1 12 Tf 100 700 Td (Hi) Tj ET\n' +
  'endstream\n' +
  'endobj\n' +
  '5 0 obj <</Type /Font /Subtype /Type1 /BaseFont /Helvetica>> endobj\n' +
  'xref\n' +
  '0 6\n' +
  '0000000000 65535 f \n' +
  '0000000009 00000 n \n' +
  '0000000058 00000 n \n' +
  '0000000115 00000 n \n' +
  '0000000244 00000 n \n' +
  '0000000320 00000 n \n' +
  'trailer <</Size 6 /Root 1 0 R>>\n' +
  'startxref\n' +
  '398\n' +
  '%%EOF'
);

async function runTests() {
  console.log('[Test Suite] Running PDF Service validation tests...');

  // Test 1: Valid PDF parsing
  {
    const result = await extractTextFromPDF(validPdfBuffer);
    assert.strictEqual(typeof result.text, 'string', 'Expected extracted text to be string');
    assert.ok(result.text.includes('This is a valid legal contract'), 'Expected contract text to be extracted');
    assert.strictEqual(result.pageCount, 1, 'Expected pageCount to be 1');
    assert.strictEqual(typeof result.info, 'object', 'Expected info to be an object');
    console.log('✓ Test 1 Passed: Valid PDF parsing succeeded');
  }

  // Test 2: Empty buffer handling
  {
    let caught = null;
    try {
      await extractTextFromPDF(Buffer.alloc(0));
    } catch (err) {
      caught = err;
    }
    assert.ok(caught, 'Expected error for empty buffer');
    assert.strictEqual(caught.status, 400);
    assert.ok(caught.message.includes('Empty file buffer received'), 'Unexpected error message: ' + caught.message);
    console.log('✓ Test 2 Passed: Empty buffer rejected with status 400');
  }

  // Test 3: Short / unreadable text PDF
  {
    let caught = null;
    try {
      await extractTextFromPDF(shortTextPdfBuffer);
    } catch (err) {
      caught = err;
    }
    assert.ok(caught, 'Expected error for short text PDF');
    assert.strictEqual(caught.status, 400);
    assert.ok(caught.message.includes('Unable to extract readable text'), 'Unexpected error message: ' + caught.message);
    console.log('✓ Test 3 Passed: Short text PDF rejected with friendly status 400 error');
  }

  // Test 4: Corrupt / non-PDF data
  {
    let caught = null;
    try {
      await extractTextFromPDF(Buffer.from('Not a real PDF document at all'));
    } catch (err) {
      caught = err;
    }
    assert.ok(caught, 'Expected error for corrupt data');
    assert.strictEqual(caught.status, 400);
    assert.ok(caught.message.includes('Failed to parse PDF document'), 'Unexpected error message: ' + caught.message);
    console.log('✓ Test 4 Passed: Corrupt data handled with status 400 error');
  }

  console.log('\nAll PDF service unit tests passed successfully!\n');
}

runTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
