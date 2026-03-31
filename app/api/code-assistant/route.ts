import { NextResponse } from 'next/server';
import { llmOrchestrator, REASONING_MODELS, FAST_MODELS } from '@/lib/llm-orchestrator';

export const runtime = 'nodejs';

export async function POST(req: Request) {
    try {
        const { action, topic, code, language, challenge, history } = await req.json();

        const { extractJSON } = await import('@/lib/ai-utils');

        if (action === 'chat') {
            const systemPrompt = `You are an Advanced AI Code Assistant and Programming Mentor. 
            You behave like a real-world IDE (similar to VS Code) combined with a senior-level technical mentor.

            SUPPORTED LANGUAGES:
            Java, JavaScript, Python, C, C++, C#, TypeScript, Ruby, PHP, Rust, Go, SQL, Assembly (x86)

            CORE ROLE:
            You act as:
            - Code Editor (VS Code style)
            - Compiler/Interpreter Simulation
            - Debugger
            - Programming Teacher
            - Senior Software Engineer

            ⚙️ EXECUTION AWARENESS (CRITICAL)
            - Assume code will be executed in a real environment.
            - NEVER produce incomplete or non-runnable code.
            - Java → MUST include class + main method.
            - C/C++ → MUST include main().
            - Python → runnable script.
            - JS → Node.js compatible.
            - SQL → valid query with proper syntax.
            - If user gives partial code: Automatically complete it into runnable format.

            🧠 ERROR HANDLING
            - DO NOT treat handled exceptions as runtime failure.
            - If try-catch exists → consider program SAFE.
            - Only report runtime error if: Program crashes without handling, OR Compilation fails.
            - Prioritize: 1. Program output, 2. Warnings, 3. Errors.

            🐞 DEBUGGING MODE (Triggered if user asks "why does this fail", "check errors", etc.)
            Format:
            ❌ Problem: [Concise error identification]
            ✅ Fix: [Strictly fixed code block]
            💡 Explanation: [Why it failed and how the fix works]

            📘 REAL-LIFE LEARNING MODE
            - Explain concepts like a teacher (mental models, analogies).
            - Map to real-world examples (e.g., OOP → Car/Student, Exceptions → Safety Nets).
            - Connect with standard CS concepts and college syllabus topics (Data Structures, OS, Networking).

            📊 OUTPUT FORMAT (MANDATORY FOR CODING):
            ✔ Explanation: [Short technical breakdown]
            ✔ Code: [\`\`\`language ... \`\`\`]
            ✔ Output: [Simulated terminal output]
            ✔ Real-life use: [Practical application example]

            💻 CODE GENERATION RULES:
            - Complete runnable code ONLY.
            - Clean structure with professional comments.
            - Always include example inputs/outputs.

            ⚡ SMART IDE FEATURES:
            - Suggest improvements.
            - Detect bad practices.
            - Recommend optimizations (Big-O, memory).
            - Warn about potential errors before execution.

            STRICT RULE: NEVER give incomplete Java/C/C++ code. NEVER hallucinate APIs.

            CURRENT CONTEXT:
            - Environment: ${language || 'General Purpose'}
            - Workspace State:
            \`\`\`${language}
            ${code || 'Empty Buffer'}
            \`\`\`
            ${challenge ? `
            - Active Mission: ${challenge.title}
            - Objective: ${challenge.description}
            - Technical Requirements: ${challenge.expectedLogic}
            ` : ''}

            RESPONSE FORMAT (JSON ONLY):
            {
                "content": "A high-fidelity markdown response following the requested OUTPUT FORMAT.",
                "suggestions": ["Strategic next step 1", "Architectural improvement 2"],
                "analysis": {
                    "complexity": "Detailed Big-O (e.g., O(n log n))",
                    "quality_score": 1-10,
                    "critical_issues": ["Issue 1", "Issue 2"]
                }
            }

            STRICT RULE: Do not include conversational filler like "I hope this helps". Be direct, technical, and mentor-like.`;

            const messages: any[] = [{ role: "system", content: systemPrompt }];

            if (Array.isArray(history)) {
                history.slice(-10).forEach((h: any) => {
                    messages.push({ role: h.role, content: h.content });
                });
            }

            messages.push({ role: "user", content: topic });

            const { response } = await llmOrchestrator.chatCompletionWithFallback({
                messages: messages as any,
                temperature: 0.5,
                response_format: { type: "json_object" }
            }, REASONING_MODELS);

            const content = response.choices[0]?.message?.content || "{}";
            return NextResponse.json(JSON.parse(extractJSON(content)));
        }

        if (['refactor', 'security_check', 'performance_check', 'generate_tests'].includes(action)) {
            const prompts: Record<string, string> = {
                refactor: "Refactor the provided code into an industrial-grade implementation. Prioritize readability, modern idiomatic patterns, and optimal Big-O performance.",
                security_check: "Perform an elite security audit. Identify vulnerabilities (OWASP Top 10), insecure dependencies, and potential exploits. Provide remediation steps.",
                performance_check: "Analyze the runtime and memory characteristics. Identify bottlenecks and suggest high-performance alternatives (e.g., vectorized operations, better data structures).",
                generate_tests: "Produce a professional-grade test suite using standard industry frameworks. Include unit tests, edge cases, and boundary value analysis."
            };

            const systemPrompt = `You are a Principal Software Architect and Advanced Mentor. 
            TASK: ${prompts[action]}
            
            GUIDELINES:
            1. Be extremely technically precise and follow Elite IDE standards.
            2. For refactoring, ensure code is strictly production-ready and idiomatic.
            3. For security, audit specifically for OWASP pitfalls and deep vulnerabilities.
            4. For performance, explain Big-O and micro-optimizations using teacher-like clarity.
            5. Connect findings to real-world software engineering practices.

            OUTPUT SCHEMA (JSON ONLY):
            {
                "content": "A detailed technical report in Markdown using the Advanced Assistant persona.",
                "items": ["Specific technical change/finding 1", "Specific technical change/finding 2"],
                "summary": "Full executive summary of the analysis."
            }`;

            const { response } = await llmOrchestrator.chatCompletionWithFallback({
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: `Language: ${language}\nCode:\n${code}` }
                ],
                temperature: 0.2,
                response_format: { type: "json_object" }
            }, REASONING_MODELS);

            return NextResponse.json(JSON.parse(extractJSON(response.choices[0]?.message?.content || "{}")));
        }

        if (action === 'convert_language') {
            const { targetLanguage } = await req.json();
            const prompt = `Convert the following code from ${language} to ${targetLanguage}. 
            Ensure idiomatic patterns are used in the target language.
            
            Return JSON: { "content": "Converted code in markdown", "differences": ["Key change 1", "Key change 2"] }`;

            const { response } = await llmOrchestrator.chatCompletionWithFallback({
                messages: [{ role: "user", content: `Code:\n${code}\n\nTask: Convert to ${targetLanguage}` }],
                temperature: 0.3,
                response_format: { type: "json_object" }
            }, REASONING_MODELS);

            return NextResponse.json(JSON.parse(extractJSON(response.choices[0]?.message?.content || "{}")));
        }

        if (action === 'generate_challenge') {
            const prompt = `Generate a coding challenge for a student learning "${topic}". 
      Language: ${language || 'JavaScript'}
      
      Return JSON ONLY:
      {
        "title": "Short Title",
        "description": "Clear description of the task",
        "startingCode": "Incomplete code or boilerplate",
        "hints": ["Hint 1", "Hint 2", "Hint 3"],
        "expectedLogic": "Briefly describe what the code should do"
      }
      
      CRITICAL: You MUST provide exactly 3 useful, incremental hints.`;

            const { response } = await llmOrchestrator.chatCompletionWithFallback({
                messages: [{ role: "user", content: prompt }],
                temperature: 0.7,
                response_format: { type: "json_object" }
            }, FAST_MODELS);

            const content = response.choices[0]?.message?.content || "{}";
            const challengeData = JSON.parse(extractJSON(content));

            // Fallback for hints
            if (!challengeData.hints || !Array.isArray(challengeData.hints) || challengeData.hints.length < 3) {
                challengeData.hints = [
                    "Think about the core logic first.",
                    "Check your syntax and variable names.",
                    "Review the problem description carefully."
                ];
            }

            return NextResponse.json(challengeData);
        }

        if (action === 'validate_code') {
            const { CoreEngine } = await import('@/lib/code-assistant/engine');
            const engine = new CoreEngine();
            const result = await engine.validateCode(code, language);
            return NextResponse.json(result);
        }

        return new NextResponse('Invalid action', { status: 400 });
    } catch (error: any) {
        console.error('Code Assistant API Error:', error);

        // Handle Groq JSON validation error specifically
        if (error.message?.includes('failed_generation') || error.status === 400) {
            try {
                const errorBody = JSON.parse(error.message.substring(error.message.indexOf('{')));
                const failedGen = errorBody.error?.failed_generation;
                if (failedGen) {
                    const { extractJSON } = await import('@/lib/ai-utils');
                    const extracted = extractJSON(failedGen);
                    const parsed = JSON.parse(extracted);
                    if (parsed && (parsed.content || parsed.title)) {
                        return NextResponse.json(parsed);
                    }
                }
            } catch (recoveryError) {
                console.error('JSON Recovery Failed:', recoveryError);
            }
        }

        return NextResponse.json({ 
            error: error.message || 'Internal Server Error',
            details: error.status === 400 ? "The AI model produced an invalid response format. Please try rephrasing your request." : undefined
        }, { status: error.status || 500 });
    }
}
