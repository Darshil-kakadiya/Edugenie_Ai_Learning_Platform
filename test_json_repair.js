const { extractJSON } = require('./lib/ai-utils');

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
    const result = extractJSON(tc.input);
    console.log(`[TEST] ${tc.name}`);
    console.log(`Input:  ${tc.input}`);
    console.log(`Result: ${result}`);
    console.log('---');
});
