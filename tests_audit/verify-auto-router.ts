
import 'dotenv/config';
import { config } from 'dotenv';
import path from 'path';
config({ path: path.resolve(process.cwd(), '.env.local') });

import { llmOrchestrator } from '../lib/llm-orchestrator';

async function checkAutoRouter() {
    console.log("--- 🕵️ FINAL CHECK: Auto-Free Router ---");
    
    // Manually inject keys into the singleton for this test environment
    (llmOrchestrator as any).groq.apiKey = process.env.GROQ_API_KEY;
    (llmOrchestrator as any).googleAI.apiKey = process.env.GENERATIVE_API_KEY || process.env.GOOGLE_SEARCH_API_KEY;
    (llmOrchestrator as any).openrouterKey = process.env.OPENROUTER_API_KEY;

    try {
        const result = await llmOrchestrator.chatCompletionWithFallback({
            messages: [{ role: 'user', content: 'Say "Auto-Free Verified"' }]
        }, [{ model: 'openrouter/auto', description: 'Auto-Free Router', maxTokens: 128000, provider: 'openrouter' }]);
        
        console.log("✅ RESULT:", result.response.choices[0].message.content);
        console.log("✅ MODEL USED:", result.modelUsed);
        console.log("✅ PROVIDER USED:", result.providerUsed);
    } catch (e: any) {
        console.error("❌ CRITICAL FAILURE:", e.message);
    }
}

checkAutoRouter();
