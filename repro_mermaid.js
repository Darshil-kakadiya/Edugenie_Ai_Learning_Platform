
const extractMermaid = (text) => {
    // 1. Check if the AI strictly wrapped it inside mermaid markdown first
    const mdMatch = text.match(/```mermaid\s*([\s\S]*?)```/i);
    let clean = text;
    if (mdMatch) {
        clean = mdMatch[1].trim();
    } else {
        clean = text.trim();
    }
    // Fix common AI hallucinations in Mermaid syntax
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
            return `${close}\n${id.trim().replace(/\s+/g, '_')}${open}`;
        })
        // FIX: Ensure starting node IDs with spaces are underscored, but strictly PROTECT chart headers
        .split('\n').map(line => {
            const isHeader = /^\s*(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram-v2|stateDiagram|erDiagram|pie|gantt|journey|gitGraph)(\s+|$)/i.test(line);
            if (isHeader) return line;
            return line.replace(/^([A-Za-z0-9_][A-Za-z0-9_\s]*?)\s*([\[\(\{])/g, (match, id, open) => {
                // If the ID itself is a keyword, don't underscore it
                if (/^(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram-v2|stateDiagram|erDiagram|pie|gantt|journey|gitGraph)$/i.test(id.trim())) return match;
                return id.trim().replace(/\s+/g, '_') + open;
            });
        }).join('\n')
        // ... omitted other fixes for now ...

    return sanitized;
};

const input = `classDiagram
    class OperatingSystem {
        +string name
    }
`;

console.log("Input:");
console.log(input);
console.log("\nOutput:");
console.log(extractMermaid(input));
