
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function listModels(apiKey) {
  if (!apiKey) {
    console.error("No API key found");
    return;
  }
  
  console.log("Testing API Key:", apiKey.substring(0, 8) + "...");
  
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    const data = await response.json();
    
    if (data.error) {
       console.error("Error from API:", data.error.message);
    } else {
       console.log("SUCCESS! Available Models:");
       data.models?.slice(0, 5).forEach(m => console.log(`- ${m.name}`));
    }

  } catch (error) {
    console.error("Error listing models:", error);
  }
}

async function start() {
    console.log("--- Testing GENERATIVE_API_KEY ---");
    await listModels(process.env.GENERATIVE_API_KEY);
    console.log("\n--- Testing GOOGLE_SEARCH_API_KEY ---");
    await listModels(process.env.GOOGLE_SEARCH_API_KEY);
}

start();
