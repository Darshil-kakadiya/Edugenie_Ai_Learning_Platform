
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: '.env.local' });

async function listModels() {
  const apiKey = process.env.GENERATIVE_API_KEY || process.env.GOOGLE_SEARCH_API_KEY;
  if (!apiKey) {
    console.error("No API key found");
    return;
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  
  try {
    // Note: listModels is not directly on genAI in some versions of the SDK
    // It's usually part of the generative service 
    // In @google/generative-ai, there isn't a direct listModels method on the main class 
    // but we can try to fetch it via the REST API or just test a few model names.
    
    const modelsToTest = [
      'gemini-1.5-pro',
      'gemini-1.5-flash',
      'gemini-1.5-pro-latest',
      'gemini-1.5-flash-latest',
      'gemini-2.0-flash-exp'
    ];

    console.log("Testing Gemini models...");
    for (const modelName of modelsToTest) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent("test");
        console.log(`✅ ${modelName} is WORKING`);
      } catch (err) {
        console.log(`❌ ${modelName} failed: ${err.message}`);
      }
    }

  } catch (error) {
    console.error("Error testing models:", error);
  }
}

listModels();
