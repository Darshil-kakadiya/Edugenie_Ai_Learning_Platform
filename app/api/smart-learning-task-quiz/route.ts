import { llmOrchestrator, FAST_MODELS } from '@/lib/llm-orchestrator';
import { createClient } from '@supabase/supabase-js';

const { extractJSON } = await import('@/lib/ai-utils');
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// ============================================
// GENERATE QUIZ FROM COMPLETED TASKS
// ============================================

async function generateTaskQuiz(
  userId: string,
  completedTasks: string[],
  difficulty: 'easy' | 'medium' | 'hard'
) {
  if (!completedTasks || completedTasks.length === 0) {
    return { error: 'No completed tasks found' };
  }

  const tasksList = completedTasks.join(', ');

  const prompt = `You are a quiz generator for an AI tutor platform. A student has completed these tasks/topics:

Tasks: ${tasksList}

Generate a quiz that:
1. Tests understanding of ALL completed tasks
2. Uses ${difficulty} difficulty level
3. Has 5-7 questions
4. Mixes different question types
5. Requires critical thinking

For each question, include:
- Clear wording
- Multiple choice options (A, B, C, D)
- Correct answer
- Brief explanation

Respond ONLY with valid JSON format:
{
  "title": "Quiz on [Topics]",
  "description": "Quiz testing your completed tasks",
  "difficulty": "${difficulty}",
  "tasksCovered": ["Task 1", "Task 2"],
  "questions": [
    {
      "id": 1,
      "question": "Question text here?",
      "type": "multiple_choice",
      "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
      "correctAnswer": "B",
      "explanation": "Explanation of correct answer",
      "relatedTask": "Which task this tests"
    }
  ],
  "passingScore": 70,
  "timeLimit": 30
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: 'user', content: prompt }],
  }, FAST_MODELS);

  try {
    const text = response.choices[0].message.content || '';
    return JSON.parse(extractJSON(text));
  } catch (e) {
    console.error('Quiz generation parse error:', e);
    return { error: 'Failed to parse quiz generation' };
  }
}

// ============================================
// FETCH COMPLETED TASKS FOR USER
// ============================================

async function getCompletedTasks(userId: string) {
  const { data: schedules } = await supabase
    .from('schedules')
    .select('content')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1);

  let completedTasks: string[] = [];

  if (schedules && schedules.length > 0) {
    try {
      const scheduleData = schedules[0].content;
      if (Array.isArray(scheduleData)) {
        completedTasks = scheduleData
          .filter((item: any) => String(item.status || '').toUpperCase() === 'DONE')
          .map((item: any) => item.task || item.activity || item.title || item.name)
          .filter((task: string) => task);
      }
    } catch (e) {
      console.error('Error parsing schedule data:', e);
    }
  }

  return completedTasks;
}

// ============================================
// SAVE QUIZ RESULTS
// ============================================

async function saveQuizResult(
  userId: string,
  quizTitle: string,
  quizData: any,
  userAnswers: Record<number, string>,
  score: number
) {
  const totalQuestions = quizData.questions?.length || 0;
  const percentage = totalQuestions > 0 ? ((score / totalQuestions) * 100).toFixed(1) : 0;

  const { error } = await supabase.from('quiz_results').insert({
    user_id: userId,
    topic: quizTitle,
    score: parseInt(percentage as string),
    total_questions: totalQuestions,
    quiz_data: quizData,
    user_answers: userAnswers,
    created_at: new Date().toISOString(),
  });

  if (error) {
    console.error('Error saving quiz result:', error);
    return { error: 'Failed to save quiz result' };
  }

  return {
    success: true,
    score: percentage,
    totalQuestions,
    message: `Quiz completed! Score: ${percentage}%`
  };
}

// ============================================
// ANALYZE QUIZ PERFORMANCE
// ============================================

async function analyzeQuizPerformance(
  userId: string,
  quizData: any,
  userAnswers: Record<number, string>,
  completedTasks: string[]
) {
  const prompt = `Analyze quiz performance for a student:

Completed Tasks: ${completedTasks.join(', ')}

Quiz Results:
${quizData.questions.map((q: any, i: number) => {
    const correct = userAnswers[i] === q.correctAnswer;
    return `Q${i + 1}: ${q.question} | Student answered: ${userAnswers[i]} | Correct: ${q.correctAnswer} | ${correct ? '✓ CORRECT' : '✗ WRONG'}`;
  }).join('\n')}

Provide:
1. Overall performance summary (0-100%)
2. Topics where student excels
3. Topics needing improvement
4. Specific recommendations
5. Next learning steps

Respond in JSON format:
{
  "overallScore": 0-100,
  "performance": "Excellent/Good/Average/Needs Improvement",
  "topicsExcel": ["Topic 1", "Topic 2"],
  "topicsImprove": ["Topic 1", "Topic 2"],
  "strengths": ["Strength 1", "Strength 2"],
  "weaknesses": ["Weakness 1", "Weakness 2"],
  "recommendations": ["Recommendation 1", "Recommendation 2"],
  "nextSteps": "What to study next",
  "conceptsToRevisit": ["Concept 1", "Concept 2"],
  "estimatedTimeToMastery": "X days/weeks"
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: 'user', content: prompt }],
  }, FAST_MODELS);

  try {
    const text = response.choices[0].message.content || '';
    return JSON.parse(extractJSON(text));
  } catch (e) {
    console.error('Performance analysis parse error:', e);
    return { error: 'Failed to analyze performance' };
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, userId, completedTasks, difficulty, quizData, userAnswers, topic } = body;

    switch (action) {
      case 'fetchCompletedTasks':
        return Response.json(await getCompletedTasks(userId));

      case 'generateQuiz':
        return Response.json(
          await generateTaskQuiz(userId, completedTasks || [], difficulty || 'medium')
        );

      case 'saveResult':
        return Response.json(
          await saveQuizResult(userId, quizData.title, quizData, userAnswers, 0)
        );

      case 'analyzePerformance':
        return Response.json(
          await analyzeQuizPerformance(userId, quizData, userAnswers, completedTasks || [])
        );

      default:
        return Response.json({ error: 'Unknown action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Task Quiz API Error in Refactor:', error);
    return Response.json(
      { error: 'Failed to process task quiz request' },
      { status: 500 }
    );
  }
}
