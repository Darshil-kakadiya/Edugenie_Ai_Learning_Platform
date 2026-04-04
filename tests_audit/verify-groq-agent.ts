
import 'dotenv/config';
import { config } from 'dotenv';
import path from 'path';
config({ path: path.resolve(process.cwd(), '.env.local') });

async function verifyGroqModels() {
    const key = process.env.GROQ_API_KEY;
    if (!key) {
        console.error("No Groq key found");
        return;
    }

    const modelsToTest = [
        "llama-3.1-8b-instant",
        "llama-3.3-70b-versatile",
        "llama-4-17b-instruct", // speculated ID for Llama 4 Scout
        "meta-llama/llama-4-scout-17b-16e-instruct", // from search
        "openai/gpt-oss-120b", // from search
        "qwen/qwen3-32b", // from search
        "moonshotai/kimi-k2-instruct" // from search
    ];

    console.log("--- 🕵️ VERIFYING GROQ MODELS BY AGENT ---");

    for (const model of modelsToTest) {
        process.stdout.write(`Testing ${model}... `);
        try {
            const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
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

verifyGroqModels();
