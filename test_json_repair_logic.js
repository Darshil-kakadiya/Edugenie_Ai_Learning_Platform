/**
 * Logic copied from lib/ai-utils.ts for verification.
 */
const sanitizeJSON = (json) => {
    return json
        .replace(/,\s*([\]\}])/g, '$1') // Remove trailing commas
        .replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":'); // Quote unquoted keys
};

const extractJSON = (text) => {
    if (!text) return '[]';
    const markdownRegex = /```(?:json|graph|flowchart)?\s*([\s\S]*?)```/gi;
    let match;
    let bestBlock = text;
    while ((match = markdownRegex.exec(text)) !== null) {
        const block = match[1].trim();
        if (block.startsWith('{') || block.startsWith('[')) {
            bestBlock = block;
            break; 
        }
    }
    let clean = bestBlock;
    const startIdx = clean.search(/[\[\{]/);
    if (startIdx === -1) {
        const trimmed = clean.trim();
        if (/^(true|false|null|[-+]?\d+(\.\d+)?([eE][-+]?\d+)?)$/.test(trimmed)) return trimmed;
        return '[]';
    }
    const stack = [];
    let inString = false;
    let escaped = false;
    for (let i = startIdx; i < clean.length; i++) {
        const char = clean[i];
        if (inString) {
            if (escaped) {
                escaped = false;
            } else if (char === '\\') {
                escaped = true;
            } else if (char === '"') {
                inString = false;
            }
        } else {
            if (char === '"') {
                inString = true;
            } else if (char === '{' || char === '[') {
                stack.push(char === '{' ? '}' : ']');
            } else if (char === '}' || char === ']') {
                if (stack.length > 0 && stack[stack.length - 1] === char) {
                    stack.pop();
                    if (stack.length === 0) {
                        return sanitizeJSON(clean.substring(startIdx, i + 1));
                    }
                }
            }
        }
    }
    let repaired = clean.substring(startIdx);
    if (inString) repaired += '"';
    while (stack.length > 0) repaired += stack.pop();
    return sanitizeJSON(repaired);
};

const testCases = [
    {
        name: "Truncated Object",
        input: '{"topic": "Physics", "explanation": "Gravity is...',
        expected: '{"topic":"Physics","explanation":"Gravity is..."}' 
    },
    {
        name: "Truncated Array",
        input: '[{"id": 1, "text": "Hello"}, {"id": 2',
        expected: '[{"id":1,"text":"Hello"},{"id":2}]'
    },
    {
        name: "Markdown Nested JSON",
        input: "Here is your JSON: ```json\n{\"score\": 85}\n``` hope that helps!",
        expected: '{"score":85}'
    },
    {
        name: "Unquoted keys",
        input: '{ topic: "Biology" }',
        expected: '{"topic":"Biology"}'
    },
    {
        name: "Trailing comma",
        input: '[1, 2, 3, ]',
        expected: '[1, 2, 3]'
    }
];

testCases.forEach(tc => {
    try {
        const result = extractJSON(tc.input);
        console.log(`[TEST] ${tc.name}`);
        console.log(`Input:  ${tc.input}`);
        console.log(`Result: ${result}`);
        JSON.parse(result);
        console.log('Verification: ✅ Valid JSON');
    } catch (e) {
        console.log(`Verification: ❌ Invalid JSON - ${e.message}`);
    }
    console.log('---');
});
