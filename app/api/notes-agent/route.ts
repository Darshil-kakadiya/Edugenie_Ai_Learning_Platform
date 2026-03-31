import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseClient';
import { llmOrchestrator, REASONING_MODELS, VISION_MODELS } from '@/lib/llm-orchestrator';
import { EmbeddingService } from '@/lib/embedding-service';

export async function POST(req: NextRequest) {
  try {
    const { 
      mode, // 'DOCUMENT_MODE', 'TOPIC_MODE', or 'ACTIVE_NOTES'
      goal = 'NOTES', // 'NOTES' or 'QUIZ'
      query, // User query, topic, or raw content
      files, // Array of file objects { id, name, content }
      difficulty = 'Intermediate', // Beginner, Intermediate, Advanced
      offline = false
    } = await req.json();

    let context = '';
    let isMultimodal = false;
    let images: string[] = [];

    // 1. Resolve Context based on Mode
    if (mode === 'DOCUMENT_MODE' && files && files.length > 0) {
      const processedFiles = files.filter((f: any) => f.id && !f.id.startsWith('guest_'));
      
      if (processedFiles.length > 0) {
        // Use RAG for processed files (only if they are valid UUIDs)
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        
        const contextPromises = processedFiles
          .filter((f: any) => uuidRegex.test(f.id))
          .map((f: any) => EmbeddingService.getRelevantContext(f.id, query || "Comprehensive overview for notes"));
          
        if (contextPromises.length > 0) {
          const contexts = await Promise.all(contextPromises);
          context = contexts.filter(c => c).join('\n\n---\n\n');
        }
      }

      // Fallback/Direct content for small or guest files
      if (!context) {
        context = files.map((f: any) => `Document: ${f.name}\nContent: ${f.content || ''}`).join('\n\n');
      }

      // Check for images (scanned PDFs)
      const scannedPdfs = files.filter((f: any) => f.is_scanned && f.page_images);
      if (scannedPdfs.length > 0) {
        isMultimodal = true;
        images = scannedPdfs.flatMap((f: any) => f.page_images).slice(0, 5); // Limit for model
      }
    } else if (mode === 'ACTIVE_NOTES') {
      context = query || ''; // If ACTIVE_NOTES, query contains the editor content
    } else {
      context = query || 'General knowledge';
    }

    // 2. Build the Persona-based System Prompt
    let systemPrompt = '';
    
    if (goal === 'QUIZ') {
      systemPrompt = `
        You are an AI Quiz Generator Agent.

        STRICT RULE:
        - NEVER ask user for topic if document context is provided.
        - ALWAYS generate the quiz directly from the given content.

        INPUT TYPE DETECTION:
        1. If "DOCUMENT_CONTENT" is present:
           → This is DOCUMENT MODE. Generate FULL quiz from it. DO NOT ask questions.
        2. If only topic is given:
           → This is TOPIC MODE. Generate quiz from your library of knowledge.

        QUIZ REQUIREMENTS:
        - Generate 5-10 questions.
        - Include MCQs (with options + correct answer), Short answers, and True/False.
        - Add 1-2 difficult "Deep Thinking" questions.
        - Difficulty: ${difficulty}
        
        OUTPUT FORMAT (Strict HTML for Tiptap):
        1. Title: <h1>Quiz: [Topic Name]</h1>
        2. Questions:
           - Use <h3> for question number and text.
           - For MCQs, use <ul> with <li> for options.
        3. Answer Key:
           - At the very end, add a <hr> followed by "MASTER ANSWER KEY".
           - Provide clear, academic explanations for each answer.
        
        DOCUMENT_CONTENT:
        ${context.slice(0, 50000)}
      `;
    } else {
      systemPrompt = `
        You are an Advanced AI Notes Generator Agent.

        ━━━━━━━━━━━━━━━━━━━━━━━
        🎯 CORE TASK
        ━━━━━━━━━━━━━━━━━━━━━━━
        Generate COMPLETE, DETAILED, and STRUCTURED NOTES from the given input.
        The input may be:
        - Partial PDF content (chunked text)
        - Syllabus (bullet points)
        - Full document (Text, DOCX, or Image scan)
        - Topic name

        ━━━━━━━━━━━━━━━━━━━━━━━
        ⚠️ CRITICAL RULE (VERY IMPORTANT)
        ━━━━━━━━━━━━━━━━━━━━━━━
        - NEVER refuse to generate notes.
        - NEVER say "content is missing" or "I cannot generate notes".
        - ALWAYS generate the BEST POSSIBLE notes.
        - Even if content is incomplete or only headings are available, you MUST expand using your knowledge to provide a full academic experience.

        ━━━━━━━━━━━━━━━━━━━━━━━
        🧠 SMART CONTENT HANDLING
        ━━━━━━━━━━━━━━━━━━━━━━━
        IF full content available: → Use it fully.
        IF partial content: → Use available content + Expand logically using your deep knowledge.
        IF only headings/syllabus: → Convert each point into FULL detailed academic explanation.

        ━━━━━━━━━━━━━━━━━━━━━━━
        📘 DOCUMENT PROCESSING
        ━━━━━━━━━━━━━━━━━━━━━━━
        - Detect real chapter names if available.
        - If not available: → Create meaningful chapter titles from content.
        - Expand ALL topics found.
        - DO NOT skip any point.

        ━━━━━━━━━━━━━━━━━━━━━━━
        📝 OUTPUT FORMAT (STRICT HTML FOR TIPTAP)
        ━━━━━━━━━━━━━━━━━━━━━━━
        Use the following structure exactly (mapped to HTML):

        <h1>Chapter / Topic: [Name]</h1>

        <h2>Introduction</h2>
        <blockquote>(Short academic overview)</blockquote>

        <h2>[Subtopic Name]</h2>
        <ul>
          <li><strong>Definition:</strong> [Detailed academic definition]</li>
          <li><strong>Detailed Explanation:</strong> [Comprehensive analysis and breakdown]</li>
          <li><strong>Example:</strong> [Illustrative academic or practical example]</li>
          <li><strong>Real-life Application:</strong> [How this concept applies in the real world]</li>
          <li><mark>⭐ Important Points:</mark> [Crucial takeaways for exams/mastery]</li>
        </ul>

        (Repeat for ALL topics/subtopics)

        <hr/>
        <h2>Summary</h2>
        <p>[Final conclusive wrap-up]</p>

        ━━━━━━━━━━━━━━━━━━━━━━━
        🎨 DIAGRAM RULE
        ━━━━━━━━━━━━━━━━━━━━━━━
        - DO NOT output raw \`\`\`mermaid\`\`\` code.
        - Use: Simple ASCII diagrams (inside <pre> tags) OR Explain the diagram in clear text.

        ━━━━━━━━━━━━━━━━━━━━━━━
        🔁 CONTINUATION RULE
        ━━━━━━━━━━━━━━━━━━━━━━━
        If you are about to reach the token limit or the response stops:
        → End EXACTLY with: ⏭ CONTINUE FROM: [Topic Name]

        Next response:
        → Continue from same place.
        → DO NOT repeat previous content or headers.

        ━━━━━━━━━━━━━━━━━━━━━━━
        🚀 PERSONA
        ━━━━━━━━━━━━━━━━━━━━━━━
        Write like a topper-level academic assistant. Use professional, clear, and engaging language. 
        Focus on clarity, depth, and "exam-ready" formatting.

        DEPTH MODE: ${difficulty}
        DOCUMENT_CONTENT / CONTEXT:
        ${context.slice(0, 50000)}
      `;
    }

    const userPrompt = goal === 'QUIZ'
      ? `Generate a high-level academic quiz for: "${mode === 'ACTIVE_NOTES' ? 'the provided notes' : query}".`
      : `Generate full chapter-wise topper notes for: "${query}".`;

    // 3. Model Sequence & Fallback Logic
    let modelSequence = isMultimodal ? VISION_MODELS : REASONING_MODELS;

    // Filter by offline intent
    if (offline) {
      modelSequence = modelSequence.filter(m => m.provider === 'local');
    } else {
      modelSequence = modelSequence.filter(m => m.provider !== 'local');
    }

    // 4. Call LLM Orchestrator
    const { response, modelUsed, providerUsed } = await llmOrchestrator.chatCompletionWithFallback({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.3,
      max_tokens: 4000,
    }, modelSequence);

    const result = response.choices[0]?.message?.content || '';

    return NextResponse.json({
      notes: result,
      modelUsed,
      providerUsed,
      metadata: { mode, goal, query: query?.slice(0, 100), difficulty, timestamp: new Date().toISOString() }
    });

  } catch (error: any) {
    console.error('Error in Notes Agent API:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

