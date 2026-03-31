import Groq from 'groq-sdk';
import { GoogleGenerativeAI } from "@google/generative-ai";
import { LocalLLMService } from './local-llm';

export type ModelProvider = 'groq' | 'google' | 'local';

export type ModelConfig = {
    model: string;
    description: string;
    maxTokens: number;
    provider: ModelProvider;
};

export const DEFAULT_MODELS: ModelConfig[] = [
    { model: 'openai/gpt-oss-120b', description: 'Groq Flagship 120B', maxTokens: 128000, provider: 'groq' },
    { model: 'gemini-3.1-pro', description: 'Elite Google 3.1 Pro', maxTokens: 2000000, provider: 'google' },
    { model: 'llama-3.3-70b-versatile', description: 'Reliable 70B Model', maxTokens: 128000, provider: 'groq' },
    { model: 'gemini-2.5-pro', description: 'Stable Google 2.5 Pro', maxTokens: 2000000, provider: 'google' },
    { model: 'llama-3.1-70b', description: 'Groq 70B Model', maxTokens: 128000, provider: 'groq' },
    { model: 'mixtral-8x22b', description: 'Groq MoE 22B', maxTokens: 65536, provider: 'groq' },
    { model: 'qwen/qwen3-32b', description: 'Fast Qwen 3', maxTokens: 32768, provider: 'groq' },
    { model: 'llama-3.1-8b-instant', description: 'Fast 8B Fallback', maxTokens: 128000, provider: 'groq' },
    { model: 'gemini-3-flash', description: 'Elite Google 3 Flash', maxTokens: 1000000, provider: 'google' },
    { model: 'gemini-2.5-flash', description: 'Smart Google Flash', maxTokens: 1000000, provider: 'google' },
    { model: 'mixtral-8x7b', description: 'Groq Mixtral 8x7B', maxTokens: 32768, provider: 'groq' },
    { model: 'tinyllama', description: 'Offline Local Model', maxTokens: 2048, provider: 'local' }
];

export const VISION_MODELS: ModelConfig[] = [
    { model: 'gemini-3-flash', description: 'Elite Google 3 Vision', maxTokens: 1000000, provider: 'google' },
    { model: 'gemini-2.5-flash-image', description: 'Google Flash Image', maxTokens: 1000000, provider: 'google' },
    { model: 'llama-3.2-90b-vision-preview', description: 'Groq 90B Vision', maxTokens: 128000, provider: 'groq' },
    { model: 'gemini-2.5-flash', description: 'Smart Google Vision', maxTokens: 1000000, provider: 'google' },
    { model: 'llama-3.2-11b-vision-preview', description: 'Groq 11B Vision', maxTokens: 128000, provider: 'groq' },
    { model: 'tinyllama', description: 'Offline Local Model', maxTokens: 2048, provider: 'local' }
];

export const FAST_MODELS: ModelConfig[] = [
    { model: 'llama-3.1-8b-instant', description: 'Ultra-Fast 8B', maxTokens: 128000, provider: 'groq' },
    { model: 'gemini-3.1-flash-lite', description: 'Google Flash 3.1 Lite', maxTokens: 1000000, provider: 'google' },
    { model: 'gemini-2.5-flash-lite', description: 'Google Flash 2.5 Lite', maxTokens: 1000000, provider: 'google' },
    { model: 'openai/gpt-oss-safeguard-20b', description: 'Groq Safeguard 20B', maxTokens: 20480, provider: 'groq' },
    { model: 'qwen/qwen3-32b', description: 'Fast Qwen 3', maxTokens: 32768, provider: 'groq' },
    { model: 'gemini-2.5-flash', description: 'Smart Google Flash', maxTokens: 1000000, provider: 'google' },
    { model: 'tinyllama', description: 'Offline Local Model', maxTokens: 2048, provider: 'local' }
];

export const REASONING_MODELS: ModelConfig[] = [
    { model: 'openai/gpt-oss-120b', description: 'Elite reasoning 120B', maxTokens: 128000, provider: 'groq' },
    { model: 'gemini-3.1-pro', description: 'Google 3.1 Pro reasoning', maxTokens: 2000000, provider: 'google' },
    { model: 'gemini-2.5-pro', description: 'Google 2.5 Pro reasoning', maxTokens: 2000000, provider: 'google' },
    { model: 'llama-3.3-70b-versatile', description: 'Groq 70B reasoning', maxTokens: 128000, provider: 'groq' },
    { model: 'moonshotai/kimi-k2-instruct-0905', description: 'Kimi Reasoning', maxTokens: 128000, provider: 'groq' },
    { model: 'tinyllama', description: 'Offline Local Model', maxTokens: 2048, provider: 'local' }
];

export class LLMOrchestrator {
    private groq: Groq;
    private googleAI: GoogleGenerativeAI;

    constructor() {
        const groqKey = process.env.GROQ_API_KEY;
        const googleKey = process.env.GENERATIVE_API_KEY || process.env.GOOGLE_SEARCH_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY || '';

        this.groq = new Groq({ apiKey: groqKey || 'missing_key' });
        this.googleAI = new GoogleGenerativeAI(googleKey);
    }

    /**
     * Executes a chat completion with automatic fallback across providers and auto-continuation.
     */
    async chatCompletionWithFallback(params: any, modelSequence = DEFAULT_MODELS) {
        let currentMessages = [...(params.messages || [])];
        let accumulatedContent = "";
        let continuations = 0;
        const maxContinuations = 3;
        const errors: string[] = [];

        while (continuations <= maxContinuations) {
            let successThisRound = false;

            for (const config of modelSequence) {
                try {
                    console.log(`[LLMOrchestrator] Attempting with ${config.provider}: ${config.model} (Continuation: ${continuations})`);

                    const result = await this.executeModelCall(config, { ...params, messages: currentMessages });
                    accumulatedContent += result.content;

                    if (result.finish_reason === 'length' && continuations < maxContinuations) {
                        console.log(`[LLMOrchestrator] ${config.model} truncated. Continuing...`);
                        currentMessages.push({ role: 'assistant', content: result.content });
                        currentMessages.push({ role: 'user', content: '[The previous response was truncated. Please continue exactly from where you left off.]' });
                        continuations++;
                        successThisRound = true;
                        break; // Try again from the top of the model sequence for the continuation
                    } else {
                        return {
                            response: {
                                choices: [{ message: { content: accumulatedContent }, finish_reason: result.finish_reason }]
                            },
                            modelUsed: config.model,
                            providerUsed: config.provider
                        };
                    }
                } catch (error: any) {
                    const errorMsg = `${config.provider}(${config.model}): ${error.message}`;
                    errors.push(errorMsg);
                    console.error(`[LLMOrchestrator] ${config.model} failed. Trying next...`, error.message);
                    continue;
                }
            }

            if (!successThisRound) break;
        }

        throw new Error(`[LLMOrchestrator] All models failed.\nDetails:\n- ${errors.join('\n- ')}`);
    }

    /**
     * Internal helper to execute a single model call.
     */
    private async executeModelCall(config: ModelConfig, params: any): Promise<{ content: string; finish_reason: string }> {
        if (config.provider === 'google') {
            const model = this.googleAI.getGenerativeModel({ model: config.model });
            const prompt = params.messages.map((m: any) => `${m.role}: ${m.content}`).join('\n');
            const result = await model.generateContent(prompt);
            
            const response = result.response;
            const content = response.text();
            
            // Map Google finish reasons to standard ones
            const googleReason = response.candidates?.[0]?.finishReason;
            const finish_reason = googleReason === 'MAX_TOKENS' ? 'length' : 'stop';

            return { content, finish_reason };
        } else if (config.provider === 'groq') {
            const response = await this.groq.chat.completions.create({
                ...params,
                model: config.model,
            });

            return {
                content: response.choices[0].message.content || "",
                finish_reason: response.choices[0].finish_reason || "stop"
            };
        } else if (config.provider === 'local') {
            const isAvailable = await LocalLLMService.isAvailable();
            if (!isAvailable) throw new Error("Local model service (Ollama) is not running.");
            
            const prompt = params.messages.map((m: any) => `${m.role}: ${m.content}`).join('\n');
            const content = await LocalLLMService.generate(prompt, config.model);

            return { content, finish_reason: 'stop' };
        }
        throw new Error(`Unknown provider: ${config.provider}`);
    }

    /**
     * Streaming support with fallback and auto-continuation
     */
    async streamCompletionWithFallback(params: any, modelSequence = DEFAULT_MODELS): Promise<{ stream: AsyncGenerator<any, void, unknown>; modelUsed: string; providerUsed: string }> {
        const orchestrator = this;
        let currentModelUsed = modelSequence[0].model;
        let currentProviderUsed = modelSequence[0].provider;

        const adaptiveStream = (async function* () {
            let currentMessages = [...(params.messages || [])];
            let continuations = 0;
            const maxContinuations = 3;
            let fullAccumulatedText = "";

            while (continuations <= maxContinuations) {
                const errors: string[] = [];
                let successThisRound = false;
                let lastFinishReason = "stop";
                let roundText = "";

                for (const config of modelSequence) {
                    try {
                        currentModelUsed = config.model;
                        currentProviderUsed = config.provider;

                        if (config.provider === 'google') {
                            const model = orchestrator.googleAI.getGenerativeModel({ model: config.model });
                            const prompt = currentMessages.map((m: any) => `${m.role}: ${m.content}`).join('\n');
                            const result = await model.generateContentStream(prompt);
                            
                            for await (const chunk of result.stream) {
                                const text = chunk.text();
                                roundText += text;
                                yield { choices: [{ delta: { content: text } }] };
                            }

                            const finalResponse = await result.response;
                            const googleReason = finalResponse.candidates?.[0]?.finishReason;
                            lastFinishReason = googleReason === 'MAX_TOKENS' ? 'length' : 'stop';
                            successThisRound = true;
                            break;
                        } else if (config.provider === 'groq') {
                            const response = await orchestrator.groq.chat.completions.create({
                                ...params,
                                messages: currentMessages,
                                model: config.model,
                                stream: true,
                            });

                            for await (const chunk of (response as any)) {
                                const delta = chunk.choices[0]?.delta?.content || "";
                                roundText += delta;
                                lastFinishReason = chunk.choices[0]?.finish_reason || lastFinishReason;
                                yield chunk;
                            }
                            successThisRound = true;
                            break;
                        } else if (config.provider === 'local') {
                            const isAvailable = await LocalLLMService.isAvailable();
                            if (!isAvailable) throw new Error("Local model service (Ollama) is not running.");
                            
                            const prompt = currentMessages.map((m: any) => `${m.role}: ${m.content}`).join('\n');
                            const responseText = await LocalLLMService.generate(prompt, config.model);
                            roundText = responseText;
                            yield { choices: [{ delta: { content: responseText } }] };
                            lastFinishReason = 'stop';
                            successThisRound = true;
                            break;
                        }
                    } catch (error: any) {
                        errors.push(`${config.model}: ${error.message}`);
                        console.error(`[LLMOrchestrator] Stream error with ${config.model}:`, error.message);
                        continue;
                    }
                }

                if (!successThisRound) {
                    throw new Error(`[LLMOrchestrator] All stream attempts failed.\nDetails:\n- ${errors.join('\n- ')}`);
                }

                fullAccumulatedText += roundText;

                if (lastFinishReason === 'length' && continuations < maxContinuations) {
                    console.log(`[LLMOrchestrator] Stream truncated. Continuing...`);
                    // Inject continuation signal to the UI (optional, but good for UX)
                    yield { choices: [{ delta: { content: "\n\n[Continuance: Content exceeds length limit, switching model to complete...] \n\n" } }] };
                    
                    currentMessages.push({ role: 'assistant', content: roundText });
                    currentMessages.push({ role: 'user', content: '[The previous response was truncated. Please continue exactly from where you left off.]' });
                    continuations++;
                } else {
                    break;
                }
            }
        })();

        return { stream: adaptiveStream, modelUsed: currentModelUsed, providerUsed: currentProviderUsed };
    }
}

export const llmOrchestrator = new LLMOrchestrator();
