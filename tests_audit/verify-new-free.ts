
import 'dotenv/config';
import { config } from 'dotenv';
import path from 'path';
config({ path: path.resolve(process.cwd(), '.env.local') });

async function verifyNewFreeModels() {
    const key = process.env.OPENROUTER_API_KEY;
    if (!key) {
        console.error("No OpenRouter key found");
        return;
    }

    const modelsToTest = [
        "google/gemini-2.0-flash-exp:free",
        "google/gemma-2-9b-it:free",
        "qwen/qwen-2.5-72b-instruct:free",
        "mistralai/pixtral-12b:free",
        "microsoft/phi-3-medium-128k-instruct:free",
        "openrouter/auto" // special check for the auto router
    ];

    console.log("--- 🕵️ VERIFYING NEW FREE MODELS ---");

    for (const model of modelsToTest) {
        process.stdout.write(`Testing ${model}... `);
        try {
            const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${key}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: model,
                    messages: [{ role: 'user', content: 'hi' }],
                    max_tokens: 10
                })
            });

            if (response.ok) {
                const data = await response.json();
                console.log(`✅ 200 OK (${data.choices[0]?.message?.content?.substring(0, 5)}...)`);
            } else {
                const err = await response.json();
                console.log(`❌ FAIL (${response.status}: ${err.error?.message?.substring(0, 50)})`);
            }
        } catch (e: any) {
            console.log(`❌ ERR (${e.message})`);
        }
    }
}

verifyNewFreeModels();
