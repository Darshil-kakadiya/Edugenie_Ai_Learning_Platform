
const { Groq } = require('groq-sdk');

// Mock data
const mockReq = {
  json: async () => ({
    engineId: 'STUDY_ENGINE',
    featureId: 'mcq_generation',
    prompt: 'Photosynthesis',
    context: 'Photosynthesis is a process used by plants and other organisms to convert light energy into chemical energy.'
  })
};

async function testRoute() {
  try {
    const { engineId, featureId, prompt, context } = await mockReq.json();
    console.log(`Testing Engine: ${engineId}, Feature: ${featureId}`);

    let systemPrompt = `You are an advanced Academic AI Engine.`;

    // Simulated Engine 8: Study Engine logic from route.ts
    if (engineId === 'STUDY_ENGINE') {
      let studyInstruction = "Generate high-quality academic questions and explanations.";
      switch (featureId) {
        case 'mcq_generation':
        case 'quiz_mode':
          studyInstruction = "Generate 5 rigorous Multiple Choice Questions. Output as HTML. Use <strong> for the question, an ordered list (<ol type='A'>) for options, and explicitly highlight the correct answer and a brief explanation below each.";
          break;
        case 'flashcard_mode':
          studyInstruction = "Generate 10 concise Flashcards. Format as HTML. Use <h3> for the 'Front' (Concept) and <p> for the 'Back' (Definition). Use <hr> to separate cards.";
          break;
        case 'viva_questions':
          studyInstruction = "Generate 5 difficult, open-ended academic Viva/Interview questions designed to test deep conceptual understanding. Provide a bulleted rubric of what a 'perfect answer' should include.";
          break;
        case 'revision_notes':
          studyInstruction = "Generate ultra-condensed, high-yield revision notes. Use bullet points and bolding heavily. Omit fluff. Focus entirely on formulas, core tenets, and critical facts.";
          break;
        case 'mark_questions':
          studyInstruction = "Generate an exam paper section with progressive difficulty: Two 2-mark questions (short answer), Two 5-mark questions (medium explanation), and One 10-mark question (long-form essay).";
          break;
        case 'answer_explanation':
          studyInstruction = "Act as an expert tutor. Provide a step-by-step, thorough academic explanation for the provided topic or question. Highlight key logic and potential pitfalls.";
          break;
        default:
          studyInstruction = "Generate high-yield academic revision notes and sample questions for the provided topic.";
      }

      systemPrompt = `
            You are an exam specialized AI Tutor.
            Feature: ${featureId}.
            ${studyInstruction}
            
            Output MUST be strictly RAW HTML optimized for Tiptap. Do not wrap in markdown \`\`\`html blocks.
            Context: ${context || ''}
            Topic: ${prompt || ''}
        `;
    }

    console.log("System Prompt Generated Successfully:");
    console.log(systemPrompt);
    
    // Check if the prompt contains expected elements
    if (systemPrompt.includes('Multiple Choice Questions') && systemPrompt.includes('mcq_generation')) {
        console.log("✅ Feature ID mapping correct for mcq_generation");
    } else {
        console.log("❌ Feature ID mapping failed for mcq_generation");
    }

  } catch (error) {
    console.error("❌ Test failed:", error);
  }
}

testRoute();
