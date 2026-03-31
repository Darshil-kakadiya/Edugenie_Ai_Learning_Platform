import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:3000/api/code-assistant';

async function testAPI() {
    console.log('🚀 Starting API Route Verification...\n');
    console.log('NOTE: Ensure the dev server is running at http://localhost:3000\n');

    try {
        // 1. Test Chat
        console.log('Testing Chat API...');
        const chatRes = await fetch(BASE_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'chat',
                topic: 'What is a closure in JavaScript?',
                code: 'function outer() { const x = 10; return function inner() { console.log(x); } }',
                language: 'javascript',
                history: []
            })
        });
        const chatData = await chatRes.json();
        console.log('Chat Status:', chatRes.status);
        console.log('Chat Response Length:', chatData.content?.length || 0);
        console.log('Chat Suggestions:', chatData.suggestions);

        // 2. Test Generate Challenge
        console.log('\nTesting Generate Challenge API...');
        const challengeRes = await fetch(BASE_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'generate_challenge',
                topic: 'Arrays',
                language: 'python'
            })
        });
        const challengeData = await challengeRes.json();
        console.log('Challenge Status:', challengeRes.status);
        console.log('Challenge Title:', challengeData.title);

        // 3. Test Validate Code
        console.log('\nTesting Validate Code API...');
        const validateRes = await fetch(BASE_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'validate_code',
                code: 'print("API Validate Test")',
                language: 'python'
            })
        });
        const validateData = await validateRes.json();
        console.log('Validate Status:', validateRes.status);
        console.log('Validate Data:', validateData);

    } catch (err: any) {
        console.error('❌ API Test Failed (Is the dev server running?):', err.message);
    }
}

testAPI();
