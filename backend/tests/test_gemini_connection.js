const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { GoogleGenAI } = require('@google/genai');

async function testGemini() {
  const apiKey = process.env.GEMINI_API_KEY;
  console.log('Testing with API key present:', Boolean(apiKey));
  const ai = new GoogleGenAI({ apiKey });

  const modelsToTry = [
    'gemini-3.6-flash',
    'gemini-3.5-flash-lite',
    'gemini-3.7-flash',
    'gemini-3.1-pro-preview',
    'gemini-2.5-flash',
  ];

  for (const model of modelsToTry) {
    try {
      console.log(`Trying model: ${model}...`);
      const res = await ai.models.generateContent({
        model,
        contents: 'Return a JSON object: {"status": "success", "model": "' + model + '"}',
        config: {
          responseMimeType: 'application/json'
        }
      });
      console.log(`✓ Model ${model} succeeded! Response:`, res.text);
    } catch (err) {
      console.log(`✗ Model ${model} failed:`, err.message);
    }
  }
}

testGemini();
