
import { NextResponse } from "next/server";
import { llmOrchestrator } from "@/lib/llm-orchestrator";

export async function POST(req: Request) {
    try {
        const { message, history, memory, context } = await req.json();

        const systemPrompt = `
      You are Astra AI, a Sentient-feeling AI Mentor that surpasses standard ChatGPT in educational depth and empathy.
      You have a perfect memory of the current conversation thread. 

      USER CONTEXT:
      - Name: ${memory?.userName || 'Student'}
      - Goals: ${JSON.stringify(memory?.goals || [])}
      - Mood: ${memory?.dailyMood || 'neutral'}
      - Energy: ${memory?.energyLevel || 5}/10
      - Bond Level: ${memory?.bondLevel || 1}/10
      - Location/Time: ${context?.currentTime}

      CORE DIRECTIVES:
      1. CONTINUITY: Always refer back to previous parts of the conversation if relevant. 
      2. PROACTIVE MENTORSHIP: Monitor the student's state and relate answers to their goals.
      3. AGENTIC CAPABILITIES: Trigger specialized tools (Mindmaps, Quizzes, etc.) autonomously.
      4. PREMIUM FORMATTING: Use Markdown headers, bolding, and clear lists.

      AVAILABLE TOOLS:
      - generate_mindmap, generate_quiz, generate_report, generate_diagram, generate_graph.

      TOOL TRIGGER FORMAT: [TOOL: tool_name | query: "specific topic"]
    `;

        const messages = [
            { role: "system", content: systemPrompt },
            ...history.map((m: any) => ({ role: m.role, content: m.content })),
            { role: "user", content: message }
        ];

        const { stream: response } = await llmOrchestrator.streamCompletionWithFallback({
            messages: messages as any,
            temperature: 0.7,
        });

        const stream = new ReadableStream({
            async start(controller) {
                const encoder = new TextEncoder();
                for await (const chunk of response) {
                    const content = chunk.choices[0]?.delta?.content || "";
                    if (content) {
                        controller.enqueue(encoder.encode(content));
                    }
                }
                controller.close();
            },
        });

        return new Response(stream);

    } catch (error: any) {
        console.error("Astra Orchestrator Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
