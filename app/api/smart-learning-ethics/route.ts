import { llmOrchestrator, REASONING_MODELS } from '@/lib/llm-orchestrator';
import { createClient } from '@supabase/supabase-js';

const { extractJSON } = await import('@/lib/ai-utils');
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// ============================================
// ETHICS & TRUST FEATURES
// ============================================

// 1. NO-COPY LEARNING MODE - Forces thinking instead of copy-pasting
async function generateNoCopyChallenge(
  originalAnswer: string,
  topic: string,
  difficulty: 'easy' | 'medium' | 'hard'
) {
  const prompt = `A student received this answer about "${topic}":
"${originalAnswer}"

But they're using NO-COPY learning mode, so we must:
1. Hide the direct answer
2. Force them to understand and rephrase
3. Guide them to build understanding step-by-step

Create progressive thinking prompts that lead them to understand WITHOUT giving the answer:

Respond in JSON format:
{
  "originalAnswerBlocked": true,
  "blockedMessage": "Let's think about this together instead of just reading!",
  "progressivePrompts": [
    {
      "level": 1,
      "difficulty": "${difficulty}",
      "prompt": "First guiding question",
      "hint": "Subtle hint without answer"
    },
    {
      "level": 2,
      "difficulty": "${difficulty}",
      "prompt": "Second deeper question",
      "hint": "Guide without revealing"
    },
    {
      "level": 3,
      "difficulty": "${difficulty}",
      "prompt": "Question to connect concepts",
      "hint": "Lead to synthesis"
    }
  ],
  "scaffolding": {
    "defineKeyConcepts": "Define each concept in the answer",
    "exploreRelationships": "How do these concepts relate?",
    "applyToContext": "How does this apply to the topic?"
  },
  "studentPrompt": "Can you now explain this in your own words?",
  "evaluationCriteria": [
    "Correctness of understanding",
    "Ability to explain in own words",
    "Connection to broader concepts"
  ],
  "successIndicators": "Signs they truly understand it"
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: 'user', content: prompt }],
  }, REASONING_MODELS);

  try {
    const text = response.choices[0].message.content || '';
    return JSON.parse(extractJSON(text));
  } catch (e) {
    console.error('No-copy mode parse error:', e);
    return { error: 'No-copy mode failed' };
  }
}

// 2. SOURCE EXPLANATION IN SIMPLE WORDS - Not just links, real explanations
async function explainSourcesSimply(
  topic: string,
  complexity: 'basic' | 'intermediate' | 'advanced'
) {
  const prompt = `For the topic "${topic}", provide sources but explain them in simple language:

Sources include: textbooks, research papers, studies, expert opinions, real-world examples

Create explanations that:
1. Explain WHAT the source says (not just title)
2. Explain WHY it's reliable/relevant
3. Explain its LIMITATIONS (not always perfect)
4. Connect it to student's learning
5. Use simple language (${complexity} level)

Respond in JSON format:
{
  "topic": "${topic}",
  "sources": [
    {
      "title": "Source Title",
      "source": "Where from (textbook, study, expert, etc)",
      "whatItSays": "Simple explanation of the source's main point",
      "whyReliable": "Why we can trust this source",
      "limitations": "What this source doesn't cover",
      "relevance": "Why this matters for understanding ${topic}",
      "keyTakeaway": "One sentence summary",
      "readabilityLevel": "${complexity}",
      "estimatedReadTime": "minutes"
    }
  ],
  "howToEvaluateSources": [
    "Tip 1 for choosing good sources",
    "Tip 2 for evaluating credibility"
  ],
  "redFlags": "Signs that a source might not be trustworthy",
  "synthesisQuestion": "How do these sources support each other?"
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: 'user', content: prompt }],
  }, REASONING_MODELS);

  try {
    const text = response.choices[0].message.content || '';
    return JSON.parse(extractJSON(text));
  } catch (e) {
    console.error('Source explanation parse error:', e);
    return { error: 'Source explanation failed' };
  }
}

// 3. IMPROVED AI HONESTY METER - Detailed transparency about AI limits
async function generateAIHonesty(
  answer: string,
  question: string,
  knowledgeDate: string = '2024'
) {
  const prompt = `Analyze this AI answer for honesty and limitations.
CRITICAL: You MUST respond ONLY with a valid JSON object. No explanation, no Markdown tags, no additional text.

Input Question: "${question}"
Input Answer to Evaluate: "${answer}"
AI Knowledge Cutoff: Up to ${knowledgeDate}

Analyze and provide the following fields in the JSON:
- "honestySummary": A 1-sentence summary of reliability.
- "confidenceLevel": { "score": 0-100, "interpretation": "Very confident/Uncertain/etc.", "reasoning": "Quick explanation" }
- "knownLimitations": Array of { "limitation": string, "why": string, "impact": string }
- "potentialBiases": Array of strings
- "reliabilityScore": { "forFactualAccuracy": 0-100, "forCompleteness": 0-100, "forModernRelevance": 0-100 }
- "whenToAskHuman": A warning message
- "furtherReading": Array of { "source": string, "reason": string }

JSON Structure Template (STRICT):
{
  "honestySummary": "Assessing...",
  "confidenceLevel": { "score": 85, "interpretation": "Confident", "reasoning": "Based on..." },
  "knownLimitations": [{"limitation": "...", "why": "...", "impact": "..."}],
  "potentialBiases": ["Bias 1"],
  "reliabilityScore": { "forFactualAccuracy": 90, "forCompleteness": 80, "forModernRelevance": 70 },
  "whenToAskHuman": "Check with an expert if...",
  "furtherReading": [{"source": "...", "reason": "..."}]
}

IMPORTANT: Ensure "reliabilityScore" and "confidenceLevel" object are ALWAYS present with numeric scores.`;

  try {
    const { response } = await llmOrchestrator.chatCompletionWithFallback({
      messages: [
        { role: 'system', content: 'You are an AI Transparency Auditor. You only output strict JSON based on the provided schema.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.1,
    }, REASONING_MODELS);

    const text = response.choices[0].message.content || '';
    const data = JSON.parse(extractJSON(text));

    // Basic validation to ensure UI doesn't break
    if (!data.confidenceLevel) data.confidenceLevel = { score: 0, interpretation: 'Analysis Incomplete', reasoning: 'Missing data' };
    if (!data.reliabilityScore) data.reliabilityScore = { forFactualAccuracy: 0, forCompleteness: 0, forModernRelevance: 0 };

    return data;
  } catch (e: any) {
    console.error('AI honesty error:', e);
    return { error: e.message || 'Structure verification failed' };
  }
}

// 4. RESPONSIBLE AI MODE - Guide ethical use of AI in learning
async function generateResponsibleAIGuidance(
  learningTask: string,
  studentLevel: 'beginner' | 'intermediate' | 'advanced'
) {
  const prompt = `Guide responsible AI usage for this learning task:

Task: "${learningTask}"
Student Level: ${studentLevel}

Create guidelines that teach:
1. When AI CAN help (and how)
2. When AI SHOULDN'T be used
3. How to verify AI outputs
4. Building genuine understanding
5. Ethical boundaries

Respond in JSON format:
{
  "task": "${learningTask}",
  "studentLevel": "${studentLevel}",
  "aiCanHelp": {
    "doThis": ["Use case 1", "Use case 2"],
    "howToUseAI": "Step-by-step guide",
    "expectedOutcome": "What you'll learn"
  },
  "aiShouldntHelp": {
    "dontDoThis": ["Misuse 1", "Misuse 2"],
    "why": "Why this is not good learning",
    "betterAlternative": "What to do instead"
  },
  "verifyingAIOutput": [
    "Verification step 1",
    "Verification step 2"
  ],
  "buildingGeninueUnderstanding": [
    "Deep learning step 1",
    "Deep learning step 2"
  ],
  "ethicalBoundaries": {
    "nevercopy": "Don't copy AI answers directly",
    "alwaysThink": "Always engage your own thinking",
    "keepLearning": "AI is a tool, not a replacement"
  },
  "redFlags": "Signs you're using AI unethically",
  "learnerResponsibility": "Your role in responsible AI use",
  "longTermBenefit": "How ethical use helps your future"
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: 'user', content: prompt }],
  }, REASONING_MODELS);

  try {
    const text = response.choices[0].message.content || '';
    return JSON.parse(extractJSON(text));
  } catch (e) {
    console.error('Responsible AI guidance parse error:', e);
    return { error: 'Responsible AI guidance failed' };
  }
}

// 5. TRANSPARENCY REPORT - Full details of AI decision-making
async function generateTransparencyReport(
  studentId: string,
  sessionDuration: number
) {
  // Get student's interaction data from this session
  const { data: interactions } = await supabase
    .from('interaction_logs')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })
    .limit(20);

  const prompt = `Generate a transparency report showing how AI made decisions:

Student Session: ${sessionDuration} minutes
Interactions: ${interactions?.length || 0}

Create report showing:
1. What AI did in this session
2. How AI made each decision
3. Data used for personalization
4. Biases that might have influenced AI
5. Algorithm explanations in simple language

Respond in JSON format:
{
  "sessionReport": {
    "duration": "${sessionDuration} minutes",
    "interactionCount": ${interactions?.length || 0},
    "reportGeneratedAt": "ISO date"
  },
  "aiDecisions": [
    {
      "decision": "What AI decided",
      "reasoning": "Step-by-step explanation",
      "dataUsed": "What information was used",
      "alternatives": "Other options AI considered"
    }
  ],
  "personalizationFactors": [
    "Factor 1 (learning style)",
    "Factor 2 (past performance)"
  ],
  "potentialBiases": ["Bias 1", "Bias 2"],
  "algorithmExplanation": "How the recommendation system works (simple language)",
  "dataUsedForPersonalization": {
    "yourPerformance": "How it was used",
    "yourPreferences": "How it was used",
    "classData": "How peer data influenced recommendations"
  },
  "userControl": {
    "whatYouCanChange": ["Setting 1", "Setting 2"],
    "optOutOptions": "Ways to disable personalization"
  },
  "dataPrivacy": "How your data is protected",
  "importantToKnow": "Key facts about AI's role in learning"
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: 'user', content: prompt }],
  }, REASONING_MODELS);

  try {
    const text = response.choices[0].message.content || '';
    return JSON.parse(extractJSON(text));
  } catch (e) {
    console.error('Transparency report parse error:', e);
    return { error: 'Transparency report failed' };
  }
}

// ============================================
// MAIN API HANDLER
// ============================================

export async function POST(request: Request) {
  try {
    const { action, ...params } = await request.json();

    switch (action) {
      case 'generateNoCopyChallenge':
        return Response.json(
          await generateNoCopyChallenge(
            params.originalAnswer,
            params.topic,
            params.difficulty || 'medium'
          )
        );

      case 'explainSourcesSimply':
        return Response.json(
          await explainSourcesSimply(
            params.topic,
            params.complexity || 'intermediate'
          )
        );

      case 'generateAIHonesty':
        return Response.json(
          await generateAIHonesty(
            params.answer,
            params.question,
            params.knowledgeDate
          )
        );

      case 'generateResponsibleAIGuidance':
        return Response.json(
          await generateResponsibleAIGuidance(
            params.learningTask,
            params.studentLevel || 'intermediate'
          )
        );

      case 'generateTransparencyReport':
        return Response.json(
          await generateTransparencyReport(
            params.studentId,
            params.sessionDuration
          )
        );

      default:
        return Response.json({ error: 'Unknown action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Ethics API Error in Refactor:', error);
    return Response.json(
      { error: 'Failed to process ethics request' },
      { status: 500 }
    );
  }
}
