
import { llmOrchestrator, REASONING_MODELS } from './lib/llm-orchestrator.js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function verifyOrchestrator() {
    console.log("--- Verifying LLM Orchestrator with NEW models ---");
    
    try {
        const params = {
            messages: [
                { role: 'system', content: 'You are a helpful assistant.' },
                { role: 'user', content: 'Say "Orchestrator is working perfectly" in a scholarly tone.' }
            ],
            temperature: 0.7
        };

        console.log("Testing with REASONING_MODELS (should prefer Gemini 2.5 Pro)...");
        const result = await llmOrchestrator.chatCompletionWithFallback(params, REASONING_MODELS);
        
        console.log("\nSUCCESS!");
        console.log("Model Used:", result.modelUsed);
        console.log("Provider Used:", result.providerUsed);
        console.log("Response Content:", result.response.choices[0].message.content);

    } catch (error) {
        console.error("\nSTILL FAILING:");
        console.error(error.message);
    }
}

verifyOrchestrator();
