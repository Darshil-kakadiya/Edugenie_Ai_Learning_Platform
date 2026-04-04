import { extractJSON } from './lib/ai-utils';

const testCases = [
    {
        name: "Truncated Object",
        input: '{"topic": "Physics", "explanation": "Gravity is...',
        expected: '{"topic": "Physics", "explanation": "Gravity is..."}' 
    },
    {
        name: "Truncated Array",
        input: '[{"id": 1, "text": "Hello"}, {"id": 2',
        expected: '[{"id": 1, "text": "Hello"}, {"id": 2}]'
    },
    {
        name: "Markdown Nested JSON",
        input: "Here is your JSON: ```json\n{\"score\": 85}\n``` hope that helps!",
        expected: '{"score": 85}'
    }
];

testCases.forEach(tc => {
    try {
        const result = extractJSON(tc.input);
        console.log(`[TEST] ${tc.name}`);
        console.log(`Input:  ${tc.input}`);
        console.log(`Result: ${result}`);
        // Simple verification - try to parse it
        JSON.parse(result);
        console.log('Verification: ✅ Valid JSON');
    } catch (e) {
        console.log(`Verification: ❌ Invalid JSON - ${e.message}`);
    }
    console.log('---');
});
