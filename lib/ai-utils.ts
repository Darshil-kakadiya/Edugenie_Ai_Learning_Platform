/**
 * Shared AI utilities for robust handling of LLM responses.
 */

/**
 * Strips markdown formatting from a string, converting specific LLM hallucinations 
 * and markdown blocks into HTML-like tags or clean text.
 */
export const stripMarkdown = (text: string): string => {
    let html = text;

    // 0. Preliminary cleanup for AI hallucinations
    html = html.replace(/mermaidgraph/gi, 'graph')
        .replace(/mermaidflowchart/gi, 'flowchart')
        .replace(/json\s*\{/gi, '{')
        .replace(/mermaid\s*(graph|flowchart|sequenceDiagram)/gi, '$1');

    // 1. Convert mermaid blocks to custom tags
    html = html.replace(/```mermaid\s*([\s\S]*?)```/gi, '<mermaid-node>$1</mermaid-node>');

    // 2. Identify if ```graph or generic ``` code blocks are actually mermaid, flowchart JSON, or chart JSON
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

    // 3. Wrap orphaned mermaid-like lines
    html = html.replace(/(?:^|\n)\s*(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram|erDiagram|pie|gantt)\s+(TD|LR|TB|BT|RL)[\s\S]+?(?=\n\n|\n[a-zA-Z]|$)/gi, (match) => {
        if (match.includes('<mermaid-node>')) return match;
        return `<mermaid-node>${match.trim()}</mermaid-node>`;
    });

    // 4. Final cleanup
    html = html.replace(/```/g, '');

    return html.trim();
};

/**
 * Sanitizes potentially malformed JSON strings from LLMs.
 */
const sanitizeJSON = (json: string): string => {
    return json
        .replace(/,\s*([\]\}])/g, '$1') // Remove trailing commas
        .replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":'); // Quote unquoted keys
};

/**
 * Robustly extracts the first balanced JSON object or array from a string.
 * Handles conversational fluff and markdown wrapping.
 */
export const extractJSON = (text: string): string => {
    if (!text) return '[]';

    // 1. Check for markdown blocks first
    const markdownRegex = /```(?:json|graph|flowchart)?\s*([\s\S]*?)```/gi;
    let match;
    let bestBlock = text;
    
    // Find the most "JSON-looking" block if multiple exist
    while ((match = markdownRegex.exec(text)) !== null) {
        const block = match[1].trim();
        if (block.startsWith('{') || block.startsWith('[')) {
            bestBlock = block;
            break; 
        }
    }
    
    let clean = bestBlock;
    if (bestBlock === text) {
        // Fallback: strip other markdown oddities if no code block was found
        clean = stripMarkdown(text);
    }

    // 2. Find the first possible opener
    const startIdx = clean.search(/[\[\{]/);
    if (startIdx === -1) {
        const trimmed = clean.trim();
        if (/^(true|false|null|[-+]?\d+(\.\d+)?([eE][-+]?\d+)?)$/.test(trimmed)) return trimmed;
        return '[]';
    }

    const firstOpener = clean[startIdx];
    const stack: string[] = [];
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

    // --- REPAIR LOGIC ---
    // If we reach here, the JSON is truncated.
    let repaired = clean.substring(startIdx);
    
    // 1. Close open string
    if (inString) {
        repaired += '"';
    }
    
    // 2. Close nested objects/arrays in reverse order
    while (stack.length > 0) {
        repaired += stack.pop();
    }

    return sanitizeJSON(repaired);
};

/**
 * Robustly extracts and repairs Mermaid diagram code from text.
 * Handles common AI hallucinations such as mashed headers and unquoted labels.
 */
export const extractMermaid = (text: string): string => {
    if (!text) return "";
    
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
            if (id.includes('-->') || id.includes('---') || id.includes('==>') || id.includes('-.->') || id.includes('--|') || id.includes('==|')) {
                return match;
            }
            const trimmedId = id.trim();
            const firstWord = trimmedId.split(/\s+/)[0].toLowerCase();
            if (keywordsToProtect.includes(firstWord)) return match;
            
            return `${close}\n${trimmedId.replace(/\s+/g, '_')}${open}`;
        })
        // FIX: Ensure starting node IDs with spaces are underscored
        .split('\n').map(line => {
            const isHeader = /^\s*(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram-v2|stateDiagram|erDiagram|pie|gantt|journey|gitGraph)(\s+|$)/i.test(line);
            if (isHeader) return line;
            return line.replace(/^([A-Za-z0-9_][A-Za-z0-9_\s]*?)\s*([\[\(\{])/g, (match, id, open) => {
                const trimmedId = id.trim();
                const firstWord = trimmedId.split(/\s+/)[0].toLowerCase();
                if (keywordsToProtect.includes(firstWord) || /^(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram-v2|stateDiagram|erDiagram|pie|gantt|journey|gitGraph)$/i.test(trimmedId)) {
                    return match;
                }
                return trimmedId.replace(/\s+/g, '_') + open;
            });
        }).join('\n')
        // FIX: AI embedding unquoted JSON in labels
        .replace(/(\[|\(|\{)\s*({[\s\S]*?})\s*(\]|\)|\})/g, (match, open, content, close) => {
            const safeContent = content.replace(/"/g, "'").replace(/\n/g, ' ');
            return `${open}"${safeContent}"${close}`;
        })
        // FIX: Quote labels containing parentheses or spaces inside shapes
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

    const mermaidKeywords = [
        /^graph\s/i, /^flowchart\s/i, /^sequenceDiagram/i, /^classDiagram/i,
        /^stateDiagram/i, /^erDiagram/i, /^pie/i, /^gantt/i, /^journey/i, /^gitGraph/i
    ];

    const trimmedSanitized = sanitized.trim();
    const isMermaid = mermaidKeywords.some(regex => regex.test(trimmedSanitized));

    if (isMermaid) {
        const explanationMatch = sanitized.match(/\n\s*(This (diagram|chart)|Here is|Note:|The above|In this diagram)/i);
        if (explanationMatch && explanationMatch.index) {
            sanitized = sanitized.substring(0, explanationMatch.index);
        }
    }
    return sanitized.trim();
};
