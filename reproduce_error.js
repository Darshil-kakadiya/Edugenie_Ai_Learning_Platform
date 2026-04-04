
// Mocking the environment if needed or just testing the logic
const malformedJSON = `
{
  "nodes": [
    {"id": "1", "label": "Android 13"},
    {"id": "2", "label": "Mobile OS"},
  ],
  "edges": []
}
`;

console.log("Original malformed JSON snippet:");
console.log('...le OS"}}, ], "edges""...');

try {
    JSON.parse(malformedJSON);
    console.log("Parsed successfully (unexpected)");
} catch (e) {
    console.log("Caught expected error:", e.message);
}

const cleaned = malformedJSON.replace(/,\s*([\]\}])/g, '$1');
console.log("Cleaned JSON:");
console.log(cleaned);

try {
    JSON.parse(cleaned);
    console.log("Parsed successfully after cleaning!");
} catch (e) {
    console.log("Still failed to parse:", e.message);
}
