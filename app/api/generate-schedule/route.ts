import { NextResponse } from "next/server";
import { llmOrchestrator, FAST_MODELS } from '@/lib/llm-orchestrator';
import { createClient } from '@supabase/supabase-js';
const { extractJSON } = await import('@/lib/ai-utils');

export const runtime = "nodejs";

// Initialize Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    // Expect userId + accessToken for RLS
    const { action, prompt, schedule, id, name, userId, accessToken } = body;

    // --- 1. AI GENERATION (Refactored to Orchestrator) ---
    if (action === "generate") {
      const systemPrompt = `
        You are a strict JSON generator. 
        Output ONLY a valid JSON Array. 
        Do not output Markdown (no \`\`\`).
        Use double quotes (") for all keys and strings. No single quotes.
        Schema: [{ "time": "hh:mm tt/ap", "activity": "string", "status": "PENDING", "day": "string (optional)" }]
        RULES: 
        1. If request implies multiple days, include "day" field.
        2. If single day, OMIT "day".
      `;

      const { response } = await llmOrchestrator.chatCompletionWithFallback({
        messages: [
          { role: "system", content: systemPrompt }, 
          { role: "user", content: prompt }
        ],
        temperature: 0.1, 
      }, FAST_MODELS);

      const content = response.choices[0]?.message?.content || "";
      const generatedSchedule = JSON.parse(extractJSON(content));
      
      return NextResponse.json({ schedule: generatedSchedule });
    }

    // --- DATABASE OPERATIONS ---
    
    // Security Gate: Check userId + accessToken
    if (!userId || !accessToken) {
      return NextResponse.json({ error: "Unauthorized: No user authenticated." }, { status: 401 });
    }

    const supabaseAuth = createClient(supabaseUrl, supabaseKey, {
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    });

    // FIX: All queries now use 'user_id' instead of 'user_email'

    if (action === "save") {
      const { data, error } = await supabaseAuth
        .from('schedules')
        .insert([{ content: schedule, name: name, user_id: userId }]) // Changed to user_id
        .select()
        .single();
      
      if (error) throw error;
      return NextResponse.json({ data });
    }

    if (action === "load_list") {
      const { data, error } = await supabaseAuth
        .from('schedules')
        .select('id, name, created_at')
        .eq('user_id', userId) // Changed to user_id
        .order('created_at', { ascending: false });
      if (error) throw error;
      return NextResponse.json({ data });
    }

    if (action === "load_one") {
      const { data, error } = await supabaseAuth
        .from('schedules')
        .select('*')
        .eq('id', id)
        .eq('user_id', userId) // Changed to user_id
        .single();
      if (error) throw error;
      return NextResponse.json({ data });
    }

    if (action === "update") {
      const { error } = await supabaseAuth
        .from('schedules')
        .update({ content: schedule, name: name })
        .eq('id', id)
        .eq('user_id', userId); // Changed to user_id
      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    if (action === "delete") {
      const { error } = await supabaseAuth
        .from('schedules')
        .delete()
        .eq('id', id)
        .eq('user_id', userId); // Changed to user_id
      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });

  } catch (error: any) {
    console.error("API Error:", error);
    return NextResponse.json({ error: error.message || "Server Error" }, { status: 500 });
  }
}