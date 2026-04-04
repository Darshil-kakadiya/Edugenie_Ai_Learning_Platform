/**
 * Logic copied from lib/llm-orchestrator.ts for verification.
 */

async function mockExecuteModelCall(config, params, failForModels = []) {
    if (failForModels.includes(config.model)) {
        throw new Error(`Model ${config.model} failed intentionally`);
    }
    return { content: `Response from ${config.model}`, finish_reason: 'stop' };
}

async function chatCompletionWithFallback(params, modelSequence, failForModels = []) {
    const errors = [];
    for (const config of modelSequence) {
        try {
            console.log(`[TEST] Attempting with ${config.model}...`);
            const result = await mockExecuteModelCall(config, params, failForModels);
            return {
                content: result.content,
                modelUsed: config.model
            };
        } catch (error) {
            console.log(`[TEST] ${config.model} failed: ${error.message}`);
            errors.push(`${config.model}: ${error.message}`);
            continue;
        }
    }
    throw new Error(`All models failed: ${errors.join(', ')}`);
}

const DEFAULT_MODELS = [
    { model: 'gemini-1.5-flash', provider: 'google' },
    { model: 'llama-3.3-70b-versatile', provider: 'groq' },
    { model: 'llama-3.1-8b-instant', provider: 'groq' }
];

async function runTest() {
    console.log("--- Testing Fallback Logic ---");
    
    console.log("\nScenario 1: First model works");
    try {
        const res1 = await chatCompletionWithFallback({}, DEFAULT_MODELS, []);
        console.log(`Result: ✅ Used ${res1.modelUsed}`);
    } catch (e) {
        console.log(`Result: ❌ Failed - ${e.message}`);
    }

    console.log("\nScenario 2: First model fails, second works");
    try {
        const res2 = await chatCompletionWithFallback({}, DEFAULT_MODELS, ['gemini-1.5-flash']);
        console.log(`Result: ✅ Used ${res2.modelUsed}`);
    } catch (e) {
        console.log(`Result: ❌ Failed - ${e.message}`);
    }

    console.log("\nScenario 3: All models fail");
    try {
        await chatCompletionWithFallback({}, DEFAULT_MODELS, ['gemini-1.5-flash', 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant']);
        console.log(`Result: ❌ Unexpected success`);
    } catch (e) {
        console.log(`Result: ✅ Correctly caught failure - ${e.message}`);
    }
}

runTest();
