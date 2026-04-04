
import 'dotenv/config';
import { config } from 'dotenv';
import path from 'path';
config({ path: path.resolve(process.cwd(), '.env.local') });

async function verifyMoreModels() {
    const groqKey = process.env.GROQ_API_KEY;
    const googleKey = process.env.GENERATIVE_API_KEY || process.env.GOOGLE_SEARCH_API_KEY;
    
    if (!groqKey || !googleKey) {
        console.error("Missing API keys");
        return;
    }

    const groqModels = [
        "openai/gpt-oss-safeguard-20b",
        "openai/gpt-oss-20b",
        "llama-3.2-11b-vision-preview", // Checking if it's back
        "llama-3.2-3b-preview",
        "llama-3.2-1b-preview"
    ];

    const googleModels = [
        "gemini-2.0-flash",
        "gemini-1.5-flash",
        "gemini-1.5-flash-8b",
        "gemma-2-9b-it"
    ];

    console.log("--- 🕵️ VERIFYING EXTRA MODELS ---");

    for (const model of groqModels) {
        process.stdout.write(`Groq ${model}... `);
        try {
            const resp = await fetch("https://api.groq.com/openai/v1/chat/completions", {
                method: "POST",
                headers: { "Authorization": `Bearer ${groqKey}`, "Content-Type": "application/json" },
                body: JSON.stringify({ model, messages: [{ role: 'user', content: 'hi' }], max_tokens: 5 })
            });
            console.log(resp.ok ? "✅ 200 OK" : `❌ FAIL (${resp.status})`);
        } catch (e) { console.log("❌ ERR"); }
    }

    for (const model of googleModels) {
        process.stdout.write(`Google ${model}... `);
        try {
            const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${googleKey}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ contents: [{ parts: [{ text: "hi" }] }] })
            });
            console.log(resp.ok ? "✅ 200 OK" : `❌ FAIL (${resp.status})`);
        } catch (e) { console.log("❌ ERR"); }
    }
}

verifyMoreModels();
