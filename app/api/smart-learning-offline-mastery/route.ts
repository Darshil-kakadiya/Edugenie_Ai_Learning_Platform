import { llmOrchestrator, REASONING_MODELS } from '@/lib/llm-orchestrator';

export async function POST(request: Request) {
  try {
    const { topic, difficulty = 'medium' } = await request.json();

    if (!topic) {
      return Response.json({ error: 'Topic is required' }, { status: 400 });
    }

    const prompt = `You are an expert educator. Generate comprehensive learning materials for the following topic:
Topic: ${topic}
Difficulty: ${difficulty}

Please provide:
1. Detailed, high-quality notes (in Markdown format).
2. A quiz with 5-7 questions to test mastery.

Format the response EXACTLY as a JSON object:
{
  "topic": "${topic}",
  "notes": "Markdown formatted notes here...",
  "quiz": {
    "title": "Quiz on ${topic}",
    "questions": [
      {
        "id": 1,
        "question": "Question text?",
        "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
        "correctAnswer": "A",
        "explanation": "Why A is correct"
      }
    ]
  }
}

Ensure the notes are thorough and well-structured. The quiz should require critical thinking based on the notes.`;

    const { response } = await llmOrchestrator.chatCompletionWithFallback({
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' }
    }, REASONING_MODELS);

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error('No content returned from AI');
    }

    const { extractJSON } = await import('@/lib/ai-utils');
    const data = JSON.parse(extractJSON(content));
    return Response.json(data);

  } catch (error: any) {
    console.error('Offline Mastery API Error in Refactor:', error);
    return Response.json(
      { error: 'Failed to generate offline content: ' + error.message },
      { status: 500 }
    );
  }
}
