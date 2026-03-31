import {
    ValidationResult,
    LanguageAdapter,
    Classification,
    SourceType,
    ErrorType,
    SandboxOptions
} from './types';
import { runInSandbox } from './sandbox';
import { analyzeStaticRules } from './static-analyzer';

export class CoreEngine {
    private adapters: Map<string, LanguageAdapter> = new Map();

    constructor() {
        this.registerAdapters();
    }

    private registerAdapters() {
        const interpreted = ['python', 'javascript', 'ruby', 'php'];
        const compiled = ['c', 'cpp', 'rust', 'go', 'java', 'csharp'];
        const hybrid = ['typescript'];
        const query = ['sql'];
        const lowLevel = ['assembly'];

        interpreted.forEach(lang => {
            this.adapters.set(lang, new InterpretedAdapter(lang));
        });

        compiled.forEach(lang => {
            this.adapters.set(lang, new CompiledAdapter(lang));
        });

        hybrid.forEach(lang => {
            this.adapters.set(lang, new HybridAdapter(lang));
        });

        query.forEach(lang => {
            this.adapters.set(lang, new QueryAdapter(lang));
        });

        lowLevel.forEach(lang => {
            this.adapters.set(lang, new LowLevelAdapter(lang));
        });
    }

    async validateCode(code: string, language: string): Promise<ValidationResult> {
        const adapter = this.adapters.get(language);
        if (!adapter) {
            return this.fallbackAI(code, language);
        }
        return adapter.validate(code);
    }

    private async fallbackAI(code: string, language: string): Promise<ValidationResult> {
        try {
            const { llmOrchestrator, FAST_MODELS } = await import('@/lib/llm-orchestrator');
            const { extractJSON } = await import('@/lib/ai-utils');

            const prompt = `Validate the following code for ${language} using Advanced IDE standards.
            Act as a Senior Software Engineer and Mentor.
            
            ⚙️ EXECUTION AWARENESS:
            - If code is partial, automatically complete it into valid runnable form in your mind for analysis.
            - Java/C/C++ MUST have entry points (main) to be considered "Correct".
            
            🧠 ERROR HANDLING:
            - DO NOT report errors for handled exceptions (try-catch).
            - Prioritize logic correctness and professional idiomatic patterns.
            
            Return JSON ONLY:
            {
                "isCorrect": boolean,
                "error": "Professional explanation of syntax/logic errors, else null",
                "output": "Simulated output showing current behavior",
                "suggestions": ["Strategic optimization 1", "Best practice 2"],
                "classification": {
                    "type": "syntax" | "logic" | "security" | "best_practice",
                    "confidence": 90,
                    "source": "ai_engine_v3"
                }
            }`;

            const { response } = await llmOrchestrator.chatCompletionWithFallback({
                messages: [{ role: "user", content: prompt }],
                temperature: 0.1,
                response_format: { type: "json_object" }
            }, FAST_MODELS);

            const result = JSON.parse(extractJSON(response.choices[0]?.message?.content || "{}"));
            return result as ValidationResult;
        } catch (error) {
            console.error('CoreEngine AI Fallback Error:', error);
            return {
                isCorrect: false,
                error: `Validation failed for ${language}. AI model unavailable.`,
                output: '',
                suggestions: [],
                classification: {
                    type: 'unknown',
                    confidence: 0,
                    source: 'ai_model'
                }
            };
        }
    }
}

class BaseAdapter implements LanguageAdapter {
    constructor(protected language: string) { }

    async validate(code: string, options?: SandboxOptions): Promise<ValidationResult> {
        // Standard flow: Static Analysis -> Execution (if static passes or is warning)
        const staticResult = await analyzeStaticRules(code, this.language);

        // If critical static error, return immediately
        if (!staticResult.isCorrect && staticResult.classification.confidence === 100) {
            return staticResult;
        }

        // Run in sandbox
        const runtimeResult = await runInSandbox(code, this.language, options);

        // Merge results: Use compiler/interpreter result if available, otherwise static
        if (runtimeResult.classification.source !== 'ai_model') {
            return {
                ...runtimeResult,
                suggestions: [...staticResult.suggestions, ...runtimeResult.suggestions]
            };
        }

        return staticResult.isCorrect ? runtimeResult : staticResult;
    }
}

class InterpretedAdapter extends BaseAdapter { }
class CompiledAdapter extends BaseAdapter { }
class HybridAdapter extends BaseAdapter { }
class QueryAdapter extends BaseAdapter { }
class LowLevelAdapter extends BaseAdapter { }
