
const stripMarkdown = (text) => {
    let html = text;
    html = html.replace(/mermaidgraph/gi, 'graph')
        .replace(/mermaidflowchart/gi, 'flowchart')
        .replace(/json\s*\{/gi, '{')
        .replace(/mermaid\s*(graph|flowchart|sequenceDiagram)/gi, '$1');

    html = html.replace(/```mermaid\s*([\s\S]*?)```/gi, '<mermaid-node>$1</mermaid-node>');

    html = html.replace(/```(?:json|graph|[a-z]*)\s*([\s\S]*?)```/gi, (match, code) => {
        const trimmedCode = code.trim();
        if (/^\s*(graph |flowchart |sequenceDiagram|classDiagram|stateDiagram|erDiagram|pie|gantt)/i.test(trimmedCode)) {
            return `<mermaid-node>${trimmedCode}</mermaid-node>`;
        }
        if (/^\s*(TD|LR|TB|BT|RL)\s+/i.test(trimmedCode)) {
            return `<mermaid-node>graph ${trimmedCode}</mermaid-node>`;
        }
        if (trimmedCode.includes('"steps"') && trimmedCode.includes('"connections"')) {
            return `<flowchart-node>${trimmedCode}</flowchart-node>`;
        }
        if (/^\s*[\{\[]/.test(trimmedCode) && (trimmedCode.includes('"type"') || trimmedCode.includes('"data"'))) {
            return `<graph-node>${trimmedCode}</graph-node>`;
        }
        if (match.startsWith('```') && !match.startsWith('```json') && !match.startsWith('```graph') && match.match(/```[a-z]+/)) {
            return match;
        }
        return `<pre><code class="language-json">${trimmedCode}</code></pre>`;
    });

    html = html.replace(/(?:^|\n)\s*(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram|erDiagram|pie|gantt)\s+(TD|LR|TB|BT|RL)[\s\S]+?(?=\n\n|\n[a-zA-Z]|$)/gi, (match) => {
        if (match.includes('<mermaid-node>')) return match;
        return `<mermaid-node>${match.trim()}</mermaid-node>`;
    });

    html = html.replace(/```/g, '');
    return html.trim();
};

const extractMermaid = (text) => {
    const mdMatch = text.match(/```mermaid[\s\S]*?\n([\s\S]*?)```/i);
    let clean = mdMatch ? mdMatch[1].trim() : text.trim();
    
    let sanitized = clean
        .replace(/<mermaid-node>/g, '').replace(/<\/mermaid-node>/g, '')
        .replace(/-->\|([^|]+)\|>/g, '-->|$1|')
        .replace(/^\s*(TD|LR|TB|BT|RL)\s+/i, 'graph $1\n');
        
    return sanitized;
};

// Test cases
const testCases = [
    {
        name: "Generic JSON block with chart data",
        input: '```\n{\n  "type": "bar_chart",\n  "data": [{"name": "A", "value": 10}]\n}\n```',
        expected: '<graph-node>{\n  "type": "bar_chart",\n  "data": [{"name": "A", "value": 10}]\n}</graph-node>'
    },
    {
        name: "Generic block with Mermaid",
        input: '```\ngraph TD\nA --> B\n```',
        expected: '<mermaid-node>graph TD\nA --> B</mermaid-node>'
    },
    {
        name: "Orphaned Mermaid LR",
        input: '```\nLR\nA[Windows] -->|70%| B[Market Share]\n```',
        expected: '<mermaid-node>graph LR\nA[Windows] -->|70%| B[Market Share]</mermaid-node>'
    },
    {
        name: "Orphaned Mermaid text (no block)",
        input: 'Some intro text.\n\ngraph TD\nA --> B\n\nMore text.',
        expected: 'Some intro text.\n\n<mermaid-node>graph TD\nA --> B</mermaid-node>\n\nMore text.'
    }
];

testCases.forEach(tc => {
    const output = stripMarkdown(tc.input);
    console.log(`Test: ${tc.name}`);
    console.log(`Input: ${tc.input}`);
    console.log(`Output: ${output}`);
    console.log(`Match: ${output === tc.expected ? "✅" : "❌"}`);
    console.log('---');
});

const mermaidInput = 'LR\nA --> B';
console.log(`Mermaid Extract Test: ${extractMermaid(mermaidInput)}`);
