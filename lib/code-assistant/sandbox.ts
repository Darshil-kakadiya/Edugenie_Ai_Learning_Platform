import { ValidationResult, SandboxOptions } from './types';
import { llmOrchestrator, FAST_MODELS } from '../llm-orchestrator';

export async function runInSandbox(
    code: string,
    language: string,
    options?: SandboxOptions
): Promise<ValidationResult> {
    const timeout = options?.timeout || 3000;

    if (['javascript', 'typescript'].includes(language)) {
        return runJS(code, timeout);
    }

    if (language === 'python') {
        return runPython(code, timeout);
    }

    // Fallback to AI for others
    return runAISimulation(code, language);
}

async function runJS(code: string, timeout: number): Promise<ValidationResult> {
    try {
        const vm = await import('vm');
        const outputs: string[] = [];
        const sandbox: any = {
            console: {
                log: (...args: any[]) => outputs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' '))
            }
        };
        vm.createContext(sandbox);
        const script = new vm.Script(code, { filename: 'usercode.js' });
        script.runInContext(sandbox, { timeout });

        return {
            isCorrect: true,
            error: null,
            output: outputs.join('\n'),
            suggestions: [],
            classification: {
                type: 'runtime',
                confidence: 100,
                source: 'interpreter'
            }
        };
    } catch (err: any) {
        return {
            isCorrect: false,
            error: err.message,
            output: '',
            suggestions: [],
            classification: {
                type: 'runtime',
                confidence: 100,
                source: 'interpreter'
            }
        };
    }
}

async function runPython(code: string, timeout: number): Promise<ValidationResult> {
    const { spawnSync } = await import('child_process');
    try {
        const result = spawnSync('python', ['-c', code], {
            timeout,
            encoding: 'utf-8'
        });

        // Detect EOFError (input() called in non-interactive environment)
        if (result.stderr && (result.stderr.includes('EOFError') || result.stderr.includes('EOF when reading a line'))) {
            return runAISimulation(code, 'python');
        }

        if (result.error) {
            if ((result.error as any).code === 'ETIMEDOUT') {
                return {
                    isCorrect: false,
                    error: "Execution Timeout: Code took too long to run (Infinite loop?)",
                    output: '',
                    suggestions: ["Check for potential infinite loops."],
                    classification: { type: 'runtime', confidence: 100, source: 'interpreter' }
                };
            }
            throw result.error;
        }

        const isCorrect = result.status === 0;
        return {
            isCorrect,
            error: isCorrect ? null : result.stderr,
            output: result.stdout,
            suggestions: [],
            classification: {
                type: 'runtime',
                confidence: 100,
                source: 'interpreter'
            }
        };
    } catch (err: any) {
        return {
            isCorrect: false,
            error: err.message,
            output: '',
            suggestions: [],
            classification: {
                type: 'runtime',
                confidence: 100,
                source: 'interpreter'
            }
        };
    }
}

async function runAISimulation(code: string, language: string): Promise<ValidationResult> {
    const prompt = `Act as an Advanced Code Execution Sandbox and Senior IDE. 
    Simulate the execution of the following ${language} code with industrial-grade precision.
    
    ⚙️ EXECUTION AWARENESS:
    - If code contains interactive input (like Python's input() or Node's readline), simulate realistic user interaction.
    - Prefix simulated user inputs with "[Simulated Input: ...]" and show the resulting output.
    - If code is partial, complete the logic contextually and simulate the execution.
    
    🧠 ERROR HANDLING RULES:
    - DO NOT treat handled exceptions as runtime failure.
    - If try-catch (or equivalent) exists → consider program SAFE if the error is caught.
    - Only report runtime error if the program crashes without handling or if there's a fatal syntax/compilation error.
    
    OUTPUT REQUIREMENTS:
    - Provide the exact simulated terminal output.
    - If an error occurs, identify it precisely using the standard compiler/interpreter format.
    - Suggest strategic optimizations (Big-O) or professional best practices.
    
    Code:
    \`\`\`${language}
    ${code}
    \`\`\`

    Return JSON ONLY:
    {
        "isCorrect": boolean,
        "error": "Detailed explanation if incorrect, else null",
        "output": "Simulated terminal output including inputs and results",
        "suggestions": ["Strategic optimization 1", "Best practice 2"],
        "classification": { 
            "type": "runtime", 
            "confidence": 95, 
            "source": "ai_engine_v3" 
        }
    }`;

    const { response } = await llmOrchestrator.chatCompletionWithFallback({
        messages: [{ role: "user", content: prompt }],
        temperature: 0.1,
        response_format: { type: "json_object" }
    }, FAST_MODELS);

    const { extractJSON } = await import('../ai-utils');
    return JSON.parse(extractJSON(response.choices[0]?.message?.content || "{}"));
}
