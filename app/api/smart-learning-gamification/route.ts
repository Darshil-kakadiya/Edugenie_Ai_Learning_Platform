import { llmOrchestrator, FAST_MODELS } from '@/lib/llm-orchestrator';
import { createClient } from '@supabase/supabase-js';

const { extractJSON } = await import('@/lib/ai-utils');
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// ============================================
// GAMIFICATION & INTERACTIVE LEARNING FEATURES
// ============================================

// 1. GAME BOSS LEVELS - Creates escalating difficulty boss problems
async function generateBossProblem(
  chapterName: string,
  previousScores: number[],
  difficultyLevel: number
) {
  const averageScore = previousScores.length > 0
    ? (previousScores.reduce((a, b) => a + b) / previousScores.length)
    : 50;

  const difficulty = difficultyLevel > 7 ? 'extremely difficult' :
    difficultyLevel > 5 ? 'challenging' : 'moderate';

  const prompt = `You are creating a BOSS PROBLEM for the chapter: "${chapterName}". 
  
This is a ${difficulty} final challenge question that combines multiple concepts from this chapter.
Student's average score: ${averageScore.toFixed(1)}%

Create a boss-level problem that:
1. Combines 2-3 concepts from the chapter
2. Is ${difficulty} but solvable with effort
3. Has real-world application
4. Requires critical thinking
5. Tests understanding, not just recall

Respond in JSON format:
{
  "bossName": "Name of the boss challenge",
  "difficultyLevel": "${difficulty}",
  "problem": "The actual challenging question",
  "hint": "A subtle hint if stuck",
  "expectedSolution": "How to solve it step by step",
  "rewards": {"xp": number, "badge": "Badge name"},
  "timeEstimate": "minutes to solve",
  "targetScore": "85%"
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    response_format: { type: 'json_object' }
  }, FAST_MODELS);

  try {
    const content = response.choices[0]?.message?.content;
    if (!content || content.trim() === '{}' || content.trim() === '') {
      console.warn('Empty response from Orchestrator for boss problem');
      return { error: 'Boss problem generation returned empty. Please try again.' };
    }
    const parsed = JSON.parse(extractJSON(content));
    if (!parsed.problem || !parsed.bossName) {
      console.warn('Incomplete boss problem response:', parsed);
      return { error: 'Generated boss problem was incomplete. Please try again.' };
    }
    return parsed;
  } catch (e: any) {
    console.error('Boss problem generation error:', e);
    return { error: `Boss problem generation failed: ${e.message || 'JSON parse error'}. Try again.` };
  }
}

// 2. AI DEBATE PARTNER - Argues with student to improve critical thinking
async function generateDebateChallenge(
  topic: string,
  studentPosition: string,
  debateStyle: 'aggressive' | 'constructive' | 'socratic'
) {
  const styleDescriptions = {
    aggressive: 'Strongly challenge the student with counterarguments and evidence.',
    constructive: 'Ask thoughtful questions to help them strengthen their position.',
    socratic: 'Ask probing questions that make them think deeper about assumptions.'
  };

  const prompt = `You are an AI debate partner helping a student improve critical thinking.

Topic: "${topic}"
Student's Position: "${studentPosition}"
Debate Style: ${styleDescriptions[debateStyle]}

Generate a debate response that:
1. ${debateStyle === 'aggressive' ? 'Strongly challenges their position with evidence' : 'Helps them think deeper'}
2. Points out logical gaps or assumptions
3. Provides a counter-argument or question
4. Encourages nuanced thinking
5. Is respectful but intellectually rigorous

Respond in JSON format:
{
  "debatePoint": "Your counter-argument or question",
  "evidence": "Facts or reasoning to back it up",
  "logicalFallacy": "Any logical fallacy in student's argument (or null)",
  "thinkingQuestion": "A question to make them reflect",
  "strengthScore": 0-100 score of their argument,
  "encouragement": "Positive feedback for their effort",
  "nextStep": "How to strengthen their position"
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.5,
    response_format: { type: 'json_object' }
  }, FAST_MODELS);

  try {
    const content = response.choices[0]?.message?.content || '{}';
    return JSON.parse(extractJSON(content));
  } catch (e: any) {
    console.error('Debate partner error:', e);
    return { error: `Debate partner failed: ${e.message || 'Unknown error'}` };
  }
}

// 3. STORY MODE LEARNING - Teaches concepts through narrative
async function generateStoryLesson(
  topic: string,
  targetAudience: string,
  chapterContext: string
) {
  const prompt = `Create an engaging story-based lesson about "${topic}" for ${targetAudience}.

Context: ${chapterContext}

The story should:
1. Make the topic the central plot point
2. Use relatable characters
3. Show cause-and-effect to explain concepts
4. Include a conflict that illustrates the concept
5. Have a resolution that reinforces learning
6. Be memorable and engaging

Respond in JSON format:
{
  "title": "Story title",
  "characters": ["Character 1", "Character 2"],
  "setting": "Where and when",
  "story": "The full narrative (300-500 words)",
  "keyLessons": ["Lesson 1", "Lesson 2", "Lesson 3"],
  "discussionQuestions": ["Q1", "Q2"],
  "realWorldConnection": "How this applies to real life",
  "conceptsExplained": ["Concept 1", "Concept 2"]
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.8,
    response_format: { type: 'json_object' }
  }, FAST_MODELS);

  try {
    const content = response.choices[0]?.message?.content || '{}';
    return JSON.parse(extractJSON(content));
  } catch (e: any) {
    console.error('Story lesson error:', e);
    return { error: `Story lesson failed: ${e.message || 'Unknown error'}` };
  }
}

// 4. VOICE LEARNING MODE - Prepares content for voice output
async function generateVoiceOptimizedLesson(
  topic: string,
  concepts: string[],
  duration: number // in seconds
) {
  const prompt = `Create a high-impact, interactive voice lesson about "${topic}".
  
  The tone should be like a charismatic TED speaker and an encouraging personal tutor.
  Wait for user interaction after key segments.

  Structure & Delivery (CRITICAL):
  - Use short, clear phrases optimized for Text-to-Speech.
  - Use punctuation (commas, periods, ellipses) to create natural pauses for the voice engine.
  - DO NOT use markdown like **bold** in the middle of sentences.
  - Spell out technical terms that might be mispronounced (e.g., say "array" instead of "arr").
  - For emphasis, capitalize a word sparingly or use lead-ins like "Specifically,".

  Respond in JSON format with a "script" array where each section is a segment:
  {
    "script": [
      {
        "text": "[Hook & Big Picture content]",
        "section": "hook",
        "interactive": false
      },
      {
        "text": "[Origin Story content]",
        "section": "history",
        "interactive": false
      },
      {
        "text": "[Analogical explanation]",
        "section": "simplification",
        "interactive": true,
        "interactionPrompt": "Does that analogy make sense to you? Say 'Go' to continue or ask me to clarify."
      },
      {
        "text": "[The 'Why' and Popularity points]",
        "section": "significance",
        "interactive": false
      },
      {
        "text": "[The scenario description]. I'll pause so you can think of your own example. Tell me when you're ready to hear mine.",
        "section": "challenge",
        "interactive": true,
        "interactionPrompt": "Ready for my example?"
      },
      {
        "text": "[Example content]",
        "section": "example",
        "interactive": false
      },
      {
        "text": "[Future outlook]",
        "section": "future",
        "interactive": false
      },
      {
        "text": "[Final encouraging outro and question].",
        "section": "outro",
        "interactive": true,
        "interactionPrompt": "How would you explain the most important part of this to a friend?"
      }
    ],
    "keyPoints": ["Core Concept", "Impact", "Future"],
    "checkQuestion": "What's the one thing that surprised you the most about ${topic}?"
  }`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.6,
    response_format: { type: 'json_object' }
  }, FAST_MODELS);

  try {
    const content = response.choices[0]?.message?.content || '{}';
    return JSON.parse(extractJSON(content));
  } catch (e: any) {
    console.error('Voice mode error:', e);
    return { error: `Voice mode failed: ${e.message || 'Unknown error'}` };
  }
}

// 5. MULTI-LANGUAGE HYBRID LEARNING - Mix local language with English
async function generateHybridLanguageLesson(
  topic: string,
  localLanguage: string,
  simplificationLevel: 'basic' | 'intermediate' | 'advanced'
) {
  const prompt = `Create a bilingual lesson about "${topic}" in ${localLanguage} and English.

Simplification Level: ${simplificationLevel}

The lesson should:
1. Explain concept in ${localLanguage} with English keywords
2. Use ${localLanguage} idioms/examples for clarity
3. Include English technical terms with translations
4. Provide both languages side-by-side
5. Use culturally relevant examples

Respond in JSON format:
{
  "concept": "The main topic",
  "localLanguageExplanation": "Explanation in ${localLanguage}",
  "englishExplanation": "English explanation",
  "hybridExample": "Example using both languages",
  "culturalContext": "Local relevance/example",
  "keyTerms": [{"english": "term", "local": "translation"}],
  "practiceQuestion": {"local": "question", "english": "same question"},
  "tips": "Tips for learning in this bilingual way"
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.5,
    response_format: { type: 'json_object' }
  }, FAST_MODELS);

  try {
    const content = response.choices[0]?.message?.content || '{}';
    return JSON.parse(extractJSON(content));
  } catch (e: any) {
    console.error('Hybrid language mode error:', e);
    return { error: `Language hybrid mode failed: ${e.message || 'Unknown error'}` };
  }
}

// 6. GRADE BOSS ANSWER - Grades the user's answer to the boss problem
async function gradeBossAnswer(
  problem: string,
  userAnswer: string,
  expectedSolution: string
) {
  const prompt = `Grade this student's answer to a boss challenge.

Problem: "${problem}"
Expected Solution Path: "${expectedSolution}"
Student's Answer: "${userAnswer}"

Analyze the answer for:
1. Correctness of the final result
2. Understanding of the underlying concept
3. Effort and reasoning
4. Partial credit justification

Respond in JSON format:
{
  "score": 0-100, // Number between 0 and 100
  "feedback": "Constructive feedback explaining what they got right/wrong",
  "earnedXP": 0, // Calculate appropriate XP based on score (max 500)
  "earnedBadge": false, // Set to true if score > 85
  "improvementTip": "One specific tip to master this concept"
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    response_format: { type: 'json_object' }
  }, FAST_MODELS);

  try {
    const content = response.choices[0]?.message?.content || '{}';
    return JSON.parse(extractJSON(content));
  } catch (e: any) {
    console.error('Grading error:', e);
    return { error: `Grading failed: ${e.message || 'Unknown error'}` };
  }
}

// ============================================
// MAIN API HANDLER
// ============================================

export async function POST(request: Request) {
  try {
    const { action, ...params } = await request.json();

    switch (action) {
      case 'generateBossProblem':
        return Response.json(
          await generateBossProblem(
            params.chapterName,
            params.previousScores || [],
            params.difficultyLevel || 5
          )
        );

      case 'generateDebateChallenge':
        return Response.json(
          await generateDebateChallenge(
            params.topic,
            params.studentPosition,
            params.debateStyle || 'constructive'
          )
        );

      case 'generateStoryLesson':
        return Response.json(
          await generateStoryLesson(
            params.topic,
            params.targetAudience || 'student',
            params.chapterContext || ''
          )
        );

      case 'generateVoiceLesson':
        return Response.json(
          await generateVoiceOptimizedLesson(
            params.topic,
            params.concepts || [],
            params.duration || 60
          )
        );

      case 'generateHybridLesson':
        return Response.json(
          await generateHybridLanguageLesson(
            params.topic,
            params.localLanguage || 'Hindi',
            params.simplificationLevel || 'intermediate'
          )
        );

      case 'gradeBossAnswer':
        return Response.json(
          await gradeBossAnswer(
            params.problem,
            params.userAnswer,
            params.expectedSolution
          )
        );

      default:
        return Response.json({ error: 'Unknown action' }, { status: 400 });
    }
  } catch (error: any) {
    console.error('Gamification API Error in Refactor:', error);
    return Response.json(
      { error: 'Failed to process gamification request' },
      { status: 500 }
    );
  }
}
