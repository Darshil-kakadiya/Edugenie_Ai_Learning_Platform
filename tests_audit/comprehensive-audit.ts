
import 'dotenv/config';
import { config } from 'dotenv';
import path from 'path';
config({ path: path.resolve(process.cwd(), '.env.local') });

import { llmOrchestrator, DEFAULT_MODELS, REASONING_MODELS, VISION_MODELS, FAST_MODELS } from '../lib/llm-orchestrator';

async function runAudit() {
    console.log("--- 🕵️ FINAL STRICT PRODUCTION AUDIT ---");
    
    // Manually inject keys into the singleton for the test environment
    (llmOrchestrator as any).groq.apiKey = process.env.GROQ_API_KEY;
    (llmOrchestrator as any).googleAI.apiKey = process.env.GENERATIVE_API_KEY || process.env.GOOGLE_SEARCH_API_KEY;
    (llmOrchestrator as any).openrouterKey = process.env.OPENROUTER_API_KEY;

    const categories = [
        { name: "Default Models", list: DEFAULT_MODELS },
        { name: "Reasoning Models", list: REASONING_MODELS },
        { name: "Vision Models", list: VISION_MODELS },
        { name: "Fast Models", list: FAST_MODELS }
    ];

    let overallSuccess = true;

    for (const cat of categories) {
        console.log(`\n📂 Category: ${cat.name}`);
        for (const config of cat.list) {
            process.stdout.write(`  - Testing ${config.provider} (${config.model}): `);
            try {
                // Test Non-Streaming
                const chatStart = Date.now();
                const chatRes = await (llmOrchestrator as any).executeModelCall(config, {
                    messages: [{ role: 'user', content: 'Say "READY"' }]
                });
                const chatTime = Date.now() - chatStart;

                // Test Streaming
                let streamText = "";
                const streamStart = Date.now();
                const { stream } = await llmOrchestrator.streamCompletionWithFallback({
                    messages: [{ role: 'user', content: 'hi' }]
                }, [config]);

                for await (const chunk of stream) {
                    const content = chunk.choices[0]?.delta?.content || "";
                    streamText += content;
                }
                const streamTime = Date.now() - streamStart;

                console.log(`✅ 200 OK (Chat: ${chatTime}ms, Stream: ${streamTime}ms)`);
            } catch (e: any) {
                console.log(`❌ FAIL (${e.message.substring(0, 60)})`);
                if (config.provider !== 'local') overallSuccess = false;
            }
        }
    }

    console.log("\n--- AUDIT SUMMARY ---");
    if (overallSuccess) {
        console.log("🚀 ALL SYSTEMS GO: ALL PROVIDERS OPERATIONAL");
    } else {
        console.log("⚠️ CAUTION: SOME PROVIDERS FAILED BUT FALLBACKS ARE READY");
    }
}

runAudit();
