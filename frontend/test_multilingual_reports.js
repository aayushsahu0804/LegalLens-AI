import { generateAnalysisPdf } from './src/utils/pdfGenerator.js';
import { getAnalysisData } from './src/constants/demoAnalysisData.js';
import fs from 'fs';
import path from 'path';

console.log('================================================================');
console.log('  TESTING REDESIGNED MULTILINGUAL PDF ENGINE (ALL 8 LANGUAGES)');
console.log('================================================================\n');

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'hi', name: 'Hindi' },
  { code: 'bn', name: 'Bengali' },
  { code: 'mr', name: 'Marathi' },
  { code: 'te', name: 'Telugu' },
  { code: 'gu', name: 'Gujarati' },
  { code: 'pa', name: 'Punjabi' },
  { code: 'ur', name: 'Urdu' },
];

async function runTests() {
  let passedCount = 0;

  for (const lang of LANGUAGES) {
    try {
      console.log(`Generating PDF for ${lang.name} (${lang.code})...`);
      const mockData = getAnalysisData({ language: lang.code });

      // Customize fields to simulate realistic translated content for each language
      if (lang.code === 'hi') {
        mockData.overallRisk.summary = 'कानूनी जोखिम विश्लेषण रिपोर्ट: यह अनुबंध महत्वपूर्ण जोखिम रखता है और असीमित देयता का कारण बन सकता है।';
        mockData.executiveSummary.overview = 'यह एक मास्टर सर्विसेज अनुबंध है जिसमें सॉफ्टवेयर परामर्श और विकास शामिल है।';
        mockData.executiveSummary.whatYouAreAgreeingTo = 'आप इंजीनियरिंग सेवाएं प्रदान करने और तीसरे पक्ष के दावों की पूरी देयता स्वीकार करने के लिए सहमत हैं।';
        mockData.executiveSummary.keyResponsibilities = [
          'समय पर कोड मील के पत्थर वितरित करना',
          'साप्ताहिक स्थिति रिपोर्ट प्रस्तुत करना',
          'गोपनीयता की रक्षा करना'
        ];
        mockData.executiveSummary.majorConcerns = [
          'असीमित देयता और एकतरफा क्षतिपूर्ति दायित्व',
          '12 महीने का कठोर गैर-प्रतिस्पर्धा खंड',
          'अस्पष्ट भुगतान विवाद और रोक प्रावधान'
        ];
      } else if (lang.code === 'bn') {
        mockData.overallRisk.summary = 'আইনি ঝুঁকি গোয়েন্দা প্রতিবেদন: এই চুক্তিতে গুরুত্বপূর্ণ ঝুঁকি রয়েছে এবং একতরফা ক্ষতিপূরণ আরোপিত হয়েছে।';
        mockData.executiveSummary.overview = 'এটি একটি মাস্টার সার্ভিসেস চুক্তি যার মধ্যে সফটওয়্যার পরামর্শ অন্তর্ভুক্ত রয়েছে।';
        mockData.executiveSummary.whatYouAreAgreeingTo = 'আপনি ইঞ্জিনিয়ারিং সেবা প্রদান এবং তৃতীয় পক্ষের দাবির সম্পূর্ণ দায় স্বীকার করতে সম্মত হচ্ছেন।';
        mockData.executiveSummary.keyResponsibilities = [
          'সময়মতো প্রজেক্ট ডেলিভারি নিশ্চিত করা',
          'নিয়মিত অগ্রগতি প্রতিবেদন জমা দেওয়া'
        ];
        mockData.executiveSummary.majorConcerns = [
          'সীমাহীন আইনি ঝুঁকি এবং ক্ষতিপূরণ দায়',
          'কঠোর অ-প্রতিযোগিতা ধারা'
        ];
      } else if (lang.code === 'mr') {
        mockData.overallRisk.summary = 'कायदेशीर जोखीम बुद्धिमत्ता अहवाल: या करारामध्ये महत्त्वाचे धोके आहेत आणि एकतर्फी भरपाई समाविष्ट आहे।';
        mockData.executiveSummary.overview = 'हा एक मास्टर सर्व्हिसेस करार आहे ज्यामध्ये सॉफ्टवेअर सल्ला आणि विकास समाविष्ट आहे।';
        mockData.executiveSummary.whatYouAreAgreeingTo = 'तुम्ही अभियांत्रिकी सेवा प्रदान करण्यास आणि दायित्व स्वीकारण्यास सहमत आहात।';
        mockData.executiveSummary.keyResponsibilities = [
          'वेळेवर टप्पे पूर्ण करणे',
          'गोपनीयतेचे रक्षण करणे'
        ];
        mockData.executiveSummary.majorConcerns = [
          'अमर्यादित कायदेशीर जोखीम आणि दायित्व',
          'कठोर गैर-स्पर्धा खंड'
        ];
      } else if (lang.code === 'te') {
        mockData.overallRisk.summary = 'చట్టపరమైన ప్రమాద విశ్లేషణ నివేదిక: ఈ ఒప్పందంలో ముఖ్యమైన నష్టాలు ఉన్నాయి మరియు ఏకపక్ష బాధ్యత ఉంది.';
        mockData.executiveSummary.overview = 'ఇది సాఫ్ట్‌వేర్ అభివృద్ధి మరియు సేవలతో కూడిన మాస్టర్ సర్వీసెస్ ఒప్పందం.';
        mockData.executiveSummary.whatYouAreAgreeingTo = 'మీరు ఇంజనీరింగ్ సేవలను అందించడానికి మరియు బాధ్యతను స్వీకరించడానికి అంగీకరిస్తున్నారు.';
        mockData.executiveSummary.keyResponsibilities = [
          'సమయానికి ప్రాజెక్ట్ పూర్తి చేయడం',
          'రహస్య సమాచారాన్ని రక్షించడం'
        ];
        mockData.executiveSummary.majorConcerns = [
          'అపరిమిత చట్టపరమైన ప్రమాద నష్టాలు',
          'కఠినమైన పోటీ రహిత నిబంధనలు'
        ];
      } else if (lang.code === 'gu') {
        mockData.overallRisk.summary = 'કાનૂની જોખમ વિશ્લેષણ અહેવાલ: આ કરારમાં મહત્વપૂર્ણ જોખમો છે અને એકતરફી વળતર છે.';
        mockData.executiveSummary.overview = 'આ એક માસ્ટર સર્વિસ કરાર છે જેમાં સોફ્ટવેર ડેવલपમેન્ટ શામેલ છે.';
        mockData.executiveSummary.whatYouAreAgreeingTo = 'તમે એન્જિનિયરિંગ સેવાઓ પૂરી પાડવા અને જવાબદારી સ્વીકારવા સંમત થાઓ છો.';
        mockData.executiveSummary.keyResponsibilities = [
          'સમયસર કામ પૂર્ણ કરવું',
          'ગોપનીયતા જાળવવી'
        ];
        mockData.executiveSummary.majorConcerns = [
          'અમર્યાદિત કાનૂની જોખમ અને જવાબદારી',
          'કડક બિન-સ્પર્ધા કલમ'
        ];
      } else if (lang.code === 'pa') {
        mockData.overallRisk.summary = 'ਕਾਨੂੰਨੀ ਜੋਖਮ ਵਿਸ਼ਲੇਸ਼ਣ ਰਿਪੋਰਟ: ਇਸ ਇਕਰਾਰਨਾਮੇ ਵਿੱਚ ਮਹੱਤਵਪੂਰਨ ਜੋਖਮ ਹਨ ਅਤੇ ਇਕਪਾਸੜ ਦੇਣਦਾਰੀ ਹੈ।';
        mockData.executiveSummary.overview = 'ਇਹ ਇਕ ਮਾਸਟਰ ਸਰਵਿਸਿਜ਼ ਇਕਰਾਰਨਾਮਾ ਹੈ ਜਿਸ ਵਿੱਚ ਸਾਫਟਵੇਅਰ ਸੇਵਾਵਾਂ ਸ਼ਾਮਲ ਹਨ।';
        mockData.executiveSummary.whatYouAreAgreeingTo = 'ਤੁਸੀਂ ਇੰਜੀਨੀਅਰਿੰਗ ਸੇਵਾਵਾਂ ਪ੍ਰਦਾਨ ਕਰਨ ਅਤੇ ਦੇਣਦਾਰੀ ਸਵੀਕਾਰ ਕਰਨ ਲਈ ਸਹਿਮਤ ਹੋ ਰਹੇ ਹੋ।';
        mockData.executiveSummary.keyResponsibilities = [
          'ਸਮੇਂ ਸਿਰ ਮੀਲ ਪੱਥਰ ਪੂਰੇ ਕਰਨਾ',
          'ਗੁਪਤਤਾ ਬਣਾਈ ਰੱਖਣਾ'
        ];
        mockData.executiveSummary.majorConcerns = [
          'ਅਸੀਮਤ ਕਾਨੂੰਨੀ ਜੋਖਮ ਅਤੇ ਦੇਣਦਾਰੀ',
          'ਸਖਤ ਗੈਰ-ਮੁਕਾਬਲਾ ਧਾਰਾ'
        ];
      } else if (lang.code === 'ur') {
        mockData.overallRisk.summary = 'معاہدے میں غیر متناسب ہرجانے اور قانونی خطرات کی منتقلی کے سنگین خطرات اور ذمہ داری موجود ہیں۔';
        mockData.executiveSummary.overview = 'یہ ایک تجارتی مشاورتی معاہدہ ہے جس میں اہم نوٹس اور قانونی خطرات شامل ہیں۔';
        mockData.executiveSummary.whatYouAreAgreeingTo = 'آپ انجینئرنگ خدمات فراہم کرنے اور فریق ثالث کے تمام قانونی دعووں کی غیر محدود ذمہ داری اٹھانے پر متفق ہیں۔';
        mockData.executiveSummary.keyResponsibilities = [
          'پروجیکٹ کے سنگ میل وقت پر مکمل کرنا',
          'ہفتہ وار پیشرفت رپورٹ جمع کروانا',
          'معاہدے کے رازوں کی حفاظت کرنا'
        ];
        mockData.executiveSummary.majorConcerns = [
          'غیر محدود ہرجانہ اور یکطرفہ قانونی ذمہ داری',
          'بارہ ماہ کی سخت غیر مسابقتی پابندی',
          'ادائیگی کے تنازعات میں کٹوتی کے مبہم اختیارات'
        ];
      }� పూర్తి చేయడం',
          'రహస్య సమాచారాన్ని రక్షించడం'
        ];
        mockData.executiveSummary.majorConcerns = [
          'అపరిమిత చట్టపరమైన ప్రమాద నష్టాలు',
          'కఠినమైన పోటీ రహిత నిబంధనలు'
        ];
      } else if (lang.code === 'gu') {
        mockData.overallRisk.summary = 'કરારમાં એકતરફી વળતર અને જવાબદારીના કાનૂની જોખમ સમાવિષ્ટ છે.';
        mockData.executiveSummary.overview = 'આ એક માસ્ટર સર્વિસ કરાર છે જેમાં સોફ્ટવેર ડેવલपમેન્ટ શામેલ છે.';
        mockData.executiveSummary.whatYouAreAgreeingTo = 'તમે એન્જિનિયરિંગ સેવાઓ પૂરી પાડવા અને જવાબદારી સ્વીકારવા સંમત થાઓ છો.';
        mockData.executiveSummary.keyResponsibilities = [
          'સમયસર કામ પૂર્ણ કરવું',
          'ગોપનીયતા જાળવવી'
        ];
        mockData.executiveSummary.majorConcerns = [
          'અમર્યાદિત કાનૂની જોખમ અને જવાબદારી',
          'કડક બિન-સ્પર્ધા કલમ'
        ];
      } else if (lang.code === 'pa') {
        mockData.overallRisk.summary = 'ਇਕਰਾਰਨਾਮੇ ਵਿੱਚ ਇਕਪਾਸੜ ਮੁਆਵਜ਼ੇ ਅਤੇ ਕਾਨੂੰਨੀ ਜੋਖਮ ਸ਼ਾਮਲ ਹਨ।';
        mockData.executiveSummary.overview = 'ਇਹ ਇਕ ਮਾਸਟਰ ਸਰਵਿਸਿਜ਼ ਇਕਰਾਰਨਾਮਾ ਹੈ ਜਿਸ ਵਿੱਚ ਸਾਫਟਵੇਅਰ ਸੇਵਾਵਾਂ ਸ਼ਾਮਲ ਹਨ।';
        mockData.executiveSummary.whatYouAreAgreeingTo = 'ਤੁਸੀਂ ਇੰਜੀਨੀਅਰਿੰਗ ਸੇਵਾਵਾਂ ਪ੍ਰਦਾਨ ਕਰਨ ਅਤੇ ਦੇਣਦਾਰੀ ਸਵੀਕਾਰ ਕਰਨ ਲਈ ਸਹਿਮਤ ਹੋ ਰਹੇ ਹੋ।';
        mockData.executiveSummary.keyResponsibilities = [
          'ਸਮੇਂ ਸਿਰ ਮੀਲ ਪੱਥਰ ਪੂਰੇ ਕਰਨਾ',
          'ਗੁਪਤਤਾ ਬਣਾਈ ਰੱਖਣਾ'
        ];
        mockData.executiveSummary.majorConcerns = [
          'ਅਸੀਮਤ ਕਾਨੂੰਨੀ ਜੋਖਮ ਅਤੇ ਦੇਣਦਾਰੀ',
          'ਸਖਤ ਗੈਰ-ਮੁਕਾਬਲਾ ਧਾਰਾ'
        ];
      } else if (lang.code === 'ur') {
        mockData.overallRisk.summary = 'معاہدے میں غیر متناسب ہرجانے اور قانونی خطرات کی منتقلی کے سنگین خطرات موجود ہیں۔';
        mockData.executiveSummary.overview = 'یہ ایک تجارتی مشاورتی معاہدہ ہے جس میں سافٹ ویئر ڈویلپمنٹ اور خدمات شامل ہیں۔';
        mockData.executiveSummary.whatYouAreAgreeingTo = 'آپ انجینئرنگ خدمات فراہم کرنے اور فریق ثالث کے تمام قانونی دعووں کی غیر محدود ذمہ داری اٹھانے پر متفق ہیں۔';
        mockData.executiveSummary.keyResponsibilities = [
          'پروجیکਟ کے سنگ میل وقت پر مکمل کرنا',
          'ہفتہ وار پیشرفت رپورٹ جمع کروانا',
          'معاہدے کے رازوں کی حفاظت کرنا'
        ];
        mockData.executiveSummary.majorConcerns = [
          'غیر محدود ہرجانہ اور یکطرفہ قانونی ذمہ داری',
          'بارہ ماہ کی سخت غیر مسابقتی پابندی',
          'ادائیگی کے تنازعات میں کٹوتی کے مبہم اختیارات'
        ];
      }

      const doc = await generateAnalysisPdf(mockData);
      const pdfBytes = doc.output('arraybuffer');
      const pageCount = doc.getNumberOfPages();

      const outPath = path.resolve(`test_out_${lang.code}.pdf`);
      fs.writeFileSync(outPath, Buffer.from(pdfBytes));

      console.log(`  ✓ ${lang.name} (${lang.code}): ${pageCount} pages generated successfully (${(pdfBytes.byteLength / 1024).toFixed(1)} KB) -> saved to test_out_${lang.code}.pdf`);
      console.assert(pdfBytes.byteLength > 20000, `PDF size suspiciously small for ${lang.code}`);
      console.assert(pageCount >= 2, `PDF should be at least 2 pages for full report`);

      passedCount++;
    } catch (err) {
      console.error(`  ✗ ${lang.name} (${lang.code}) FAILED:`, err);
    }
  }

  console.log(`\n================================================================`);
  console.log(`  SUMMARY: ${passedCount} / ${LANGUAGES.length} Multilingual PDFs Generated & Validated`);
  console.log(`================================================================\n`);

  if (passedCount !== LANGUAGES.length) {
    process.exit(1);
  }
}

runTests().catch((e) => {
  console.error('Fatal test error:', e);
  process.exit(1);
});
