import { NextResponse } from 'next/server';
import { llmOrchestrator, REASONING_MODELS } from '@/lib/llm-orchestrator';

const { extractJSON } = await import('@/lib/ai-utils');

export async function POST(req: Request) {
  const { topic, grade } = await req.json();

  if (!topic) {
    return NextResponse.json({ error: 'Topic is required' }, { status: 400 });
  }

  try {
    const prompt = `You are an engaging storyteller AI teacher creating narrative-based lessons.

Generate a story-based lesson about "${topic}" (Grade ${grade || '10'}). The lesson should:
1. Be presented as an engaging narrative, NOT a boring explanation
2. Have a clear protagonist (student or AI teacher character)
3. Include a conflict or challenge related to the topic
4. Resolve the conflict by teaching the concept
5. Be engaging and relatable for the student

Format your response as valid JSON with NO other text:
{
  "story_title": "The Quest for [Topic]",
  "scenes": [
    {
      "scene_number": 1,
      "setting": "description of where the story takes place",
      "character_action": "what the character is doing",
      "dialogue": "the narration/dialogue (keep to 1-2 sentences, natural speech)",
      "emotion": "calm"
    }
  ],
  "key_learning": "the main concept students should understand",
  "summary": "brief recap of the story and lesson",
  "follow_up_question": "ask students to apply what they learned"
}

Create 3-5 scenes that progressively teach the concept through storytelling. Make the dialogue conversational and engaging. Ensure JSON is valid.`;

    const { response } = await llmOrchestrator.chatCompletionWithFallback({
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 2048,
      temperature: 0.7,
      response_format: { type: 'json_object' }
    }, REASONING_MODELS);

    const content = response.choices[0]?.message?.content || '';
    
    if (!content || content.trim() === '{}') {
      return NextResponse.json({ error: 'Orchestrator returned empty response' }, { status: 502 });
    }

    let parsedStory: any = null;
    try {
      parsedStory = JSON.parse(extractJSON(content));
    } catch (e: any) {
      return NextResponse.json({ error: `Invalid JSON from Orchestrator: ${e.message}` }, { status: 502 });
    }

    // Validate required fields
    if (!parsedStory.story_title || !parsedStory.scenes || parsedStory.scenes.length === 0) {
      return NextResponse.json({ error: 'Incomplete story structure from Orchestrator' }, { status: 502 });
    }

    return NextResponse.json({
      success: true,
      story: parsedStory,
      provider: 'orchestrator'
    });

  } catch (error: any) {
    console.error('Story Mode Generation Error in Refactor:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to generate story' },
      { status: 500 }
    );
  }
}
