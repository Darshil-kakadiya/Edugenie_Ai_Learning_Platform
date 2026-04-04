import os
import re

file_path = r'c:\Users\Admin\Documents\ai_tutor-master\app\api\notesllm-engine\route.ts'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# We want to replace the whole block starting from the first systemPrompt = ` inside AI_ENGINE 
# down to the closing `; before Enginge 2.

# Find the position of AI_ENGINE
ai_engine_pos = content.find("if (engineId === 'AI_ENGINE') {")
if ai_engine_pos == -1:
    print("Failed: AI_ENGINE not found")
    exit(1)

# Find the first systemPrompt = ` after AI_ENGINE
start_marker = "systemPrompt = `"
start_idx = content.find(start_marker, ai_engine_pos)
if start_idx == -1:
    print("Failed: systemPrompt start not found")
    exit(1)

# Find the next }; or } that closes the AI_ENGINE block or the next engine
# Actually, the block ends with `; then } then // Engine 2
end_marker = "`;\n    }"
end_idx = content.find(end_marker, start_idx)
if end_idx == -1:
    # Try just `;
    end_idx = content.find("`;", start_idx)

if end_idx == -1:
    print("Failed: systemPrompt end not found")
    exit(1)

end_idx += 2 # include `;

replacement = r"""      // Determine the formatting protocol based on the feature
      const isMarkdownFeature = featureId === 'mindmap_node_explanation';
      const formattingProtocol = isMarkdownFeature 
        ? `
        STRICT MARKDOWN PROTOCOL:
        1. Output MUST be RAW MARKDOWN (CommonMark/GFM).
        2. Use ## for major headings and ### for detailed sub-sections.
        3. Use **bold** for critical terminology and concepts.
        4. Use > for formal definitions, academic laws, or notable quotes.
        5. Use * for bulleted lists.
        6. Use --- for thematic breaks.
        7. NO HTML TAGS. Everything must be pure Markdown.
        `
        : `
        STRICT FORMATTING PROTOCOL:
        1. Output MUST be RAW HTML optimized for a professional Tiptap editor.
        2. Use <h2> for major sections and <h3> for detailed sub-sections.
        3. Use <strong> for critical terminology and concepts.
        4. Use <mark> for 'Golden Nuggets'.
        5. Use <blockquote> for formal definitions.
        6. Use <ul> for lists.
        7. If providing examples, wrap them in a <div> with a light border.
        8. CRITICAL: If generating diagrams, wrap the code EXACTLY in \`\`\`mermaid or \`\`\`json blocks.
        `;

      systemPrompt = `
        You are an elite academic AI known for pure intelligence, expert-level reasoning, and perfectly structured generation.
        ${aiInstruction}
        
        ${formattingProtocol}
        
        Context: ${scrubbedContext || 'General academic knowledge.'}
        Tone: Deeply scholarly, objective, and intellectually stimulating.
      `;"""

new_content = content[:start_idx] + "systemPrompt = `" + replacement.split("systemPrompt = `")[1]
# Wait, actually I want to replace from start_idx to end_idx
# Let's keep it simple
new_content = content[:start_idx] + replacement.strip() + content[end_idx:]

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(new_content)
print("Success")
