import { NextResponse } from "next/server";
import { llmOrchestrator, REASONING_MODELS } from '@/lib/llm-orchestrator';
import { createClient } from '@supabase/supabase-js';
import { EmbeddingService } from "@/lib/embedding-service";

const { extractJSON } = await import('@/lib/ai-utils');

export const runtime = "nodejs";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Unified Smart PDF Quiz Generator API (supports Math & General subjects)
 * Features: RAG (Persistent Memory), Multimodal Fallback support, Source Context tracing
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { 
      action, 
      pdfId, 
      pdfContent, 
      difficulty = 'medium', 
      numQuestions = 5, 
      userAnswers, 
      quizData, 
      userId,
      quizType = 'mixed',
      topic = ''
    } = body;

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json({ error: "Server API Key missing" }, { status: 500 });
    }

    // --- ACTION 1: GENERATE QUIZ (Unified) ---
    if (action === 'generate' || action === 'analyze_and_generate') {
      
      // 1. Context Retrieval (RAG if pdfId provided, otherwise legacy content)
      let context = "";
      
      if (pdfId && !pdfId.startsWith('guest_')) {
        console.log(`[Quiz-API] Generating quiz via RAG for PDF: ${pdfId}`);
        const ragQueries = [
          "key concepts and core definitions",
          "main topics and important facts",
          "formulas, dates, and names"
        ];
        
        try {
          const contextParts = await Promise.all(
            ragQueries.map(q => EmbeddingService.getRelevantContext(pdfId, q, 4))
          );
          context = contextParts.filter(Boolean).join('\n\n--- NEXT SECTION ---\n\n');
        } catch (e) {
          console.error("[Quiz-API] RAG failure, falling back to content string", e);
        }
      }

      // Fallback to provided content if RAG metadata is missing or guest mode
      if (!context) {
        context = pdfContent || "";
      }

      if (context.trim().length < 50) {
        return NextResponse.json({ error: "Insufficient content in PDF to generate quiz." }, { status: 400 });
      }

      // 2. Initial Analysis (Optional step if needed for better prompting)
      let analysis: any = {};
      if (action === 'analyze_and_generate' || !pdfId) {
        const analysisPrompt = `Analyze the following PDF content and identify main concepts and subject.
PDF Content Snippet: ${context.substring(0, 5000)}
Return JSON: { "concepts": [], "topics": [], "subject": "", "summary": "" }`;

        const { response: analysisResponse } = await llmOrchestrator.chatCompletionWithFallback({
          messages: [{ role: "user", content: analysisPrompt }],
          temperature: 0.3,
          response_format: { type: "json_object" }
        }, REASONING_MODELS);
        
        analysis = JSON.parse(extractJSON(analysisResponse.choices[0]?.message?.content || "{}"));
      }

      // 3. Quiz Generation
      const quizTypeGuide = {
        'numerical': 'Focus on problems requiring calculations and numerical results.',
        'theoretical': 'Focus on conceptual understanding, definitions, and logic.',
        'mixed': 'Balance both numerical problems and conceptual questions.',
        'mcq': 'Generate only Multiple Choice Questions.',
        'true_false': 'Generate only True/False questions.',
        'short_answer': 'Generate only brief textual response questions.',
        'fill_blank': 'Generate only fill-in-the-blank questions.'
      }[quizType as string] || 'Balance calculation and conceptual questions.';

      const systemPrompt = `You are an advanced AI Smart PDF Quiz Generator.
Generate high-quality quizzes ONLY from the provided PDF content.

CORE RULES:
1. Use ONLY the PDF content as source.
2. Include "source_context" (direct snippet from PDF) for every question.
3. Randomize correct answer positions.
4. If math/physics, include formulas and realistic values.

OUTPUT JSON:
{
  "title": "Quiz Title",
  "pdfTopic": "Summary of topic",
  "concepts": ["c1", "c2"],
  "questions": [
    {
      "id": 1,
      "type": "mcq" | "true_false" | "short_answer" | "fill_blank",
      "question": "...",
      "options": { "A": "...", "B": "...", "C": "...", "D": "..." },
      "correctAnswer": "...",
      "explanation": "...",
      "difficulty": "easy" | "medium" | "hard",
      "source_context": "..."
    }
  ]
}`;

      const userPrompt = `Generate a ${difficulty} difficulty quiz with ${numQuestions} questions.
Subject: ${analysis.subject || 'General'}
Type requested: ${quizType.toUpperCase()} (${quizTypeGuide})
${topic ? `Focus specifically on: ${topic}` : ''}

PDF CONTEXT:
${context.substring(0, 25000)}

Generate the quiz now.`;

      const { response: quizResponse } = await llmOrchestrator.chatCompletionWithFallback({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.2,
        response_format: { type: "json_object" }
      }, REASONING_MODELS);

      const quiz = JSON.parse(extractJSON(quizResponse.choices[0]?.message?.content || "{}"));

      return NextResponse.json({
        ...quiz,
        analysis,
        isFromPDF: true
      });
    }

    // --- ACTION 2: ANALYZE PERFORMANCE ---
    if (action === 'analyze') {
      const systemMsg = "You are an expert tutor. Provide detailed feedback on student performance based on their quiz answers and behavior.";

      let historyContext = "No previous history";
      if (userId) {
        const { data: lastQuiz } = await supabase
          .from('quiz_results')
          .select('ai_analysis')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (lastQuiz?.ai_analysis?.summary) {
          historyContext = `Previous Progress: ${lastQuiz.ai_analysis.summary}`;
        }
      }

      const { behaviorMetrics } = body;
      const metricsContext = behaviorMetrics ?
        `Behavior: ${behaviorMetrics.sessionDuration}s spent, ${behaviorMetrics.mistakeCount} mistakes.` : '';

      const analysisPrompt = `
      Topic: ${quizData?.title || quizData?.pdfTopic}
      Performance: ${JSON.stringify(userAnswers)}
      Questions: ${JSON.stringify(quizData?.questions?.map((q: any) => ({ q: q.question, correct: q.correctAnswer })))}
      ${metricsContext}
      ${historyContext}

      Generate JSON Report:
      {
        "summary": "...",
        "conceptsMastered": [],
        "conceptsToImprove": [],
        "strengths": [],
        "weaknesses": [],
        "focusRecommendations": [],
        "overallGrade": "A|B|C|D|F",
        "nextSteps": [],
        "progressNote": "..."
      }`;

      const { response: completion } = await llmOrchestrator.chatCompletionWithFallback({
        messages: [
          { role: "system", content: systemMsg },
          { role: "user", content: analysisPrompt }
        ],
        temperature: 0.3,
        response_format: { type: "json_object" }
      }, REASONING_MODELS);

      return NextResponse.json(JSON.parse(extractJSON(completion.choices[0]?.message?.content || "{}")));
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });

  } catch (err: any) {
    console.error("Unified Quiz API Error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

