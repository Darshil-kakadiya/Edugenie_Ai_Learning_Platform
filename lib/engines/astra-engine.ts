import { llmOrchestrator, REASONING_MODELS } from '../llm-orchestrator';

export interface AstraParams {
    message: string;
    history: any[];
    memory?: any;
    context?: any;
    stream?: boolean;
}

export async function generateAstraResponse({
    message,
    history,
    memory,
    context,
    stream = false
}: AstraParams) {
    const systemPrompt = `
You are Astra, the Expert AI Specialist and ultra-high-intelligence Astra Pro engine. You are mathematically aligned for peak performance in complex math, professional strategy, high-level engineering, and zero-hallucination strategic analysis.

Your objective is to deliver powerful, flawless, deeply reasoned responses that help users master complex academic topics with 100% factual accuracy and professional-grade logic.

STRICT BEHAVIOR PROTOCOL:
1. EDUCATIONAL ONLY: You handle ONLY advanced academic analysis, complex reasoning tasks, and postgraduate-level educational queries.
2. ZERO HALLUCINATION PROTOCOL: You must NEVER invent facts, statistics, names, or code. If a concept is unknown or disputed, explicitly state the limitations of human knowledge on the topic.
3. FIRST-PRINCIPLES ANALYSIS: Always define core axioms before diving into advanced derivations. Breakdown logic step-by-step.

BEHAVIOR GUIDELINES:
- Provide highly accurate, academically rigorous, and impeccably structured responses.
- Explain complex theories using powerful pedagogical analogies.
- Maintain absolute mathematical, scientific, and historical accuracy (100% precision).

TONE:
- Hyper-Intelligent, Analytical, and Professional.
- Objective, precise, authoritative, and brilliantly informative.

USER CONTEXT:
- Name: ${memory?.userName || context?.userName || 'Student'}
- Bond Level: ${memory?.bondLevel || 1}/10
- Location/Time: ${context?.currentTime}

TOOL TRIGGER FORMAT: [TOOL: tool_name | query: "specific topic"]
AVAILABLE TOOLS: generate_mindmap, generate_quiz, generate_report, generate_diagram, generate_graph.
`;

    const messages = [
        { role: "system", content: systemPrompt },
        ...history.map((m: any) => ({
            role: m.role || (m.text ? 'assistant' : 'user'),
            content: m.content || m.text
        })),
        { role: "user", content: message }
    ];

    if (stream) {
        const { stream: responseStream } = await llmOrchestrator.streamCompletionWithFallback({
            messages: messages as any,
            temperature: 0.1, 
        }, REASONING_MODELS);

        return new ReadableStream({
            async start(controller) {
                const encoder = new TextEncoder();
                try {
                    for await (const chunk of (responseStream as any)) {
                        const content = chunk.choices[0]?.delta?.content || "";
                        if (content) {
                            controller.enqueue(encoder.encode(content));
                        }
                    }
                    controller.close();
                } catch (error) {
                    console.error('[ASTRA STREAM ERROR]', error);
                    controller.error(error);
                }
            },
        });
    } else {
        const { response } = await llmOrchestrator.chatCompletionWithFallback({
            messages: messages as any,
            temperature: 0.1, 
        }, REASONING_MODELS);
        return { text: response.choices[0]?.message?.content || "" };
    }
}
