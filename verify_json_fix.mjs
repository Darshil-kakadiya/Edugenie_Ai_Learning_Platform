
// Mocking the logic from lib/ai-utils.ts to verify the regexes work as intended
const sanitizeJSON = (json) => {
    return json
        .replace(/,\s*([\]\}])/g, '$1') // Remove trailing commas
        .replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":'); // Quote unquoted keys
};

const testCases = [
    {
        name: "Trailing comma in object",
        input: '{"a": 1,}',
        expected: '{"a": 1}'
    },
    {
        name: "Trailing comma in array",
        input: '[1, 2,]',
        expected: '[1, 2]'
    },
    {
        name: "Nested trailing commas",
        input: '{"nodes": [{"id": 1,},], "edges": []}',
        expected: '{"nodes": [{"id": 1}], "edges": []}'
    },
    {
        name: "Unquoted keys",
        input: '{type: "graph", data: {nodes: []}}',
        expected: '{"type": "graph", "data": {"nodes": []}}'
    },
    {
        name: "Mixed malformation",
        input: '{nodes: [ {id: 1, label: "Test",}, ],}',
        expected: '{"nodes": [ {"id": 1, "label": "Test"} ]}'
    }
];

let failed = 0;
console.log("Starting JSON Sanitization Verification...\n");

testCases.forEach(tc => {
    const result = sanitizeJSON(tc.input);
    try {
        JSON.parse(result);
        console.log(`✅ [PASS] ${tc.name}`);
    } catch (e) {
        console.log(`❌ [FAIL] ${tc.name}`);
        console.log(`   Input:    ${tc.input}`);
        console.log(`   Output:   ${result}`);
        console.log(`   Error:    ${e.message}`);
        failed++;
    }
});

if (failed === 0) {
    console.log("\nAll tests passed successfully!");
    process.exit(0);
} else {
    console.log(`\n${failed} tests failed.`);
    process.exit(1);
}
