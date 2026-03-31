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

const PROFESSIONAL_ERROR = `🚫 All AI models are currently unavailable.

This usually happens when:
• Daily quota is exceeded
• Rate limits are reached

⏳ Please try again later (some models reset within minutes, others in 24 hours).`;

/**
 * Global tracker to manage rate limits across all requests.
 */
class RateLimitTracker {
    private static blacklist = new Map<string, number>();
    private static readonly DEFAULT_DURATION = 24 * 60 * 60 * 1000; // 24 hours

    static isBlacklisted(provider: string, model: string): boolean {
        const key = `${provider}:${model}`;
        const expiry = this.blacklist.get(key);
        if (!expiry) return false;
        if (Date.now() > expiry) {
            this.blacklist.delete(key);
            return false;
        }
        return true;
    }

    static markRateLimited(provider: string, model: string, error: any) {
        let duration = 5 * 60 * 1000; // default 5 min

        if (error.message?.toLowerCase().includes('daily') ||
            error.message?.toLowerCase().includes('quota')) {
            duration = 24 * 60 * 60 * 1000; // 24h
        }

        const key = `${provider}:${model}`;
        console.warn(`[RateLimitTracker] Blacklisting ${key} for ${duration / 60000} minutes.`);
        this.blacklist.set(key, Date.now() + duration);
    }

    static clearProvider(provider: string, model?: string) {
        if (model) {
            this.blacklist.delete(`${provider}:${model}`);
        } else {
            for (const key of this.blacklist.keys()) {
                if (key.startsWith(`${provider}:`)) {
                    this.blacklist.delete(key);
                }
            }
        }
    }

    static getResetInfo(modelSequence: typeof DEFAULT_MODELS) {
        const now = Date.now();
        const limits = modelSequence.map(m => {
            const expiry = this.blacklist.get(`${m.provider}:${m.model}`);
            return {
                model: m.model,
                isLimited: expiry ? expiry > now : false,
                resetsIn: expiry ? Math.max(0, expiry - now) : 0
            };
        });
        return limits;
    }
}

export const DEFAULT_MODELS: ModelConfig[] = [
    { model: 'llama-3.3-70b-versatile', description: 'Groq Flagship', maxTokens: 128000, provider: 'groq' },
    { model: 'gemini-1.5-pro', description: 'Google Pro', maxTokens: 2000000, provider: 'google' },
    { model: 'gemini-2.5-pro', description: 'Google 2.5 Pro', maxTokens: 2000000, provider: 'google' },
    { model: 'llama-3.1-70b-versatile', description: 'Groq Stable', maxTokens: 128000, provider: 'groq' },
    { model: 'mixtral-8x7b-32768', description: 'Groq MoE', maxTokens: 32768, provider: 'groq' },
    { model: 'llama-3.1-8b-instant', description: 'Fast fallback', maxTokens: 128000, provider: 'groq' },
    { model: 'tinyllama', description: 'Offline', maxTokens: 2048, provider: 'local' }
];

export const VISION_MODELS: ModelConfig[] = [
    { model: 'gemini-1.5-flash', description: 'Best Vision', maxTokens: 1000000, provider: 'google' },
    { model: 'gemini-2.5-flash', description: 'Google 2.5 Vision', maxTokens: 1000000, provider: 'google' },
    { model: 'llama-3.2-90b-vision-preview', description: 'Groq Vision', maxTokens: 128000, provider: 'groq' },
    { model: 'llama-3.2-11b-vision-preview', description: 'Groq Lite Vision', maxTokens: 128000, provider: 'groq' },
    { model: 'tinyllama', description: 'Offline', maxTokens: 2048, provider: 'local' }
];

export const FAST_MODELS: ModelConfig[] = [
    { model: 'llama-3.1-8b-instant', description: 'Fastest', maxTokens: 128000, provider: 'groq' },
    { model: 'gemini-1.5-flash', description: 'Google Fast', maxTokens: 1000000, provider: 'google' },
    { model: 'gemini-2.5-flash', description: 'Google 2.5 Flash', maxTokens: 1000000, provider: 'google' },
    { model: 'gemma2-9b-it', description: 'Light Groq', maxTokens: 8192, provider: 'groq' },
    { model: 'tinyllama', description: 'Offline', maxTokens: 2048, provider: 'local' }
];

export const REASONING_MODELS: ModelConfig[] = [
    { model: 'llama-3.3-70b-versatile', description: 'Best reasoning', maxTokens: 128000, provider: 'groq' },
    { model: 'gemini-1.5-pro', description: 'Deep reasoning', maxTokens: 2000000, provider: 'google' },
    { model: 'gemini-2.5-pro', description: 'Google 2.5 Reasoning', maxTokens: 2000000, provider: 'google' },
    { model: 'mixtral-8x7b-32768', description: 'MoE reasoning', maxTokens: 32768, provider: 'groq' },
    { model: 'tinyllama', description: 'Offline', maxTokens: 2048, provider: 'local' }
];

export class LLMOrchestrator {
    private groq: Groq;
    private googleAI: GoogleGenerativeAI;

    constructor() {
        const groqKey = process.env.GROQ_API_KEY;
        const googleKey = process.env.GENERATIVE_API_KEY || process.env.GOOGLE_SEARCH_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY || '';

        this.groq = new Groq({ apiKey: groqKey || 'missing_key' });
        
        if (!googleKey) {
            console.warn("⚠️ Google API key missing. Google models disabled.");
            this.googleAI = undefined as any;
        } else {
            this.googleAI = new GoogleGenerativeAI(googleKey);
        }
    }

    async chatCompletionWithFallback(params: any, modelSequence = DEFAULT_MODELS) {
        let currentMessages = [...(params.messages || [])];
        let accumulatedContent = "";
        let continuations = 0;
        const maxContinuations = 3;
        const errors: string[] = [];

        const sortedSequence = [...modelSequence].sort((a, b) => {
            const priority: Record<string, number> = { groq: 1, google: 2, local: 3 };
            return priority[a.provider] - priority[b.provider];
        });

        while (continuations <= maxContinuations) {
            let successThisRound = false;

            const allAvailableBlacklisted = sortedSequence.every(m => RateLimitTracker.isBlacklisted(m.provider, m.model));
            
            if (allAvailableBlacklisted) {
                console.warn("[LLMOrchestrator] All models in sequence are currently blacklisted.");
                throw new Error(PROFESSIONAL_ERROR);
            }

            for (const config of sortedSequence) {
                if (RateLimitTracker.isBlacklisted(config.provider, config.model)) {
                    continue;
                }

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
                    
                    // Mark global rate limit for 429/404 errors or specific quota messages
                    const isQuotaError = 
                        error.message?.toLowerCase().includes('quota') ||
                        error.message?.toLowerCase().includes('rate limit') ||
                        error.message?.includes('429');
                        
                    const isModelError = 
                        error.message?.includes('not found') ||
                        error.message?.includes('404');

                    if (isQuotaError || isModelError || error.status === 429) {
                        console.warn(`[LLMOrchestrator] Quota or specific error detected for ${config.model}. Marking blacklist.`);
                        RateLimitTracker.markRateLimited(config.provider, config.model, error);
                    }
                    
                    // Small delay between fallback attempts to avoid burst errors
                    await new Promise(res => setTimeout(res, 500));
                    continue;
                }
            }

            if (!successThisRound) break;
        }

        throw new Error(PROFESSIONAL_ERROR);
    }

    /**
     * Internal helper to execute a single model call.
     */
    private async executeModelCall(config: ModelConfig, params: any): Promise<{ content: string; finish_reason: string }> {
        if (config.provider === 'google') {
            if (!this.googleAI) {
                throw new Error("Google API not configured (Check your API keys)");
            }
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
                tool_choice: "auto", // Fixes "Tool call but tool choice none" bug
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

            const sortedSequence = [...modelSequence].sort((a, b) => {
                const priority: Record<string, number> = { groq: 1, google: 2, local: 3 };
                return priority[a.provider] - priority[b.provider];
            });

            while (continuations <= maxContinuations) {
                const errors: string[] = [];
                let successThisRound = false;
                let lastFinishReason = "stop";
                let roundText = "";

                // Check if all models are blacklisted
                const allAvailableBlacklisted = sortedSequence.every(m => RateLimitTracker.isBlacklisted(m.provider, m.model));
                if (allAvailableBlacklisted) {
                    throw new Error(PROFESSIONAL_ERROR);
                }

                for (const config of sortedSequence) {
                    if (RateLimitTracker.isBlacklisted(config.provider, config.model)) {
                        continue;
                    }

                    try {
                        currentModelUsed = config.model;
                        currentProviderUsed = config.provider;

                        console.log(`[LLMOrchestrator] Streaming attempt with ${config.provider}: ${config.model}`);

                        if (config.provider === 'google') {
                            if (!orchestrator.googleAI) {
                                throw new Error("Google API not configured (Check your API keys)");
                            }
                            const model = orchestrator.googleAI.getGenerativeModel({ model: config.model });
                            const prompt = currentMessages.map((m: any) => `${m.role}: ${m.content}`).join('\n');
                            const result = await model.generateContentStream(prompt);
                            
                            for await (const chunk of result.stream) {
                                const text = chunk.text();
                                if (text) {
                                    roundText += text;
                                    yield { choices: [{ delta: { content: text } }] };
                                }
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
                                tool_choice: "auto", // Ensure tool choice for streaming as well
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
                        
                        const isQuotaError = 
                            error.message?.toLowerCase().includes('quota') ||
                            error.message?.toLowerCase().includes('rate limit') ||
                            error.message?.includes('429');
                            
                        const isModelError = 
                            error.message?.includes('not found') ||
                            error.message?.includes('404');

                        if (isQuotaError || isModelError || error.status === 429) {
                            console.warn(`[LLMOrchestrator] Stream: Quota or specific error detected for ${config.model}. Marking blacklist.`);
                            RateLimitTracker.markRateLimited(config.provider, config.model, error);
                        }
                        
                        // Small delay between fallback attempts
                        await new Promise(res => setTimeout(res, 500));
                        continue;
                    }
                }

                if (!successThisRound) {
                    throw new Error(PROFESSIONAL_ERROR);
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
