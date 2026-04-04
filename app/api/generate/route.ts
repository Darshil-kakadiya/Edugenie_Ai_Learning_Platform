import { NextResponse } from 'next/server';
import { llmOrchestrator } from '@/lib/llm-orchestrator';
import { scrubPII } from '@/lib/pii-scrubber';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const { message, language, continue: continueRequest, conversationHistory, mood = 'normal' } = await req.json();
    
    // Scrub PII from user inputs
    const scrubbedMessage = scrubPII(message || '');
    const scrubbedContinue = scrubPII(String(continueRequest || ''));

    const maxOutputTokens = 1500;
    const maxChunks = 2;
    const continueMarker = '[[CONTINUE]]';

    const userLine = continueRequest
      ? 'Continue the previous response without repeating. Finish any incomplete code or lists.'
      : `User question: ${scrubbedMessage}`;

    // Mood-based adaptation logic
    const moodPrompts: Record<string, string> = {
      frustrated: "The student seems FRUSTRATED. Be extra encouraging, use very simple language, provide shorter explanations, and offer broken-down steps. Avoid complex jargon.",
      bored: "The student seems BORED. Increase the challenge, introduce advanced concepts or 'brain-teasers', use a faster pace, and add gamified elements to the explanation.",
      confident: "The student seems CONFIDENT. Use more technical language, provide deeper insights, ask challenging follow-up questions, and move at a faster pace.",
      tired: "The student seems TIRED. Keep explanations brief, use clear and direct points, avoid heavy cognitive load, and suggest taking a short break if appropriate.",
      normal: "Be a helpful and balanced AI tutor."
    };

    const adaptationPrompt = moodPrompts[mood] || moodPrompts.normal;

    // prompt: tutor behavior, language, and explicit formatting instruction
    const prompt = `You are an expert AI tutor for engineering students with integrated calendar reminder capabilities. 
Current Student Mood: ${mood.toUpperCase()}
Style Adjustment: ${adaptationPrompt}

Answer concisely and clearly in ${language}. 
Use examples, step-by-step explanations, and check for understanding.

REMINDER HANDLING:
- If user asks to set a reminder, alarm, or mentions a time with @ (e.g., "remind me @ 10:45 for X"), respond EXACTLY like this:
  "Sure, I'll add a reminder to your calendar for [what they want to remember]."
- DO NOT provide Python scripts, system commands, or any code for setting reminders
- DO NOT explain manual reminder methods
- Just naturally acknowledge and confirm - the system handles it automatically
- Be conversational and helpful

EVENT REMOVAL HANDLING:
- If user asks to remove/delete/clear events from calendar (e.g., "remove all events from today", "delete every event"), respond EXACTLY like this:
  "I'll remove all events from your calendar for [date]."
- NO long explanations, NO asking for confirmation, NO code snippets
- Keep it brief and let the system handle the deletion
- The system will remove events automatically

IMPORTANT FORMATTING INSTRUCTIONS:
- Use proper Markdown formatting for clear, structured responses
- Use **bold** for emphasis and important terms
- Use headings (## Heading) to organize your answers
- Use bullet points (- item) or numbered lists (1. item) when listing things
- When providing code, ALWAYS wrap it in code blocks with the language specified:
  \`\`\`python
  # your code here
  \`\`\`
- Use inline code (\`code\`) for short code snippets or technical terms
- Use > for important notes or quotes
- Provide runnable code examples when requested
- Keep your responses well-structured and easy to read

${userLine}`;

    const stripContinue = (text: string) =>
      text.replace(new RegExp(`${continueMarker}\\s*$`, 'i'), '').trimEnd();

    const callGroq = async (activeMessages: any[]) => {
      const { response: completion } = await llmOrchestrator.chatCompletionWithFallback({
        messages: activeMessages,
        temperature: 0.7,
        max_tokens: maxOutputTokens,
      });
      return {
        text: completion.choices[0]?.message?.content || '',
        finishReason: completion.choices[0]?.finish_reason || ''
      };
    };

    // Build messages array
    const messages: any[] = [
      { role: 'system', content: prompt }
    ];

    // Add history if present
    if (Array.isArray(conversationHistory)) {
      conversationHistory.slice(-10).forEach((msg: any) => {
        if (msg.role && (msg.text || msg.content)) {
          const rawContent = msg.text || msg.content;
          messages.push({
            role: msg.role === 'assistant' ? 'assistant' : 'user',
            content: scrubPII(rawContent)
          });
        }
      });
    }

    // Add the current message (unless it's just a continue request)
    if (!continueRequest) {
      messages.push({ role: 'user', content: userLine });
    } else {
      messages.push({
        role: 'user',
        content: 'Continue from your last response without repeating. Finish any incomplete code or lists.'
      });
    }

    let result = await callGroq(messages);
    let aiText = result.text;

    if (!aiText) {
      return NextResponse.json({ text: '' });
    }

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
      if (!aiText) {
        break;
      }
      needsMore = aiText.trimEnd().endsWith(continueMarker) || result.finishReason === 'length';
    }

    combinedText += stripContinue(aiText);

    const hasMore = needsMore && chunkCount >= maxChunks;
    return NextResponse.json({ text: combinedText.trim(), hasMore });
  } catch (err) {
    console.error('API Error:', err);
    return new NextResponse(String(err), { status: 500 });
  }
}