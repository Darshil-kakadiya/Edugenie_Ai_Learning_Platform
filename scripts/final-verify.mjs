
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function testModel(apiKey, modelName) {
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: "Say 'Stabilization Complete'" }] }]
        })
    });
    const data = await response.json();
    if (data.error) return { success: false, error: data.error.message };
    return { success: true, text: data.candidates?.[0]?.content?.parts?.[0]?.text };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

async function start() {
    const apiKey = process.env.GENERATIVE_API_KEY;
    console.log("Using API Key:", apiKey.substring(0, 8) + "...");
    
    const modelsToTest = ['gemini-2.0-flash', 'gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-1.5-flash'];
    
    for (const model of modelsToTest) {
        console.log(`Testing ${model}...`);
        const res = await testModel(apiKey, model);
        if (res.success) {
            console.log(`✅ ${model} is WORKING: "${res.text.trim()}"`);
        } else {
            console.log(`❌ ${model} FAILED: ${res.error}`);
        }
    }
}

start();
