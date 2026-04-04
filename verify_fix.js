
const extractMermaid = (text) => {
    // 1. Check if the AI strictly wrapped it inside mermaid markdown first
    const mdMatch = text.match(/```mermaid\s*([\s\S]*?)```/i);
    let clean = text;
    if (mdMatch) {
        clean = mdMatch[1].trim();
    } else {
        clean = text.trim();
    }

    // FIX: Ensure starting node IDs with spaces are underscored, but strictly PROTECT chart headers and keywords
    const trimmedClean = clean.trim();
    const isClassDiagram = /^classDiagram/i.test(trimmedClean);
    const keywordsToProtect = [
        'class', 'subgraph', 'state', 'direction', 'note', 'participant', 'actor',
        'boundary', 'control', 'entity', 'database', 'collections', 'style',
        'linkStyle', 'click', 'callback', 'end'
    ];

    let sanitized = clean
        .replace(/<mermaid-node>/g, '').replace(/<\/mermaid-node>/g, '') // strip any processed tags
        .replace(/-->\|([^|]+)\|>/g, '-->|$1|') // fixes -->|Text|>
        .replace(/-\.->\|([^|]+)\|>/g, '-.->|$1|') // fixes -.->|Text|>
        .replace(/==>\|([^|]+)\|>/g, '==>|$1|') // fixes ==>|Text|>
        // FIX: Prepend "graph TD" if only LR/TD/etc. is specified
        .replace(/^\s*(TD|LR|TB|BT|RL)\s+/i, 'graph $1\n')
        // FIX: FORCE a newline after the chart type declaration
        .replace(/^(graph\s+(?:TD|LR|TB|BT|RL)|flowchart\s+(?:TD|LR|TB|BT|RL)|sequenceDiagram|classDiagram|stateDiagram-v2|stateDiagram|erDiagram|pie|gantt|journey|gitGraph)\s*([A-Za-z0-9\[\{\(])/gim, '$1\n$2')
        // FIX: Specifically handle the "title" keyword mashed with graph declaration
        .replace(/^(graph\s+(?:TD|LR|TB|BT|RL)|flowchart\s+(?:TD|LR|TB|BT|RL))title/gim, '$1\ntitle')
        // FIX: FORCE a newline between chained node definitions
        .replace(/([\]\)\}])\s*([A-Za-z0-9_][^\]\)\}]*?)\s*([\[\(\{])/g, (match, close, id, open) => {
            // Protect arrows and common relationship syntax
            if (id.includes('-->') || id.includes('---') || id.includes('==>') || id.includes('-.->') || id.includes('--|') || id.includes('==|')) {
                return match;
            }
            const trimmedId = id.trim();
            const firstWord = trimmedId.split(/\s+/)[0].toLowerCase();
            if (keywordsToProtect.includes(firstWord)) return match;
            
            return `${close}\n${trimmedId.replace(/\s+/g, '_')}${open}`;
        })
        // FIX: Ensure starting node IDs with spaces are underscored, but strictly PROTECT chart headers and keywords
        .split('\n').map(line => {
            const isHeader = /^\s*(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram-v2|stateDiagram|erDiagram|pie|gantt|journey|gitGraph)(\s+|$)/i.test(line);
            if (isHeader) return line;
            return line.replace(/^([A-Za-z0-9_][A-Za-z0-9_\s]*?)\s*([\[\(\{])/g, (match, id, open) => {
                const trimmedId = id.trim();
                const firstWord = trimmedId.split(/\s+/)[0].toLowerCase();
                
                // If the ID itself is a keyword or starts with one, don't underscore it
                if (keywordsToProtect.includes(firstWord) || /^(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram-v2|stateDiagram|erDiagram|pie|gantt|journey|gitGraph)$/i.test(trimmedId)) {
                    return match;
                }
                return trimmedId.replace(/\s+/g, '_') + open;
            });
        }).join('\n')
        // ... (label quoting logic)
        .replace(/([A-Za-z0-9_]+)\[(?![ "'])([^"\]\n\r]*?[\(\s][^"\]\n\r]*?)\]/g, (match, id, content) => {
            if (isClassDiagram) return match;
            return `${id}["${content}"]`;
        })
        .replace(/([A-Za-z0-9_]+)\((?![ "'])([^"\n\r]*?[\(\s][^"\n\r]*?)\)/g, (match, id, content) => {
            if (isClassDiagram) return match;
            if (content.includes('-->') || content.includes('---') || content.includes('==>') || content.includes('-.->')) return match;
            return `${id}("${content}")`;
        })
        .replace(/([A-Za-z0-9_]+)\{(?![ "'])([^"\}\n\r]*?[\(\s][^"\}\n\r]*?)\}/g, (match, id, content) => {
            if (isClassDiagram) return match;
            return `${id}{"${content}"}`;
        });

    return sanitized;
};

// Test Cases
const classDiagramInput = `classDiagram
    class OperatingSystem {
        +string name
        +void boot()
    }
`;

const flowchartInput = `graph TD
    Start Node [Begin]
    Node A --> Node_B
`;

console.log("--- CLASS DIAGRAM ---");
const classOutput = extractMermaid(classDiagramInput);
console.log(classOutput);
if (classOutput.includes("class_OperatingSystem")) {
    console.error("FAIL: keyword underscored in class diagram");
} else if (classOutput.includes('{"')) {
    console.error("FAIL: excessive label quoting in class diagram");
} else {
    console.log("PASS");
}

console.log("\n--- FLOWCHART ---");
const flowOutput = extractMermaid(flowchartInput);
console.log(flowOutput);
if (flowOutput.includes("Start_Node") && flowOutput.includes('["Begin"]')) {
    console.log("PASS");
} else {
    console.error("FAIL: flowchart fixes not applied properly");
}
