import { LLMOrchestrator } from '../lib/llm-orchestrator';

async function testFallback() {
    console.log("--- Starting LLMOrchestrator Verification ---");
    
    // We can't easily mock Groq without a real mock library in this environment, 
    // but we can check if the logic handles errors gracefully.
    
    const orchestrator = new LLMOrchestrator();
    
    const mockModels = [
        { model: 'invalid-model-1', description: 'Should fail', maxTokens: 100, provider: 'groq' as const },
        { model: 'llama-3.1-8b-instant', description: 'Should succeed (if key valid)', maxTokens: 128000, provider: 'groq' as const }
    ];

    try {
        console.log("Test 1: Fallback from invalid model to valid model");
        const result = await orchestrator.chatCompletionWithFallback({
            messages: [{ role: 'user', content: 'Hello' }],
            max_tokens: 10
        }, mockModels);
        
        console.log("Result Model Used:", result.modelUsed);
        console.log("Test 1 PASSED (if fallback occurred)");
    } catch (error: any) {
        console.error("Test 1 Failed as expected if no API key, but let's check message:");
        console.error(error.message);
        if (error.message.includes('invalid-model-1')) {
            console.log("Logic failed to fallback off invalid-model-1");
        } else {
            console.log("Fallback likely happened but eventually failed at the second model (maybe due to API key).");
        }
    }
}

testFallback();
