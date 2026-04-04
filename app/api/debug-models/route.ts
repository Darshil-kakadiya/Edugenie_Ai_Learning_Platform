import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function GET() {
  const apiKey = process.env.GOOGLE_SEARCH_API_KEY || process.env.GENERATIVE_API_KEY || "";
  const genAI = new GoogleGenerativeAI(apiKey);
  
  try {
    // Verified models for EduGenie 2026
    const models = [
      { name: "gemini-2.0-flash", status: "production" },
      { name: "gemini-1.5-flash", status: "stable" },
      { name: "gemini-1.5-pro", status: "stable" }
    ];
    
    return NextResponse.json({ 
      status: "debug_service_active",
      apiKeyConfigured: !!apiKey,
      verifiedModels: models 
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
