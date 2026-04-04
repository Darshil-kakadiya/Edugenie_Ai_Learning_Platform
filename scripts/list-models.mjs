
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: '.env.local' });

async function listAllModels() {
  const apiKey = process.env.GENERATIVE_API_KEY || '';
  if (!apiKey) {
    console.error("No API key found");
    return;
  }

  // The @google/generative-ai SDK version 0.24.1 
  // doesn't have listModels directly. 
  // We need to use the REST API manually or use the listModels tool if available.
  
  console.log("Using API Key:", apiKey.substring(0, 8) + "...");
  
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    const data = await response.json();
    
    if (data.error) {
       console.error("Error from API:", data.error);
    } else {
       console.log("Available Models:");
       data.models?.forEach(m => console.log(`- ${m.name}`));
    }

  } catch (error) {
    console.error("Error listing models:", error);
  }
}

listAllModels();
