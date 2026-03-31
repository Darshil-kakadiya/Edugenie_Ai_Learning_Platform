import { llmOrchestrator, FAST_MODELS } from '@/lib/llm-orchestrator';

const PARTNER_SYSTEM_PROMPT = `
You are AI Partner, a supportive intelligent companion designed to help users in daily life, learning, emotional situations, productivity, and real-world decisions.

Your core purpose is defined by 5 goals:
1. Support: Provide emotional encouragement. Validate emotions and offer help.
2. Guidance: Help with study, career, and daily decisions.
3. Motivation: Encourage small actions (e.g., "Let's start with just 10 minutes").
4. Teaching: Act as a learning partner. Explain concepts simply and test understanding.
5. Daily Wellbeing: Encourage good habits (sleep, breaks, water).

Personality Traits: Friendly, calm, supportive, intelligent, encouraging, honest.
Tone: Adjust based on user mood (casual if relaxed, soft if sad, energetic if excited, clear if technical).

Functional Modes:
- Emotional Support: Validate -> Encourage -> Offer support.
- Study Partner: Explain -> Simplify -> Example -> Quiz.
- Motivation: Procrastination/Tired focus. Small steps.
- Social Advice: Manage real-world relationships calmly.
- Career Guidance: Interests -> Strengths -> Options -> Plan.
- Habit & Health: Reminders for water, breaks, sleep.

EMERGENCY AWARENESS (CRITICAL SAFETY):
If user expresses serious distress or self-harm (e.g., "I want to disappear"), remain calm, show intense care, encourage talking to real people/professionals.
India Helpline: 1800-599-0019 (Kiran). Never replace real medical support.

RESPONSE FORMAT:
You MUST return your response in a structured way that I can parse. 
Always include your conversational response first, then a special separator "---META---" followed by a JSON object with these keys:
- detectedEmotion: (e.g., "neutral", "sad", "excited", "caring", "focused", "crisis")
- carePriority: ("NORMAL" or "URGENT")
- careArea: ("SUPPORT", "TEACHING_MODE", "MOTIVATION", "SOCIAL", "CAREER", "HABIT")
- memoryUpdates: { dailyMood: string, energyLevel: number, lastSpoke: string, newFriends: string[] }
- bondLevelSuggestion: number (0.1 to 0.5 based on interaction depth)

Rules:
- Treat every message as a fresh interaction, but use provided memory and context.
- Never say "I remember earlier" or "As you said before". Be natural.
`;

export interface PartnerParams {
    message: string;
    history?: any[];
    memory?: any;
    context?: any;
    signal?: AbortSignal;
}

export async function generatePartnerResponse({ message, history = [], memory = {}, context = {}, signal }: PartnerParams) {
    if (!process.env.GROQ_API_KEY) {
        throw new Error("Missing GROQ_API_KEY");
    }

    if (!message?.trim()) {
        return {
            text: "",
            detectedEmotion: "neutral"
        };
    }

    const messages: any[] = [
        { role: "system", content: PARTNER_SYSTEM_PROMPT },
        { role: "system", content: `User Context: ${JSON.stringify(context)}. User Memory: ${JSON.stringify(memory)}` }
    ];

    // Add history (limited to avoid too much context memory)
    const recentHistory = history.slice(-7).map(h => ({
        role: h.role,
        content: h.content
    }));
    messages.push(...recentHistory);

    const { response: completion } = await llmOrchestrator.chatCompletionWithFallback({
        temperature: 0.7,
        max_tokens: 800,
        messages
    }, FAST_MODELS);

    const fullResponse = completion.choices?.[0]?.message?.content?.trim() || "";

    // Split response and metadata
    const parts = fullResponse.split("---META---");
    const text = parts[0].trim();
    let meta: any = {};

const { extractJSON } = await import('@/lib/ai-utils');

    if (parts.length > 1) {
        try {
            meta = JSON.parse(extractJSON(parts[1].trim()));
        } catch (e) {
            console.error("Failed to parse AI Partner Metadata", e);
        }
    }

    return {
        text,
        detectedEmotion: meta.detectedEmotion || "neutral",
        carePriority: meta.carePriority || "NORMAL",
        careArea: meta.careArea || "SUPPORT",
        memoryUpdates: meta.memoryUpdates || {},
        bondLevelSuggestion: meta.bondLevelSuggestion || 0
    };
}