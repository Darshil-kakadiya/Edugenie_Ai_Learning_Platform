import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSmartSearch } from '@/lib/hybridSearch';
import { llmOrchestrator, REASONING_MODELS } from '@/lib/llm-orchestrator';

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: NextRequest) {
    try {
        const { topics } = await req.json();

        if (!topics || !Array.isArray(topics) || topics.length === 0) {
            return NextResponse.json({ error: 'At least one topic is required' }, { status: 400 });
        }

        const results = [];

        for (const topic of topics) {
            // 1. Check Cache
            const { data: cached } = await supabase
                .from('search_cache')
                .select('*')
                .eq('topic', topic.trim().toLowerCase())
                .single();

            if (cached) {
                results.push({
                    topic,
                    notes: cached.notes,
                    website_link: cached.website_link,
                    video_link: cached.video_link,
                    engine: cached.source_engine,
                    cached: true
                });
                continue;
            }

            // 2. Hybrid Search
            const { web, video } = await getSmartSearch(topic);

            // 3. Generate Notes with LLM
            const prompt = `
        You are an elite academic researcher and AI Tutor Pro. 
        
        TASK: Generate a high-quality, professional study dossier on the topic: "${topic}".
        
        STRICT EDUCATIONAL RULE:
        - If the topic "${topic}" is NOT academic, educational, or professional-learning related (e.g., casual chat, entertainment, non-educational pop culture, personal advice), you MUST refuse.
        - Refusal message should start with: "N/A: This topic does not meet the academic/educational standards of AI Tutor Pro." followed by a brief 1-sentence explanation.
        
        IF ACADEMIC, FOLLOW THESE STRUCTURE RULES:
        1. Use <h1> for the Main Topic Title.
        2. Use <h2> for major sections (e.g., "Types of...", "Common Applications").
        3. For classifications, use a bulleted list where each item starts with <strong>Title</strong>: followed by description.
        4. Use <code> for technical functions, commands, or code snippets.
        5. Use simple <ul> and <li> for lists.
        
        STYLE:
        - Professional, concise, academic textbook style. No conversational filler.
        - 100% factual accuracy. Zero hallucinations.
        
        CONTEXT:
        Web: ${web?.title} - ${web?.content}
        Video: ${video?.title} - ${video?.content}
        
        Output ONLY the HTML content. No markdown wrappers (\`\`\`html).
      `;

            const { response } = await llmOrchestrator.chatCompletionWithFallback({
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.3, 
            }, REASONING_MODELS);

            let notes = response.choices[0]?.message?.content || 'Failed to generate notes.';

            // Clean output of markdown block syntax if LLM ignored the rule
            notes = notes.replace(/```html/g, '').replace(/```/g, '').trim();

            // 4. Save to Cache
            const newEntry = {
                topic: topic.trim().toLowerCase(),
                notes,
                website_link: web?.link || '',
                video_link: video?.link || '',
                source_engine: web?.engine || 'unknown'
            };

            await supabase.from('search_cache').insert([newEntry]);

            results.push({
                topic,
                notes,
                website_link: web?.link,
                video_link: video?.link,
                engine: web?.engine,
                cached: false
            });
        }

        return NextResponse.json({ results });

    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
