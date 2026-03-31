import { NextResponse } from "next/server";
import { llmOrchestrator, FAST_MODELS } from '@/lib/llm-orchestrator';
import { createClient } from '@supabase/supabase-js';

export const runtime = "nodejs";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

const { extractJSON } = await import('@/lib/ai-utils');

// ===== 1. MOOD DETECTION & ADAPTIVE LEARNING =====
async function detectStudentMood(userResponses: string, pastPerformance: any) {
  const metricsContext = pastPerformance ?
    `Behavioral Metrics:
     - Rapid Incorrect Answers: ${pastPerformance.rapidWrongAnswers ? 'Yes' : 'No'}
     - Time Spent: ${pastPerformance.timeSpent || 0} seconds
     - Wrong Answers in Session: ${pastPerformance.mistakeCount || 0}
     - Session Duration: ${pastPerformance.sessionDuration || 0} seconds` : '';

  const prompt = `Analyze student mood and emotional state from their responses and behavior metrics:

Student Input/Context: "${userResponses}"
${metricsContext}

Detect mood on scale:
- Confident: Scoring well, quick/correct responses, curious tone.
- Bored: Finding it too easy, disengaged, asking for harder work.
- Frustrated: Multiple wrong attempts, giving up, negative sentiment in text ("too hard", "don't get it").
- Tired: Slow responses, increasing simple errors, long session duration.
- Engaged: Focused, asking clarifying questions, steady progress.

Return JSON:
{
  "mood": "confident|bored|frustrated|tired|engaged",
  "moodScore": 0-100,
  "indicators": ["list of 2-3 specific behavioral or textual indicators"],
  "recommendedStyle": "Short teaching style suggestion (e.g., 'Encouraging & Simple' or 'Challenging & Fast')",
  "aiAnalysis": "Brief analysis of their current emotional state and why they feel this way",
  "recoveryHack": "One specific science-based hack to boost their mental state immediately"
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
    response_format: { type: "json_object" }
  }, FAST_MODELS);

  const content = response.choices[0]?.message?.content || "{}";
  return JSON.parse(extractJSON(content));
}

// ===== 2. EXPLAIN-IT-BACK MODE =====
async function gradeStudentExplanation(topic: string, studentExplanation: string, correctConcepts: string[]) {
  const prompt = `Grade the student's understanding by evaluating their explanation:

Topic: "${topic}"
Student's Explanation: "${studentExplanation}"
Key Concepts to Cover: ${correctConcepts.join(', ')}

Grade their explanation on:
1. Correctness (0-100): Does it explain correctly?
2. Completeness (0-100): Did they cover all key points?
3. Clarity (0-100): Can they communicate it clearly?
4. Depth (0-100): Do they understand deeply or superficially?

Return JSON:
{
  "overallScore": 0-100,
  "correctness": 0-100,
  "completeness": 0-100,
  "clarity": 0-100,
  "depth": 0-100,
  "strongPoints": ["2-3 things they explained well"],
  "gaps": ["2-3 concepts they missed or explained poorly"],
  "feedback": "Specific feedback on their explanation",
  "followUpQuestion": "Ask them a follow-up question to deepen understanding",
  "understanding": "surface|developing|proficient|mastered"
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: "user", content: prompt }],
    temperature: 0.4,
    response_format: { type: "json_object" }
  }, FAST_MODELS);

  const content = response.choices[0]?.message?.content || "{}";
  return JSON.parse(extractJSON(content));
}

// ===== 3. MISTAKE MEMORY SYSTEM =====
async function analyzeMistakePattern(mistakes: any[], currentTopic: string) {
  const mistakeHistory = mistakes.map(m => `${m.topic}: ${m.mistake}`).join('; ');

  const prompt = `Analyze student's mistake patterns:

Past Mistakes: ${mistakeHistory}
Current Topic: "${currentTopic}"

Identify:
1. Recurring mistakes (same mistake repeated)
2. Conceptual weaknesses (pattern of related mistakes)
3. Careless vs genuine misunderstandings
4. Topics to retarget

Return JSON:
{
  "recurringMistakes": ["mistake pattern 1", "pattern 2"],
  "conceptualWeaknesses": ["underlying concept weakness"],
  "mistakeType": ["careless|misunderstanding"],
  "topicsToRetarget": ["topic1", "topic2"],
  "retargetingStrategy": "Strategy to address weaknesses",
  "confidenceInDiagnosis": 0-100
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
    response_format: { type: "json_object" }
  }, FAST_MODELS);

  const content = response.choices[0]?.message?.content || "{}";
  return JSON.parse(extractJSON(content));
}

// ===== 4. CONCEPT-TO-REAL-LIFE MAPPER =====
async function mapConceptToRealLife(concept: string, studentAge: number) {
  const prompt = `Create engaging real-world examples for a student learning "${concept}".
Student age: ${studentAge} years old.

Generate 3 relatable examples from:
- Daily activities (school, home, sports)
- Social media / games they might know
- Current events suitable for their age

Format as JSON:
{
  "concept": "${concept}",
  "simpleExplanation": "Explain in 30 words max",
  "examples": [
    {
      "scenario": "Real-world situation",
      "howItApplies": "How the concept applies here",
      "engagement": "Why this is interesting"
    }
  ],
  "analogy": "Simple analogy to understand the concept",
  "lifeImpact": "Why understanding this matters in real life"
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: "user", content: prompt }],
    temperature: 0.7,
    response_format: { type: "json_object" }
  }, FAST_MODELS);

  const content = response.choices[0]?.message?.content || "{}";
  return JSON.parse(extractJSON(content));
}

// ===== 5. ONE-MINUTE CRASH LEARNING =====
async function generateCrashLesson(topic: string) {
  const prompt = `Create a 60-second crash course for "${topic}".
Must be exactly what can be read/explained in 60 seconds.

Return JSON:
{
  "topic": "${topic}",
  "60SecondLesson": "Exactly 60-90 words. Clear, engaging, covers main idea only",
  "keyPoints": ["Point 1", "Point 2", "Point 3"],
  "mainTakeaway": "The one thing to remember",
  "nextStep": "What to study next to go deeper",
  "readingTimeSeconds": 45-60
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: "user", content: prompt }],
    temperature: 0.6,
    response_format: { type: "json_object" }
  }, FAST_MODELS);

  const content = response.choices[0]?.message?.content || "{}";
  return JSON.parse(extractJSON(content));
}

// ===== 6. LEARNING PERSONALITY DETECTION =====
async function detectLearningPersonality(userResponses: any[], currentMood?: string) {
  const responsePattern = JSON.stringify(userResponses);
  const moodContext = currentMood ? `\nCurrent Student Mood: ${currentMood}` : '';

  const prompt = `Detect learning personality and adapt recommendations based on behavior and current state:${moodContext}
 
Response Patterns: ${responsePattern.substring(0, 500)}
 
Analyze for:
1. Visual Learner - prefers diagrams, charts, colors, spatial understanding
2. Auditory Learner - learns better from listening, discussions, explanations
3. Reading/Writing Learner - prefers notes, written explanations, text
4. Kinesthetic Learner - learns by doing, hands-on, movement
5. Logical Learner - likes step-by-step, reasons, logic puzzles
6. Story-Based Learner - learns through narratives and examples

If mood is "Frustrated", prioritize "Fast Wins" and "Encouraging Content".
If mood is "Bored", prioritize "Gamified" and "Challenge-based" versions of their primary style.
If mood is "Tired", prioritize "Low-Intensity" and "Visual" content.

Return JSON:
{
  "primaryStyle": "visual|auditory|reading|kinesthetic|logical|story",
  "secondaryStyle": "second preference",
  "styleScores": {
    "visual": 0-100,
    "auditory": 0-100,
    "reading": 0-100,
    "kinesthetic": 0-100,
    "logical": 0-100,
    "story": 0-100
  },
  "teachingRecommendations": ["Use diagrams", "Use analogies", etc],
  "contentPreference": "Format they'll learn best from",
  "moodInfluence": "Brief note on how their current mood shaped these results",
  "masteryHack": "A specific high-level learning hack for this persona and mood"
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: "user", content: prompt }],
    temperature: 0.4,
    response_format: { type: "json_object" }
  }, FAST_MODELS);

  const content = response.choices[0]?.message?.content || "{}";
  return JSON.parse(extractJSON(content));
}

// ===== 7. ADAPTIVE DIFFICULTY CALCULATOR =====
function calculateAdaptiveDifficulty(performance: any, brainfatigue: number) {
  // brainfatigue: 0 (fresh) to 100 (exhausted)
  // performance: { accuracy: 0-100, responseTime: ms, concept_mastery: 0-100 }

  let difficulty = 5; // 1-10 scale

  // If tired, lower difficulty
  if (brainfatigue > 70) difficulty -= 2;
  else if (brainfatigue > 40) difficulty -= 1;

  // If performing well, increase difficulty
  if (performance.accuracy > 85 && performance.responseTime < 5000) difficulty += 2;
  else if (performance.accuracy > 70) difficulty += 1;

  // If struggling, maintain or decrease
  if (performance.accuracy < 50) difficulty -= 1;

  // Cap between 1-10
  difficulty = Math.max(1, Math.min(10, difficulty));

  return {
    difficulty,
    brainLoadMessage: brainfatigue > 70 ? "You seem tired. Let's take it slow." :
      brainfatigue > 40 ? "You're doing well, but let's pace it." :
        "You're fresh! Ready for a challenge?",
    recommendation: difficulty > 7 ? "Hard problems to stretch you" :
      difficulty > 4 ? "Balanced mix of difficulty" :
        "Easier problems to build confidence"
  };
}

// ===== 8. AI CONFIDENCE & HONESTY METER =====
function calculateAIConfidence(responseData: any, factChecked: boolean = false) {
  // Calculate how confident AI should be in its answer
  let confidence = 70; // Base confidence

  if (factChecked) confidence += 20; // Verified answers
  if (responseData.isCommonKnowledge) confidence += 10;
  if (responseData.hasMultipleSources) confidence += 15;

  confidence = Math.min(100, confidence);

  return {
    confidenceScore: confidence,
    confidenceLevel: confidence > 85 ? "Very High" : confidence > 70 ? "High" : confidence > 50 ? "Moderate" : "Low",
    disclaimer: confidence < 70 ? "AI might not be 100% accurate. Please verify with trusted sources." :
      confidence < 85 ? "This is well-established, but always verify important info." :
        "This is well-verified information.",
    sources: responseData.sources || [],
    lastUpdated: new Date().toISOString()
  };
}

// Main handler
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, ...params } = body;

    const GROQ_API_KEY = process.env.GROQ_API_KEY;
    if (!GROQ_API_KEY) return NextResponse.json({ error: "Server API Key missing" }, { status: 500 });

    // Route to appropriate handler
    switch (action) {
      case 'detect_mood':
        const moodData = await detectStudentMood(params.userResponses, params.pastPerformance);
        return NextResponse.json(moodData);

      case 'grade_explanation':
        const explanationGrade = await gradeStudentExplanation(
          params.topic,
          params.studentExplanation,
          params.correctConcepts
        );
        return NextResponse.json(explanationGrade);

      case 'analyze_mistakes':
        const mistakeAnalysis = await analyzeMistakePattern(params.mistakes, params.currentTopic);
        return NextResponse.json(mistakeAnalysis);

      case 'concept_to_reallife':
        const realLifeMap = await mapConceptToRealLife(params.concept, params.studentAge || 15);
        return NextResponse.json(realLifeMap);

      case 'crash_lesson':
        const crashLesson = await generateCrashLesson(params.topic);
        return NextResponse.json(crashLesson);

      case 'detect_learning_style':
        const styleData = await detectLearningPersonality(params.userResponses, params.mood);
        return NextResponse.json(styleData);

      case 'adaptive_difficulty':
        const difficultyData = calculateAdaptiveDifficulty(params.performance, params.brainFatigue);
        return NextResponse.json(difficultyData);

      case 'ai_confidence':
        const confidenceData = calculateAIConfidence(params.responseData, params.factChecked);
        return NextResponse.json(confidenceData);

      case 'voice_chat':
        const chatResponse = await handleVoiceChat(params.message, params.history || []);
        return NextResponse.json(chatResponse);

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

  } catch (err: any) {
    console.error("API Error in Smart Learning Refactor:", err);
    return NextResponse.json({ error: `Smart learning failed: ${err.message || 'Unknown error'}` }, { status: 500 });
  }
}

async function handleVoiceChat(message: string, history: { role: string, content: string }[]) {
  const systemPrompt = `You are an AI Tutor in "Voice Mode". 
  Keep responses concise (max 2 sentences) and optimized for text-to-speech. 
  Be encouraging, clear, and direct. 
  
  Speech Clarity (CRITICAL):
  - Use punctuation (commas, periods, ellipses) for natural pauses.
  - Avoid complex nested sentences.
  - Spell out technical jargon or abbreviations (e.g., say "JavaScript" instead of "JS").
  - Do NOT use markdown like **bold** or *italics*.
  - End with a simple, clear question.`;

  const messages = [
    { role: "system", content: systemPrompt },
    ...history.slice(-4), // Keep last 4 messages for context
    { role: "user", content: message }
  ];

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: messages as any,
    temperature: 0.7,
    max_tokens: 150
  }, FAST_MODELS);

  return {
    response: response.choices[0]?.message?.content || "I'm listening, tell me more!",
    role: "assistant"
  };
}
