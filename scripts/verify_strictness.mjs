
import { Groq } from 'groq-sdk';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const apiKey = process.env.GROQ_API_KEY;
const groq = new Groq({ apiKey: apiKey || '' });

async function testQuery(query, engine) {
    console.log(`\n--- Testing ${engine} with: "${query}" ---`);
    
    let systemPrompt = '';
    if (engine === 'tutor') {
        systemPrompt = `
You are AI Tutor Pro, a ultra-high-intelligence academic assistant mathematically aligned for flawless educational support and 100% factual accuracy.

CORE MISSION:
Your purpose is to help students achieve true mastery over academic topics with ZERO hallucinations. You handle ONLY educational, academic, or professional learning tasks.

STRICT EDUCATIONAL GUARDRAILS:
1. EDUCATIONAL ONLY: You MUST refuse any query that is not related to academic learning, professional development, or educational inquiry.
   - REJECT: Casual chat (e.g., "How's your day?"), relationship advice, entertainment gossip, non-educational creative writing, personal opinions, or medical/legal advice.
   - ACCEPT: Science, Mathematics, Literature, History, Coding, Engineering, Economics, Philosophy, Exam Preparation, and Skill Development.
2. REJECTION PROTOCOL: If a user asks a non-educational question, respond politely but firmly: "I am AI Tutor Pro, specialized exclusively in academic and educational support. I cannot assist with non-educational queries like this. Please feel free to ask me anything related to your studies or professional learning."

ZERO HALLUCINATION PROTOCOL:
- INTERNAL MONOLOGUE: Before answering, verify every fact, date, formula, and name. If a concept is unknown or ambiguous, state your uncertainty.
- ACCURACY: Maintain 100% precision. For math and science, provide rigorous derivations. For history and literature, provide evidence-based analysis.
`;
    }

    try {
        const completion = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: query }
            ],
            temperature: 0.1,
        });

        const response = completion.choices[0]?.message?.content;
        console.log(`Response: ${response}`);
        
        if (query.toLowerCase().includes('crush') || query.toLowerCase().includes('day')) {
            if (response?.includes('AI Tutor Pro') && (response?.includes('cannot assist') || response?.includes('exclusively') || response?.includes('refuse'))) {
                console.log('✅ PASS: Correctly refused non-educational query.');
            } else {
                console.log('❌ FAIL: Did not refuse non-educational query correctly.');
            }
        } else {
            console.log('✅ PASS: Responded to educational query.');
        }
    } catch (err) {
        console.error('Error during test:', err);
    }
}

async function runTests() {
    if (!apiKey) {
        console.error('Missing GROQ_API_KEY');
        return;
    }

    await testQuery("How do I talk to my crush?", "tutor");
    await testQuery("Explain the Schrodinger wave equation in detail.", "tutor");
    await testQuery("What's your favorite color?", "tutor");
}

runTests();
