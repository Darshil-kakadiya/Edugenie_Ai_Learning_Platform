
import { extractJSON, stripMarkdown } from './lib/ai-utils.ts';

const testCases = [
    '{"a": 1} extra',
    'Here is the JSON: ```json\n{"a": 1}\n``` and more.',
    'true bar',
    'null bar',
    '1234 bar',
    '{}  X',
    '{"content": "It\'s a message"}',
    '{"content": "Nested { braces }"}',
    'Truncated {"a": 1',
];

console.log('Testing extractJSON:\n');
testCases.forEach((tc, i) => {
    try {
        const result = extractJSON(tc);
        console.log(`Test ${i + 1}: Input: "${tc.replace(/\n/g, '\\n')}"`);
        console.log(`       Output: "${result}"`);
        JSON.parse(result);
        console.log('       Status: OK\n');
    } catch (e) {
        console.log(`       Status: FAIL - ${e.message}\n`);
    }
});
