
import 'dotenv/config';
import { config } from 'dotenv';
import path from 'path';
config({ path: path.resolve(process.cwd(), '.env.local') });

async function verify2026FreeModels() {
    const key = process.env.OPENROUTER_API_KEY;
    if (!key) {
        console.error("No OpenRouter key found");
        return;
    }

    const modelsToTest = [
        "openrouter/free", // The official free router
        "qwen/qwen3.6-plus-preview:free",
        "nvidia/nemotron-3-super-120b-a12b:free",
        "arcee-ai/trinity-mini:free",
        "nvidia/nemotron-nano-12b-v2-vl:free",
        "nvidia/nemotron-nano-9b-v2:free",
        "google/gemini-2.0-flash-exp:free"
    ];

    console.log("--- 🕵️ VERIFYING 2026 FREE MODELS ---");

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

verify2026FreeModels();
