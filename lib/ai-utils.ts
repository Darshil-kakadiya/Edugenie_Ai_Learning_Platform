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
                        return clean.substring(startIdx, i + 1);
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

    return repaired;
};
