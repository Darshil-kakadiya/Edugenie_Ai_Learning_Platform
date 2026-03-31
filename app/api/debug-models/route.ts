import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function GET() {
  const genAI = new GoogleGenerativeAI(process.env.GOOGLE_SEARCH_API_KEY || "");
  try {
    const models = [];
    const result = await genAI.listModels();
    return NextResponse.json({ models: result.models });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
