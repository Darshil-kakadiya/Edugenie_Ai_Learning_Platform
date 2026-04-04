
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function verifyModel(modelName) {
  const apiKey = process.env.GENERATIVE_API_KEY;
  console.log(`Testing ${modelName}...`);
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: "Confirm if you are online." }] }]
        })
    });
    const data = await response.json();
    if (data.error) {
        console.log(`❌ ${modelName} FAILED: ${data.error.message}`);
    } else {
        console.log(`✅ ${modelName} SUCCESS: "${data.candidates?.[0]?.content?.parts?.[0]?.text.trim()}"`);
    }
  } catch (err) {
    console.log(`❌ ${modelName} ERROR: ${err.message}`);
  }
}

verifyModel('gemini-2.0-flash');
verifyModel('gemini-1.5-pro-latest');
