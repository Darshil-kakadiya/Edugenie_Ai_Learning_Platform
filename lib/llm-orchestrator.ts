import Groq from 'groq-sdk';
import { GoogleGenerativeAI } from "@google/generative-ai";
import { LocalLLMService } from './local-llm';
import { SecurityManager } from './security-layers';

export type ModelProvider = 'groq' | 'google' | 'local' | 'openrouter';

export type ModelConfig = {
    model: string;
    description: string;
    maxTokens: number;
    provider: ModelProvider;
    tpmLimit?: number;
};

// Global rate limit tracker to share state across requests
class RateLimitTracker {
    private static instance: RateLimitTracker;
    private blacklist: Map<string, number> = new Map();

    private constructor() { }

    static getInstance(): RateLimitTracker {
        if (!RateLimitTracker.instance) {
            RateLimitTracker.instance = new RateLimitTracker();
        }
        return RateLimitTracker.instance;
    }

    blacklistModel(model: string, durationMs: number = 60000) {
        console.log(`[RateLimitTracker] Blacklisting ${model} for ${durationMs / 1000}s`);
        this.blacklist.set(model, Date.now() + durationMs);
    }

    isBlacklisted(model: string): boolean {
        const expiry = this.blacklist.get(model);
        if (!expiry) return false;
        if (Date.now() > expiry) {
            this.blacklist.delete(model);
            return false;
        }
        return true;
    }

    clearBlacklist() {
        this.blacklist.clear();
    }
}

const rateLimitTracker = RateLimitTracker.getInstance();

// ✅ PRODUCTION-GRADE: 100% FREE + SAFE MODELS (NO BILLING REQUIRED)

export const DEFAULT_MODELS: ModelConfig[] = [
    // 🔥 TOP PRIORITY (2026 BEST FREE)
    { model: 'openrouter/free', description: 'Auto-Free Router (B)', maxTokens: 128000, provider: 'openrouter' },
    { model: 'qwen/qwen3.6-plus:free', description: 'Qwen 3.6 Plus (Top Free)', maxTokens: 1000000, provider: 'openrouter' },
    { model: 'stepfun/step-3.5-flash:free', description: 'Step 3.5 Flash', maxTokens: 256000, provider: 'openrouter' },

    // 🔥 PRIMARY (Instant Speed + High Quality)
    { model: 'llama-3.1-8b-instant', description: 'Groq Fast 8B', maxTokens: 128000, provider: 'groq' },
    { model: 'llama-3.3-70b-versatile', description: 'Groq 70B Elite', maxTokens: 128000, provider: 'groq' },

    // 🔥 AUTOMATIC RESILIENCE (OR Forever Free)
    //{ model: 'openrouter/auto', description: 'Auto-Free Router (A)', maxTokens: 128000, provider: 'openrouter' },

    // 🔥 NEW OPENROUTER FREE (2026 BEST)
    { model: 'z-ai/glm-4.5-air:free', description: 'GLM 4.5 Air', maxTokens: 131000, provider: 'openrouter' },
    { model: 'arcee-ai/trinity-large-preview:free', description: 'Trinity Large', maxTokens: 131000, provider: 'openrouter' },

    // 🔥 CODING SPECIALIST
    { model: 'qwen/qwen3-coder-480b-a35b:free', description: 'Qwen Coder 480B', maxTokens: 262000, provider: 'openrouter' },

    // 🔥 HIGH INTELLIGENCE (Large context free)
    { model: 'openai/gpt-oss-120b', description: 'MoE 120B (OpenAI)', maxTokens: 128000, provider: 'openrouter' },
    { model: 'openai/gpt-oss-20b', description: 'Stable 20B (OpenAI)', maxTokens: 128000, provider: 'openrouter' },
    { model: 'nvidia/nemotron-3-super-120b-a12b:free', description: 'Nemotron 120B Free', maxTokens: 262000, provider: 'openrouter' },
    { model: 'gemini-2.5-flash', description: 'Google Flash', maxTokens: 1000000, provider: 'google' },

    // 🔥 HEAVY (fallback only)
    { model: 'gemini-2.5-pro', description: 'Google Pro', maxTokens: 2000000, provider: 'google' },

    // 🔥 GOOGLE QUALITY (Safe Daily Quota)
    { model: 'gemini-2.5-flash-lite', description: 'Gemini Lite (Free Tier)', maxTokens: 1000000, provider: 'google' },

    // 🔥 OFFLINE FALLBACK
    { model: 'tinyllama', description: 'Offline Local', maxTokens: 2048, provider: 'local' }
];


export const VISION_MODELS: ModelConfig[] = [
    // 🔥 Primary vision (Best-in-class Free Vision)
    { model: 'gemini-2.5-flash-lite', description: 'Vision Flash Lite', maxTokens: 1000000, provider: 'google' },
    { model: 'gemini-2.5-flash', description: 'Best Vision', maxTokens: 1000000, provider: 'google' },

    // 🔥 Groq text-only fallback (Fast + Reliable)
    { model: 'llama-3.1-8b-instant', description: 'Groq fallback', maxTokens: 128000, provider: 'groq' },

    // 🔥 Offline
    { model: 'tinyllama', description: 'Offline Local', maxTokens: 2048, provider: 'local' }
];


export const FAST_MODELS: ModelConfig[] = [
    // 🔥 NEW FAST FREE MODELS
    { model: 'stepfun/step-3.5-flash:free', description: 'Ultra Fast Step', maxTokens: 256000, provider: 'openrouter' },
    { model: 'z-ai/glm-4.5-air:free', description: 'Fast GLM Air', maxTokens: 131000, provider: 'openrouter' },

    // 🔥 ULTRA-FAST (Groq Flagships)
    { model: 'llama-3.1-8b-instant', description: 'Ultra Fast Groq 8B', maxTokens: 128000, provider: 'groq' },
    { model: 'openai/gpt-oss-safeguard-20b', description: 'Groq Guard (OSS)', maxTokens: 128000, provider: 'groq' },
    { model: 'llama-guard-3-8b', description: 'Groq Guard (Instant)', maxTokens: 128000, provider: 'groq' },

    // 🔥 QUALITY FAST (OR Free + Verified Nano)
    //{ model: 'openrouter/auto', description: 'Auto-Fast (Free)', maxTokens: 128000, provider: 'openrouter' },
    { model: 'openrouter/free', description: 'Auto-Free Backup (B)', maxTokens: 128000, provider: 'openrouter' },
    { model: 'nvidia/nemotron-nano-9b-v2:free', description: 'Nemotron Nano Fast', maxTokens: 128000, provider: 'openrouter' },
    { model: 'arcee-ai/trinity-mini:free', description: 'Trinity Mini Fast', maxTokens: 128000, provider: 'openrouter' },
    { model: 'gemini-2.5-flash', description: 'Google Fast', maxTokens: 1000000, provider: 'google' },

    // 🔥 GOOGLE FAST (Safe Daily Quota)
    { model: 'gemini-2.5-flash-lite', description: 'Flash Lite 2.5', maxTokens: 1000000, provider: 'google' },

    // 🔥 OFFLINE
    { model: 'tinyllama', description: 'Offline Local', maxTokens: 2048, provider: 'local' }
];


export const REASONING_MODELS: ModelConfig[] = [
    // 🔥 NEW REASONING FREE MODELS
    { model: 'qwen/qwen3.6-plus:free', description: 'Qwen 3.6 Reasoning', maxTokens: 1000000, provider: 'openrouter' },
    { model: 'nvidia/nemotron-3-super-120b-a12b:free', description: 'Nemotron Reasoning+', maxTokens: 262000, provider: 'openrouter' },

    // 🔥 BEST-IN-CLASS (Verified 2026 Free Intelligence)
    { model: 'meta-llama/llama-4-scout-17b-16e-instruct', description: 'Llama 4 Scout (NEW)', maxTokens: 128000, provider: 'groq' },
    { model: 'gemini-1.5-pro-latest', description: 'Gemini 1.5 Pro', maxTokens: 2000000, provider: 'google' },
    { model: 'openai/gpt-oss-120b', description: 'MoE 120B (Best Logic)', maxTokens: 128000, provider: 'openrouter' },
    { model: 'llama-3.3-70b-versatile', description: 'Groq 70B Reasoning', maxTokens: 128000, provider: 'groq' },
    // 🔥 GOOGLE fallback
    { model: 'gemini-2.5-pro', description: 'Deep reasoning', maxTokens: 2000000, provider: 'google' },

    // 🔥 FAST fallback
    { model: 'llama-3.1-8b-instant', description: 'Fast fallback', maxTokens: 128000, provider: 'groq' },

    // 🔥 AUTO-ROUTING (OR Forever Free)
    //{ model: 'openrouter/auto', description: 'Auto-Free Router (Backup)', maxTokens: 128000, provider: 'openrouter' },
    { model: 'openrouter/free', description: 'Auto-Free Backup (B)', maxTokens: 128000, provider: 'openrouter' },

    // 🔥 OFFLINE
    { model: 'tinyllama', description: 'Offline Local', maxTokens: 2048, provider: 'local' }
];

export class LLMOrchestrator {
    private groq: Groq;
    private googleAI: GoogleGenerativeAI;
    private openrouterKey: string;

    constructor() {
        const groqKey = process.env.GROQ_API_KEY;
        const googleKey = process.env.GENERATIVE_API_KEY || process.env.GOOGLE_SEARCH_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY || '';
        this.openrouterKey = process.env.OPENROUTER_API_KEY || '';

        this.groq = new Groq({ apiKey: groqKey || 'missing_key' });
        this.googleAI = new GoogleGenerativeAI(googleKey);
    }

    private normalizeFinishReason(reason: string | undefined, provider: string): string {
        if (!reason) return 'stop';
        const lowerReason = reason.toLowerCase();

        if (provider === 'google') {
            if (lowerReason === 'max_tokens' || lowerReason === 'length') return 'length';
            if (lowerReason === 'safety' || lowerReason === 'blocked') return 'content_filter';
        }

        if (lowerReason === 'length' || lowerReason === 'max_tokens') return 'length';
        if (lowerReason === 'content_filter' || lowerReason === 'sensitive') return 'content_filter';

        return 'stop';
    }

    private estimateTokens(messages: any[]): number {
        const text = messages.map(m => `${m.role}: ${m.content}`).join('\n');
        return Math.ceil(text.length / 3.5);
    }

    async chatCompletionWithFallback(params: any, modelSequence = DEFAULT_MODELS) {
        let currentMessages = [...(params.messages || [])];
        let accumulatedContent = "";
        let continuations = 0;
        const maxContinuations = 3;
        const errors: string[] = [];

        while (continuations <= maxContinuations) {
            let successThisRound = false;
            const estimatedInputTokens = this.estimateTokens(currentMessages);

            // Filter out blacklisted models first
            let activeSequence = modelSequence.filter(config => !rateLimitTracker.isBlacklisted(config.model));

            // If all models are blacklisted, clear and try all as a last resort
            if (activeSequence.length === 0) {
                console.log("[LLMOrchestrator] All models blacklisted. Clearing exceptions for emergency fallback.");
                rateLimitTracker.clearBlacklist();
                activeSequence = [...modelSequence];
            }

            for (const config of activeSequence) {
                if (config.tpmLimit && estimatedInputTokens > config.tpmLimit) {
                    continue;
                }

                try {
                    console.log(`🚀 [LLMOrchestrator] Strategy: ${config.provider} (${config.model})`);

                    const result = await this.executeModelCall(config, { ...params, messages: currentMessages });
                    accumulatedContent += result.content;

                    if (result.finish_reason === 'length' && continuations < maxContinuations) {
                        currentMessages.push({ role: 'assistant', content: result.content });
                        currentMessages.push({ role: 'user', content: '[The previous response was truncated. Please continue exactly from where you left off.]' });
                        continuations++;
                        successThisRound = true;
                        break;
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
                    // LAYER 7: SELF-HEALING FALLBACK
                    const errorMessage = error.message || 'Unknown error';
                    SecurityManager.logSelfHealing(config.provider, config.model, errorMessage);

                    const isRateLimit = error.message.includes('429') || error.message.includes('rate_limit');
                    // 🛡️ Expert Logic: Blacklist for ALL errors to prevent repeated hangs, 
                    // but use a shorter 60s cooldown for non-rate-limit errors.
                    const duration = isRateLimit ? (config.provider === 'groq' ? 300000 : 60000) : 30000;
                    rateLimitTracker.blacklistModel(config.model, duration);

                    errors.push(`${config.provider}(${config.model}): ${error.message}`);
                    console.error(`[LLMOrchestrator] ${config.model} failed.`, error.message);
                    continue;
                }
            }

            if (!successThisRound) break;
        }

        throw new Error(`[LLMOrchestrator] All models failed.\nDetails:\n- ${errors.join('\n- ')}`);
    }

    private async executeModelCall(config: ModelConfig, params: any): Promise<{ content: string; finish_reason: string }> {
        if (config.provider === 'google') {
            const model = this.googleAI.getGenerativeModel({ model: config.model });
            const contents = params.messages.map((m: any) => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content }]
            }));

            const result = await model.generateContent({ contents });
            const response = result.response;
            const content = response.text();
            const googleReason = response.candidates?.[0]?.finishReason;
            const finish_reason = this.normalizeFinishReason(googleReason, 'google');

            return { content, finish_reason };
        } else if (config.provider === 'groq') {
            const response = await this.groq.chat.completions.create({
                ...params,
                model: config.model,
            });

            return {
                content: response.choices[0].message.content || "",
                finish_reason: this.normalizeFinishReason(response.choices[0].finish_reason, 'groq')
            };
        } else if (config.provider === 'local') {
            const isAvailable = await LocalLLMService.isAvailable();
            if (!isAvailable) throw new Error("Local model service (Ollama) is not running.");

            const prompt = params.messages.map((m: any) => `${m.role}: ${m.content}`).join('\n');
            const content = await LocalLLMService.generate(prompt, config.model);

            return { content, finish_reason: 'stop' };
        } else if (config.provider === 'openrouter') {
            const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${this.openrouterKey}`,
                    "Content-Type": "application/json",
                    "HTTP-Referer": "https://ai-tutor.example.com",
                    "X-Title": "AI Tutor Mastery"
                },
                body: JSON.stringify({
                    model: config.model,
                    messages: params.messages,
                })
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error?.message || "OpenRouter failed");
            }

            const data = await response.json();
            return {
                content: data.choices[0].message.content || "",
                finish_reason: this.normalizeFinishReason(data.choices[0].finish_reason, 'openrouter')
            };
        }
        throw new Error(`Unknown provider: ${config.provider}`);
    }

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
                const estimatedInputTokens = orchestrator.estimateTokens(currentMessages);

                // Filter out blacklisted models
                let activeSequence = modelSequence.filter(config => !rateLimitTracker.isBlacklisted(config.model));
                if (activeSequence.length === 0) {
                    rateLimitTracker.clearBlacklist();
                    activeSequence = [...modelSequence];
                }

                for (const config of activeSequence) {
                    if (config.tpmLimit && estimatedInputTokens > config.tpmLimit) continue;

                    try {
                        currentModelUsed = config.model;
                        currentProviderUsed = config.provider;

                        if (config.provider === 'google') {
                            const model = orchestrator.googleAI.getGenerativeModel({ model: config.model });
                            const contents = currentMessages.map((m: any) => ({
                                role: m.role === 'assistant' ? 'model' : 'user',
                                parts: [{ text: m.content }]
                            }));

                            const result = await model.generateContentStream({ contents });

                            for await (const chunk of result.stream) {
                                // 🛡️ Safe extraction: Google may return empty text in some chunks (e.g. safety blocks)
                                try {
                                    const text = chunk.text();
                                    if (text) {
                                        roundText += text;
                                        yield { choices: [{ delta: { content: text } }] };
                                    }
                                } catch (e) {
                                    console.warn("[LLMOrchestrator] Non-text chunk received from Google:", e);
                                }
                            }

                            const finalResponse = await result.response;
                            const googleReason = finalResponse.candidates?.[0]?.finishReason;
                            lastFinishReason = orchestrator.normalizeFinishReason(googleReason, 'google');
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
                                if (delta) {
                                    roundText += delta;
                                    yield chunk;
                                }
                                if (chunk.choices[0]?.finish_reason) {
                                    lastFinishReason = orchestrator.normalizeFinishReason(chunk.choices[0].finish_reason, 'groq');
                                }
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
                        } else if (config.provider === 'openrouter') {
                            const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                                method: "POST",
                                headers: {
                                    "Authorization": `Bearer ${orchestrator.openrouterKey}`,
                                    "Content-Type": "application/json",
                                    "HTTP-Referer": "https://ai-tutor.example.com",
                                    "X-Title": "AI Tutor Mastery"
                                },
                                body: JSON.stringify({
                                    model: config.model,
                                    messages: currentMessages,
                                    stream: true
                                })
                            });

                            if (!response.ok) {
                                const err = await response.json();
                                throw new Error(err.error?.message || "OpenRouter stream failed");
                            }

                            const reader = response.body?.getReader();
                            if (!reader) throw new Error("No reader available for OpenRouter stream");

                            const decoder = new TextDecoder();
                            let partBuffer = "";

                            while (true) {
                                const { done, value } = await reader.read();
                                if (done) break;

                                partBuffer += decoder.decode(value, { stream: true });
                                const lines = partBuffer.split("\n");
                                partBuffer = lines.pop() || "";

                                for (const line of lines) {
                                    const cleanedLine = line.replace(/^data: /, "").trim();
                                    if (!cleanedLine || cleanedLine === "[DONE]") continue;

                                    try {
                                        const json = JSON.parse(cleanedLine);
                                        const delta = json.choices[0]?.delta?.content || "";
                                        const reason = json.choices[0]?.finish_reason;

                                        if (delta) {
                                            roundText += delta;
                                            yield json;
                                        }
                                        if (reason) {
                                            lastFinishReason = orchestrator.normalizeFinishReason(reason, 'openrouter');
                                        }
                                    } catch (e) {
                                        // 🛡️ Error resilience: Log but don't crash on malformed stream chunks
                                        console.error("[LLMOrchestrator] Failed to parse OpenRouter stream chunk:", cleanedLine);
                                    }
                                }
                            }
                            successThisRound = true;
                            break;
                        }
                    } catch (error: any) {
                        // LAYER 7: SELF-HEALING FALLBACK
                        const errorMessage = error.message || 'Unknown error';
                        SecurityManager.logSelfHealing(config.provider, config.model, errorMessage);

                        const isRateLimit = error.message.includes('429') || error.message.includes('rate_limit');
                        if (isRateLimit) {
                            rateLimitTracker.blacklistModel(config.model, config.provider === 'groq' ? 300000 : 60000);
                        }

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

