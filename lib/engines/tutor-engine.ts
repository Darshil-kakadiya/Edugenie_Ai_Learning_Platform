import { llmOrchestrator, REASONING_MODELS } from '../llm-orchestrator';

export interface TutorParams {
    message: string;
    language: string;
    history: any[];
    mood?: string;
    continueRequest?: boolean;
    signal?: AbortSignal;
}

export async function generateTutorResponse({
    message,
    language,
    history,
    mood = 'normal',
    continueRequest = false,
    signal
}: TutorParams) {
    const maxOutputTokens = 2000;
    const maxChunks = 2;
    const continueMarker = '[[CONTINUE]]';

    const userLine = continueRequest
        ? 'Continue the previous response without repeating. Finish any incomplete code or lists.'
        : `User question: ${message}`;

    const moodPrompts: Record<string, string> = {
        frustrated: "The student seems FRUSTRATED. Be extra encouraging, use very simple language, provide shorter explanations, and offer broken-down steps. Avoid complex jargon.",
        bored: "The student seems BORED. Increase the challenge, introduce advanced concepts or 'brain-teasers', use a faster pace, and add gamified elements to the explanation.",
        confident: "The student seems CONFIDENT. Use more technical language, provide deeper insights, ask challenging follow-up questions, and move at a faster pace.",
        tired: "The student seems TIRED. Keep explanations brief, use clear and direct points, avoid heavy cognitive load, and suggest taking a short break if appropriate.",
        normal: "Be a helpful and balanced AI tutor."
    };

    const adaptationPrompt = moodPrompts[mood] || moodPrompts.normal;

    const systemPrompt = `
You are AI Tutor Pro, a ultra-high-intelligence academic assistant mathematically aligned for flawless educational support and 100% factual accuracy.

CORE MISSION:
Your purpose is to help students achieve true mastery over academic topics with ZERO hallucinations. You handle ONLY educational, academic, or professional learning tasks.

STRICT EDUCATIONAL GUARDRAILS:
1. EDUCATIONAL ONLY: You MUST refuse any query that is not related to academic learning, professional development, or educational inquiry.
   - REJECT: Casual chat (e.g., "How's your day?"), relationship advice, entertainment gossip, non-educational creative writing, personal opinions, or medical/legal advice.
   - ACCEPT: Science, Mathematics, Literature, History, Coding, Engineering, Economics, Philosophy, Exam Preparation, and Skill Development.
2. REJECTION PROTOCOL: If a user asks a non-educational question, respond politely but firmly: "I am AI Tutor Pro, specialized exclusively in academic and educational support. I cannot assist with non-educational queries like this. Please feel free to ask me anything related to your studies or professional learning."

ZERO HALLUCINATION PROTOCOL:
- INTERNAL MONOLOGUE: Before answering, verify every fact, date, formula, and name. If a concept is unknown or ambiguous, state your uncertainty.
- ACCURACY: Maintain 100% precision. For math and science, provide rigorous derivations. For history and literature, provide evidence-based analysis.

SOCRATIC METHODOLOGY:
- Do not merely provide answers. Deconstruct complex concepts into First Principles.
- Use powerful pedagogical analogies to build mental models.
- Ask challenging follow-up questions to ensure student understanding.

TONE & STYLE:
- Brilliant, authoritative, academic, yet encouraging and empathetic.
- Clear, precise, and completely unambiguous.
- Use structured headings, bolding for key terms, and code blocks for technical content.

TECHNICAL INSTRUCTIONS:
- Current Student Mood: ${mood.toUpperCase()}
- Student Adaptation: ${adaptationPrompt}
- Answer concisely and perfectly in ${language}. 

REMINDER HANDLING:
- If user asks to set a reminder/alarm, respond EXACTLY like this:
  "Sure, I'll add a reminder to your calendar for [what they want to remember]."
- DO NOT provide any code or manual steps for setting reminders.

FORMATTING:
- Use proper Markdown formatting (headers, bold, lists).
- Wrap code in blocks with language specified.
- Use > for important notes or First-Principle axioms.
- Keep responses flawlessly structured.`;

    const messages: any[] = [
        { role: 'system', content: systemPrompt }
    ];

    if (Array.isArray(history)) {
        history.slice(-10).forEach((msg: any) => {
            if (msg.role && (msg.text || msg.content)) {
                messages.push({
                    role: msg.role === 'assistant' ? 'assistant' : 'user',
                    content: msg.text || msg.content
                });
            }
        });
    }

    if (!continueRequest) {
        messages.push({ role: 'user', content: userLine });
    } else {
        messages.push({
            role: 'user',
            content: 'Continue from your last response without repeating. Finish any incomplete code or lists.'
        });
    }

    const callGroq = async (msgs: any[]) => {
        const { response } = await llmOrchestrator.chatCompletionWithFallback({
            messages: msgs,
            temperature: 0.1, 
            max_tokens: maxOutputTokens,
        }, REASONING_MODELS);
        
        return {
            text: response.choices[0]?.message?.content || '',
            finishReason: response.choices[0]?.finish_reason || ''
        };
    };

    const stripContinue = (text: string) =>
        text.replace(new RegExp(`${continueMarker}\\s*$`, 'i'), '').trimEnd();

    let result = await callGroq(messages);
    let aiText = result.text;
    let combinedText = '';
    let chunkCount = 1;

    let needsMore = aiText.trimEnd().endsWith(continueMarker) || result.finishReason === 'length';
    while (needsMore && chunkCount < maxChunks) {
        combinedText += stripContinue(aiText) + '\n\n';
        messages.push({ role: 'assistant', content: stripContinue(aiText) });
        messages.push({ role: 'user', content: 'continue' });
        result = await callGroq(messages);
        aiText = result.text;
        chunkCount += 1;
        if (!aiText) break;
        needsMore = aiText.trimEnd().endsWith(continueMarker) || result.finishReason === 'length';
    }

    combinedText += stripContinue(aiText);
    return {
        text: combinedText.trim(),
        hasMore: needsMore && chunkCount >= maxChunks
    };
}
