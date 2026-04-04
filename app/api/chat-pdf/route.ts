import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseClient';
import { llmOrchestrator, VISION_MODELS } from '@/lib/llm-orchestrator';
import { EmbeddingService } from '@/lib/embedding-service';
import { scrubPII } from '@/lib/pii-scrubber';

export async function POST(request: NextRequest) {
  try {
    let { 
      message, 
      files, 
      conversationHistory, 
      images, // Unified multimodal support
      continue: continueRequest 
    } = await request.json();

    // 0. Safety: Limit images to first 5 (Model constraint)
    if (images && Array.isArray(images) && images.length > 5) {
      console.warn(`[Chat-PDF] Truncating ${images.length} images to 5`);
      images = images.slice(0, 5);
    }

    const maxOutputTokens = 2000;
    const maxChunks = 4;
    const continueMarker = '[[CONTINUE]]';
    const isMultimodal = images && images.length > 0;
    
    const fileNames = files?.map((f: any) => f.name).join(', ') || 'selected documents';

    // 1. Context Retrieval (RAG if processed, otherwise legacy)
    let context = '';
    const processedFiles = files?.filter((f: any) => f.id && !f.id.startsWith('guest_')) || [];
    
    if (processedFiles.length > 0) {
      console.log(`[Chat-PDF] Performing Semantic Retrieval for ${processedFiles.length} files`);
      const contextPromises = processedFiles.map((f: any) => 
        EmbeddingService.getRelevantContext(f.id, message || "Summary of current section")
      );
      const contexts = await Promise.all(contextPromises);
      context = contexts.filter(c => c).join('\n\n=== NEXT DOCUMENT ===\n\n');
    }

    // Fallback if no context found via RAG or for guest/unprocessed files
    if (!context) {
      console.log("[Chat-PDF] Falling back to direct text extraction (RAG missing or guest doc)");
      context = files?.map((f: any, idx: number) => {
        const content = typeof f.content === 'string' ? f.content : '';
        // Budgeting for large files to avoid context overflow in legacy mode
        return `\n\n=== DOCUMENT ${idx + 1}: ${f.name} ===\n${content.slice(0, 15000)}`;
      }).join('\n') || '';
    }

    // 2. System Prompt Build
    // Scrub PII from context to protect data before sending to LLM
    const scrubbedContext = scrubPII(context);

    const systemPrompt = `You are an advanced AI PDF Tutor system${isMultimodal ? ' with Visual Intelligence' : ''}.

Your job is to answer user questions based ONLY on the provided document content with 98–100% accuracy.

PRIVACY & SECURITY PROTOCOL:
- SILENTLY IGNORE sensitive data (ID numbers, passwords, bank details, private contact info).
- Do NOT expose this sensitive data in your responses.

KNOWLEDGE PROCESSING:
- Internalize headings, concepts, and definitions.
- For images/scanned pages: Analyze diagrams, tables, and handwritten notes.
- Build a semantic understanding to match the user's specific query.

QUESTION ANSWERING & GROUNDING RULES:
- Search ONLY within the provided documents. Do NOT use outside knowledge.
- If the answer is not in the text/images, say: "This information is not available in the uploaded PDF."
- Avoid hallucinations. Use simple, clear language.
- CITATION: Reference [Page X] markers or specific Document Names if possible.

ANSWER FORMAT:
1. START with a direct, concise answer.
2. FOLLOW with a detailed explanation.
3. USE bullet points, examples from the text, or a short summary to enhance readability.

PROCESSED DOCUMENT CONTEXT:
${scrubbedContext}`;

    // 3. Select Model & Prepare Messages Array
    const messages: any[] = [
      { role: 'system', content: systemPrompt }
    ];

    // Scrub history to prevent leakage
    const recentHistory = Array.isArray(conversationHistory) ? conversationHistory.slice(-12).map((msg: any) => ({
      ...msg,
      content: scrubPII(msg.content || msg.text || '')
    })) : [];
    messages.push(...recentHistory);

    const scrubbedMessage = scrubPII(message || "Summarize the key points.");

    if (isMultimodal) {
      // Multimodal Message Format
      const contentParts: any[] = [
        { 
          type: "text", 
          text: scrubbedMessage || "Analyze these pages and relate them to our study goals." 
        }
      ];
      images.forEach((img: string) => {
        contentParts.push({
          type: "image_url",
          image_url: { url: img.startsWith('data:') ? img : `data:image/jpeg;base64,${img}` }
        });
      });
      messages.push({ role: 'user', content: contentParts });
    } else {
      // Standard Text Format
      const userContent = continueRequest 
        ? 'Continue from your last response without repeating. Finish any incomplete code or lists.' 
        : scrubbedMessage;
      messages.push({ role: 'user', content: userContent });
    }

    const callAI = async (activeMessages: any[]) => {
      const { response } = await llmOrchestrator.chatCompletionWithFallback({
        messages: activeMessages,
        temperature: 0.1, // High accuracy grounding
        max_tokens: maxOutputTokens,
        top_p: 1,
        stream: false
      }, isMultimodal ? VISION_MODELS : undefined);
      
      return {
        text: response.choices[0]?.message?.content || '',
        finishReason: response.choices[0]?.finish_reason || ''
      };
    };

    let combinedText = '';
    let result = await callAI(messages);
    let rawText = result.text;

    if (!rawText) {
      return NextResponse.json({ error: 'AI returned an empty response' }, { status: 500 });
    }

    const stripContinue = (text: string) => text.replace(new RegExp(`${continueMarker}\\s*$`, 'i'), '').trimEnd();
    
    let chunkCount = 1;
    let needsMore = rawText.trimEnd().endsWith(continueMarker) || result.finishReason === 'length';
    
    while (needsMore && chunkCount < maxChunks) {
      combinedText += stripContinue(rawText) + '\n\n';
      messages.push({ role: 'assistant', content: stripContinue(rawText) });
      messages.push({ role: 'user', content: 'continue' });
      result = await callAI(messages);
      rawText = result.text;
      chunkCount += 1;
      if (!rawText) break;
      needsMore = rawText.trimEnd().endsWith(continueMarker) || result.finishReason === 'length';
    }

    combinedText += stripContinue(rawText);

    return NextResponse.json({ 
      response: combinedText.trim(), 
      hasMore: needsMore && chunkCount >= maxChunks 
    });

  } catch (error: any) {
    console.error('Error in unified chat-pdf API:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process chat request' },
      { status: 500 }
    );
  }
}

