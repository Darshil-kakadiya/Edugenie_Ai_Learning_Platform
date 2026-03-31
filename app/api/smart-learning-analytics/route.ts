import { NextResponse } from "next/server";
import { createClient } from '@supabase/supabase-js';
import { llmOrchestrator, FAST_MODELS } from '@/lib/llm-orchestrator';

export const runtime = "nodejs";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// ===== EBBINGHAUS FORGETTING CURVE =====
// Spaced repetition intervals based on Ebbinghaus forgetting curve
function calculateForgettingCurveReminder(lastReviewDate: Date, reviewCount: number) {
  const now = new Date();
  const daysSinceReview = (now.getTime() - lastReviewDate.getTime()) / (1000 * 60 * 60 * 24);

  // Intervals: 1 day, 3 days, 7 days, 14 days, 30 days
  const intervals = [1, 3, 7, 14, 30];
  const nextInterval = intervals[Math.min(reviewCount, intervals.length - 1)];
  const nextReviewDate = new Date(lastReviewDate.getTime() + nextInterval * 24 * 60 * 60 * 1000);

  return {
    daysSinceReview: Math.floor(daysSinceReview),
    nextReviewDate,
    daysUntilReview: Math.max(0, Math.floor((nextReviewDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))),
    shouldRemindNow: daysSinceReview >= nextInterval - 0.5, // Remind slightly before interval
    urgencyLevel: daysSinceReview >= nextInterval ? "Critical" : daysSinceReview >= nextInterval - 2 ? "Soon" : "Later",
    reviewCount,
    nextInterval
  };
}

// ===== STUDY RHYTHM ANALYZER =====
function analyzeStudyRhythm(performanceByTime: any[]) {
  // performanceByTime: [{ hour: 9, accuracy: 85, responseTime: 4000 }, ...]

  let bestHour = 9;
  let bestAccuracy = 0;
  let bestResponseTime = Infinity;

  performanceByTime.forEach(slot => {
    if (slot.accuracy > bestAccuracy) {
      bestAccuracy = slot.accuracy;
      bestHour = slot.hour;
    }
    if (slot.responseTime < bestResponseTime) {
      bestResponseTime = slot.responseTime;
    }
  });

  const peakHours = performanceByTime
    .filter(s => s.accuracy > 75)
    .map(s => `${s.hour}:00`);

  return {
    bestStudyHour: bestHour,
    peakPerformanceHours: peakHours,
    recommendedStudyTime: `${bestHour}:00 - ${bestHour + 2}:00`,
    studyingWhenTired: performanceByTime.filter(s => s.responseTime > 8000).length,
    consistencyScore: calculateConsistency(performanceByTime),
    insight: `You learn best around ${bestHour}:00. Your mind is sharpest then!`
  };
}

function calculateConsistency(data: any[]) {
  const accuracies = data.map(d => d.accuracy);
  const mean = accuracies.reduce((a, b) => a + b) / accuracies.length;
  const variance = accuracies.reduce((sum, acc) => sum + Math.pow(acc - mean, 2), 0) / accuracies.length;
  const stdDev = Math.sqrt(variance);
  return Math.round((100 - (stdDev / mean * 100)) * 100) / 100; // Higher = more consistent
}

// ===== CONCEPT HEATMAP =====
async function generateConceptHeatmap(userId: string) {
  try {
    // Fetch user's quiz results and mistakes
    const { data: quizResults } = await supabase
      .from('quiz_results')
      .select('quiz_data, user_answers, ai_analysis, topic')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);

    const conceptMap: Record<string, { correct: number; total: number; mastery: number }> = {};

    quizResults?.forEach(result => {
      const quiz = result.quiz_data;
      const fallbackTopic = result.topic ? result.topic.replace(/^(Smart Quiz from PDF: |Quiz on )/, '') : 'General';

      quiz?.questions?.forEach((q: any, idx: number) => {
        const concept = q.skillCategory || fallbackTopic;
        if (!conceptMap[concept]) {
          conceptMap[concept] = { correct: 0, total: 0, mastery: 0 };
        }
        conceptMap[concept].total++;
        if (result.user_answers?.[idx] === q.correctAnswer) {
          conceptMap[concept].correct++;
        }
      });
    });

    // Calculate mastery for each concept
    Object.keys(conceptMap).forEach(concept => {
      const data = conceptMap[concept];
      data.mastery = Math.round((data.correct / data.total) * 100);
    });

    return {
      conceptMap,
      strongAreas: Object.entries(conceptMap)
        .filter(([_, data]) => data.mastery > 75)
        .map(([concept, data]) => ({ concept, mastery: data.mastery })),
      weakAreas: Object.entries(conceptMap)
        .filter(([_, data]) => data.mastery < 50)
        .map(([concept, data]) => ({ concept, mastery: data.mastery }))
    };
  } catch (error) {
    console.error("Heatmap error:", error);
    return { conceptMap: {}, strongAreas: [], weakAreas: [] };
  }
}

// ===== PERFORMANCE PREDICTION =====
async function predictExamScore(userId: string, targetExam: string) {
  try {
    const { data: recentResults } = await supabase
      .from('quiz_results')
      .select('score, total_questions, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(10);

    if (!recentResults || recentResults.length < 2) {
      return {
        predictedScore: null,
        confidence: 0,
        message: "Need more quiz data to predict"
      };
    }

    // Calculate trend
    const scores = recentResults.map(r => (r.score / r.total_questions) * 100);
    const trend = scores[0] - scores[scores.length - 1]; // Recent - Oldest
    const avgScore = scores.reduce((a, b) => a + b) / scores.length;

    // Simple linear prediction
    const improvementRate = trend / recentResults.length;
    const daysUntilExam = 14; // Assume exam in 2 weeks
    const predictedScore = Math.min(100, avgScore + (improvementRate * (daysUntilExam / 3)));

    return {
      currentAverage: Math.round(avgScore),
      trend: Math.round(trend),
      predictedScore: Math.round(predictedScore),
      confidence: Math.min(100, 40 + (scores.length * 8)), // More data = more confidence
      recommendation: predictedScore > 80 ? "You're on track! Keep up the effort 🎯" :
        predictedScore > 60 ? "Focus on weak areas to improve by exam day 📚" :
          "Increase study frequency now to improve 💪",
      areasToFocus: ["Review weak concept areas", "Do more timed practice"]
    };
  } catch (error) {
    console.error("Prediction error:", error);
    return { predictedScore: null, confidence: 0, message: "Error predicting score" };
  }
}

// ===== TIME EFFICIENCY ANALYSIS =====
function analyzeTimeEfficiency(sessions: any[]) {
  // sessions: [{ timeSpent: minutes, questionsAnswered: n, accuracy: percentage }, ...]

  const efficiency = sessions.map(s => ({
    timePerQuestion: s.timeSpent / s.questionsAnswered,
    accuracyPerHour: (s.accuracy * s.questionsAnswered) / s.timeSpent,
    learningRate: s.accuracy / s.timeSpent // Accuracy gained per minute
  }));

  const avgEfficiency = efficiency.reduce((a, b) => ({
    timePerQuestion: a.timePerQuestion + b.timePerQuestion,
    accuracyPerHour: a.accuracyPerHour + b.accuracyPerHour,
    learningRate: a.learningRate + b.learningRate
  }), { timePerQuestion: 0, accuracyPerHour: 0, learningRate: 0 });

  (Object.keys(avgEfficiency) as (keyof typeof avgEfficiency)[]).forEach(key => {
    avgEfficiency[key] /= sessions.length;
  });

  return {
    avgTimePerQuestion: Math.round(avgEfficiency.timePerQuestion),
    avgAccuracyPerHour: Math.round(avgEfficiency.accuracyPerHour),
    learningEfficiency: Math.round(avgEfficiency.learningRate * 100) / 100,
    insight: avgEfficiency.learningRate > 0.5 ? "You're learning efficiently! ⚡" :
      "Try focused 30-min sessions for better learning 📝",
    improvementAreas: sessions.length > 3 ? "Long sessions lose focus - try shorter bursts" : null
  };
}

// Main handler
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, ...params } = body;

    switch (action) {
      case 'forgetting_curve':
        const reminderData = calculateForgettingCurveReminder(
          new Date(params.lastReviewDate),
          params.reviewCount || 0
        );
        return NextResponse.json(reminderData);

      case 'study_rhythm':
        const rhythmData = analyzeStudyRhythm(params.performanceByTime);
        return NextResponse.json(rhythmData);

      case 'concept_heatmap':
        const heatmapData = await generateConceptHeatmap(params.userId);
        return NextResponse.json(heatmapData);

      case 'predict_exam':
        const predictionData = await predictExamScore(params.userId, params.targetExam);
        return NextResponse.json(predictionData);

      case 'time_efficiency':
        const efficiencyData = analyzeTimeEfficiency(params.sessions);
        return NextResponse.json(efficiencyData);

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

  } catch (err: any) {
    console.error("API Error:", err);
    return NextResponse.json({ error: `Analytics failed: ${err.message || 'Unknown error'}` }, { status: 500 });
  }
}
