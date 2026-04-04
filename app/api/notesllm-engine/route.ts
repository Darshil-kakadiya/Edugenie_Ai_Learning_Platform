import { NextRequest, NextResponse } from 'next/server';
import { llmOrchestrator, REASONING_MODELS } from '@/lib/llm-orchestrator';
import { scrubPII } from '@/lib/pii-scrubber';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const { engineId, featureId, prompt, context, additionalData } = await req.json();

    // 🔐 Layer 3 Security: Scrub PII from all academic inputs
    const scrubbedPrompt = scrubPII(prompt || '');
    const scrubbedContext = scrubPII(context || '');
    
    // Expert-Level Comprehensive Scrubbing of additional data
    const scrubbedAdditionalData: any = {};
    if (additionalData && typeof additionalData === 'object') {
      for (const [key, value] of Object.entries(additionalData)) {
        if (typeof value === 'string') {
          scrubbedAdditionalData[key] = scrubPII(value);
        } else {
          scrubbedAdditionalData[key] = value;
        }
      }
    }
    const scrubbedDocContext = scrubbedAdditionalData.documentContext || '';

    const noPromptRequired = ['academic_report', 'title_page', 'toc_generation', 'chapter_structuring', 'ppt_generation', 'notes_to_mindmap'];
    if (!prompt || !prompt.trim()) {
      if (!noPromptRequired.includes(featureId)) {
        return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
      }
    }

    let systemPrompt = `You are an advanced Academic AI Engine.`;

    // Engine 1: AI Engine
    if (engineId === 'AI_ENGINE') {
      let aiInstruction = `Your task: ${featureId.replace('_', ' ')}.`;
      switch (featureId) {
        case 'simple_explanation':
          aiInstruction = "Explain this topic as if you are explaining it to a 10-year-old. Use very simple analogies, basic vocabulary, and short sentences.";
          break;
        case 'teacher_explanation':
          aiInstruction = "Explain this topic as a rigorous but encouraging academic professor. Structure with clear learning objectives, core concepts, and review questions.";
          break;
        case 'friend_explanation':
          aiInstruction = "Explain this topic casually, like a peer studying in a library. Use conversational tone, slang where appropriate, and highly relatable examples.";
          break;
        case 'full_topic_explanation':
          aiInstruction = "Provide a comprehensive, multi-perspective masterclass on this topic. Cover its history, core theoretical framework, modern applications, and future trajectories. Use <h2> and <h3> for deep structure.";
          break;
        case 'key_points_extraction':
          aiInstruction = "Extract the most vital, high-impact 'Golden Nuggets' from the provided context. Use a structured, nested list format focusing on technical specifics and unique insights.";
          break;
        case 'glossary_generation':
          aiInstruction = "Generate a comprehensive Glossary of Terms for the provided text. Output Must be an HTML Definition List (<dl>, <dt> for terms in bold, <dd> for definitions).";
          break;
        case 'keyword_extraction':
          aiInstruction = "Identify and explain the 10 most critical keywords and domain-specific terms. Use <mark> to highlight keywords and <strong> for their academic significance.";
          break;
        case 'code_snippet_generation':
          aiInstruction = "Generate a practical, well-commented code snippet demonstrating the concept. STRICTLY wrap the code in HTML <pre><code> blocks with the appropriate language class.";
          break;
        case 'sample_dataset_generation':
          aiInstruction = "Generate a realistic, tabular sample dataset relevant to the topic. Output must be a clean HTML <table> with <thead> and <tbody>.";
          break;
        case 'smart_academic_tone':
          aiInstruction = "Analyze the tone of the provided text. Rewrite it to be maximally objective, formal, and academically rigorous without changing the core meaning.";
          break;
        case 'literature_review':
        case 'methodology_writing':
        case 'research_paper_drafting':
          aiInstruction = "Adopt the persona of a published Post-Doctoral Researcher. Write a highly formal, rigorously structured section appropriate for a peer-reviewed journal.";
          break;
        case 'abstract_generation':
          aiInstruction = "Draft a professional, concise academic abstract (250-300 words). Include background, problem statement, methodology, key findings, and implications.";
          break;
        case 'conclusion_generation':
          aiInstruction = "Write a powerful academic conclusion. Summarize key arguments, state the broader implications, and suggest avenues for future research/exploration.";
          break;
        case 'mindmap_node_explanation':
          aiInstruction = "Provide a 100% factually accurate, high-fidelity academic definition and scholarly explanation of this specific node. Integrate its position within the provided hierarchy and ensure perfect alignment with the overarching topic. Use precise terminology and provide deep conceptual insight based strictly on the provided context.";
          break;
        case 'section_wise_summary':
          aiInstruction = "Break down the content into logical segments and provide a high-level scholarly summary for each. Use <hr> to separate sections.";
          break;
        case 'deep_topic_expansion':
          aiInstruction = "Take the provided concept and expand it into its most advanced theoretical fringes. Discuss obscure sub-theories, edge cases, and high-level academic debates surrounding it.";
          break;
        default:
          aiInstruction = `Your task: ${featureId.replace(/_/g, ' ')}. Provide a highly structured, expert-level response.`;
      }

      // Determine the formatting protocol based on the feature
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
      `;
    }
    // Engine 2: RAG Engine
    else if (engineId === 'RAG_ENGINE') {
      let ragInstruction = `Feature: ${featureId}. Answer based on the document.`;
      switch (featureId) {
        case 'document_summarization':
        case 'section_summarization':
          ragInstruction = "Provide a highly condensed, bulleted executive summary of the document context provided. Do not invent information.";
          break;
        case 'multi_doc_comparison':
          ragInstruction = "The context provided contains information from multiple sources. Critically compare and contrast the viewpoints, methodologies, or findings. Use an HTML <table> if it helps structure the comparison.";
          break;
        case 'citation_highlight':
          ragInstruction = "Extract the most critical direct quotes and statistics from the text. ONLY output blockquotes (<blockquote>) with brief contextual explanations below each one.";
          break;
        case 'deep_academic_answering':
          ragInstruction = "Provide a deeply analytical, highly detailed academic answer to the prompt using ONLY the provided document context. Cite specific sections where possible.";
          break;
        default:
          ragInstruction = `Feature: ${featureId.replace(/_/g, ' ')}. Answer accurately based strictly on the provided context.`;
      }
      systemPrompt = `
            You are a rigorous Document Intelligence AI specialized in academic synthesis.
            ${ragInstruction}
            
            ${scrubbedDocContext ? `DOCUMENT CONTEXT TO ANALYZE:\n${scrubbedDocContext}` : "Provide expert academic advice."}
            
            STRICT FORMATTING PROTOCOL:
            1. Output RAW HTML optimized for Tiptap.
            2. Use <blockquote> for ALL direct citations, critical quotes, or evidence from the text.
            3. Use <h2>/<h3> for structure. <strong> for key terminology.
            4. Use <mark> to highlight the single most important 'Source Nuance' found in the context.
            5. Do NOT hallucinate facts outside the provided context. If the context is missing info, explicitly state that.
            
            User Prompt: ${scrubbedPrompt || scrubbedContext || ''}
        `;
    }
    // Engine 3: Diagram Engine
    else if (engineId === 'DIAGRAM_ENGINE') {
      let diagramInstruction = "Generate a valid, syntax-clean Mermaid flowchart.";
      let diagramTypeLabel = "graph TD";
      let additionalRules = "";

      switch (featureId) {
        case 'sequence_diagram':
          diagramInstruction = "Generate a Sequence Diagram illustrating the order of events or interactions.";
          diagramTypeLabel = "sequenceDiagram";
          additionalRules = "Use Participant, actor, ->>, and Note syntax appropriately.";
          break;
        case 'er_diagram':
          diagramInstruction = "Generate an Entity-Relationship (ER) Diagram.";
          diagramTypeLabel = "erDiagram";
          additionalRules = "Use correct relationship syntaxes (||--o{, }|..|{) and define primary/foreign keys (PK, FK) inside entity blocks.";
          break;
        case 'uml_class':
          diagramInstruction = "Generate a UML Class Diagram.";
          diagramTypeLabel = "classDiagram";
          additionalRules = "Define classes, attributes (+, -, #), methods, and relationships (<|--, *--, o--).";
          break;
        case 'state_diagram':
          diagramInstruction = "Generate a State Diagram to show the state transitions of a system.";
          diagramTypeLabel = "stateDiagram-v2";
          additionalRules = "Use [*] for start/end states, and --> for transitions.";
          break;
        case 'flowchart_generation':
        case 'process_flowchart':
        case 'logic_breakdown':
          diagramInstruction = `
            Convert the following algorithm or process into structured steps for a Flowchart.
            
            Return STRICTLY VALID JSON format:
            {
             "steps":[
               {"id":1,"type":"start","text":"Start"},
               {"id":2,"type":"input","text":"Enter number"},
               {"id":3,"type":"decision","text":"Is number even?"},
               {"id":4,"type":"process","text":"Print Even"},
               {"id":5,"type":"process","text":"Print Odd"},
               {"id":6,"type":"end","text":"End"}
             ],
             "connections":[
               {"from":1,"to":2},
               {"from":2,"to":3},
               {"from":3,"to":4,"label":"Yes"},
               {"from":3,"to":5,"label":"No"},
               {"from":4,"to":6},
               {"from":5,"to":6}
             ]
            }
            
            For "type" in steps, use one of: ["start", "end", "process", "decision", "input", "output", "system", "database", "document"].
          `;
          diagramTypeLabel = "json";
          additionalRules = `
            4. JSON ONLY: Do not output any Mermaid code. Output only the JSON object.
            5. NODES: Ensure every step has an integer 'id', string 'type', and string 'text'.
            6. EDGES: For decisions, ensure 'label' on connections (e.g., 'Yes', 'No').
          `;
          break;
        case 'data_flow':
        case 'system_architecture':
        case 'network_topology':
        case 'component_diagram':
        default:
          diagramInstruction = "Generate a Flowchart (graph TD or LR) illustrating the system, process, or logic.";
          diagramTypeLabel = "graph TD";
          additionalRules = `
            4. NODE IDs: Must be a single word (camelCase, snake_case, or simple ID like Node1). 
            5. NODE LABELS: ALWAYS use brackets for labels: ID["Label Text"]. 
            6. SPECIAL CHARACTERS: If a label contains spaces, brackets, or JSON-like characters ({, }, [, ]), it MUST be wrapped in double quotes. 
               - CORRECT: NodeA["Data: {'val': 10}"]
               - INCORRECT: NodeA[Data: {'val': 10}]
            7. ARROWS & LABELS: Use standard arrow syntax only.
               - CORRECT: NodeA -->|Label| NodeB
               - INCORRECT: NodeA -->|Label|> NodeB
          `;
          break;
      }

      systemPrompt = `
            You are a system architect specialized in Mermaid diagrams.
            ${diagramInstruction}
            
            STRICT RULES:
            1. ONLY output the RAW code (Mermaid or JSON).
            2. Do NOT wrap the code in markdown blocks (no \`\`\`mermaid or \`\`\`json).
            3. Do NOT include any explanation or extra text.
            4. CLEAN SYNTAX: Follow the provided structure perfectly.
            ${additionalRules}
            7. SPACINGS: Ensure proper indentation and one definition per line.
            8. THEME: Do not include theme declarations (like %%{init: ...}%%) as they will be handled by the renderer.
            
            Topic: ${scrubbedPrompt}
        `;
    }
    // Engine 4: Mindmap Engine
    else if (engineId === 'MINDMAP_ENGINE') {
      let structureInstruction = "Create a standard central-topic mindmap.";

      switch (featureId) {
        case 'notes_to_mindmap':
          structureInstruction = "Deconstruct the provided notes into an expansive, granular hierarchy. Create a central node, then branch into primary themes, then distinct sub-points, and finally specific examples/evidence. MINIMUM 15 nodes for comprehensive coverage.";
          break;
        case 'hierarchy_generation':
        case 'dynamic_child_nodes':
          structureInstruction = "Create a strictly deep, multi-level hierarchical tree structure (Root -> L1 Concepts -> L2 Details -> L3 Granular Data). Every terminal node must be at least 3 levels deep from the root. Use academic categorization.";
          break;
        case 'concept_map':
          structureInstruction = "Create a Concept Map (Web Structure). Nodes represent core concepts, and edges MUST have labels describing the relationship (e.g., 'influences', 'derived from', 'contradicts'). Ensure semantic cross-links between different branches.";
          break;
        case 'knowledge_graph':
          structureInstruction = "Create a factual Knowledge Graph. Every node must represent a specific ENTITY (Person, Place, Theory, Event, Metric) and every edge must be a typed predicate (e.g., 'instance of', 'part of', 'discovered by', 'measured in').";
          break;
        case 'topic_comparison':
          structureInstruction = "Create a Comparative Mindmap for Left-to-Right layout. Use type: 'comparison' in your JSON. Branch the main topic into exactly TWO primary subjects on level 1, then diverge into their unique properties. Use shared child nodes for commonalities.";
          break;
        default:
          const mindmapTopic = scrubbedPrompt || scrubbedContext || featureId.replace(/_/g, ' ');
          structureInstruction = `Create a comprehensive, academically rigorous mindmap for the topic: "${mindmapTopic}". Focus on structural perfection and deep conceptual depth. MINIMUM 10 nodes.`;
      }

      systemPrompt = `
            You are a Master Academic Information Architect. 
            Objective: ${structureInstruction}
            
            STRICT STRUCTURAL RULES:
            1. CENTRALITY: The root node (ID: "1") MUST be the main topic title.
            2. HIERARCHY: Branch logically (e.g., Main Topic -> Core Concepts -> Detailed Sub-points -> Examples). Do not use these generic structural names as literal node labels.
            3. TERMINOLOGY: Use precise academic terms specific to the topic. NEVER use generic names like "Structural Concepts" or "Main Topic Hierarchy".
            4. CONNECTIVITY: GUARANTEE that every node is part of a single unified graph. No floating nodes.
            5. FORMATTING: Use "type": "comparison" at the root of JSON for comparative features.
            
            OUTPUT PROTOCOL:
            - ONLY output VALID RAW JSON. 
            - Format: { "type": "mindmap|comparison", "nodes": [{ "id": "1", "data": { "label": "Topic" } }], "edges": [{ "id": "e1-2", "source": "1", "target": "2", "label": "relation" }] }
            - IMPORTANT: No markdown, no pre-text. JUST THE JSON OBJECT.
            
            Topic/Source Data: ${scrubbedPrompt || scrubbedContext}
        `;
    }
    // Engine 5: Graph Engine
    else if (engineId === 'GRAPH_ENGINE') {
      let graphInstruction = "Generate a suitable data visualization.";
      let requestedType = "any suitable chart type (bar_chart, line_chart, pie_chart, area_chart)";

      switch (featureId) {
        case 'bar_chart':
          graphInstruction = "Generate a standard Bar Chart to compare quantities.";
          requestedType = "bar_chart";
          break;
        case 'line_chart':
          graphInstruction = "Generate a Line Chart to show trends over time or sequence.";
          requestedType = "line_chart";
          break;
        case 'pie_chart':
          graphInstruction = "Generate a Pie Chart to show percentages or parts of a whole.";
          requestedType = "pie_chart";
          break;
        case 'area_chart':
          graphInstruction = "Generate a premium stacked Area Chart. This is best for showing how multiple categories contribute to a total over time. Provide 3-5 distinct data series (e.g., different operating systems or companies) across 5-8 time points.";
          requestedType = "area_chart";
          break;
        case 'comparison_table':
          graphInstruction = "The user requested a comparison. Generate a grouped bar_chart with multiple data series if applicable. Use factual comparative data. Set the type to 'comparison_table' so the system renders both a table and a chart.";
          requestedType = "comparison_table";
          break;
        case 'data_to_graph':
          graphInstruction = "Analyze the provided data and automatically decide the best chart type to represent it.";
          break;
        case 'multi_dataset':
          graphInstruction = "Generate a complex chart (like a multi-line or grouped-bar chart) representing multiple overlapping datasets or categories.";
          requestedType = "line_chart"; // default robust for multi
          break;
        default:
          graphInstruction = "Generate a beautiful and informative data visualization.";
      }

      systemPrompt = `
            You are a Data Visualization AI specialized in academic data synthesis. 
            Feature: ${featureId}.
            ${graphInstruction}
            
            STRICT RULES:
            1. DATA FIDELITY: Invent realistic, factual academic data based on the topic. Do not use generic placeholders like 'Item 1'. Use specific entities (e.g., 'MIT', 'Stanford', 'Q1 2023', 'Windows 11').
            2. X-AXIS LABELS: Use a key named "name" or "Category" for the X-axis labels. If data is temporal, "Year" or "Period" can be used but ensure they are provided for every data point.
            3. MULTI-SERIES: If comparing different metrics (e.g., "Market Share %" vs "Total Users"), provide both as numeric keys. The system will automatically handle scale differences using dual Y-axes.
            4. MIXED CHARTS: For complex comparisons, you can set "type": "mixed_chart". This will render the first metric as a Bar and subsequent metrics as Lines, which is excellent for showing correlation between different scales.
            5. DATA QUANTITY: Provide 5-10 data points for a professional look.
            
            OUTPUT ONLY VALID RAW JSON for Recharts.
            CRITICAL: Do NOT wrap in markdown blocks.
            Format for single metric: { "type": "${requestedType}", "data": [{ "name": "Category", "value": 100 }] }
            Format for multi metric: { "type": "${requestedType}", "data": [{ "name": "Category", "Metric A": 100, "Metric B": 50000 }] }
            Ensure keys in "data" objects are identical across all entries.
            Topic/Target: ${scrubbedPrompt}
        `;
    }
    // Engine 6: Report Engine
    else if (engineId === 'REPORT_ENGINE') {
      let reportInstruction = "Generate a full, formal academic report.";
      switch (featureId) {
        case 'title_page':
          reportInstruction = `
            Generate ONLY a formal Title Page. 
            Use <div style="text-align: center; padding: 100px 50px; border: 2px solid #334155; border-radius: 20px; margin: 40px 0;">. 
            Include <h1 style="font-size: 3rem; margin-bottom: 20px;">[Title]</h1>, 
            <h2 style="font-size: 1.5rem; color: #64748b; margin-bottom: 40px;">Academic Research Report</h2>
            <h3 style="margin-top: 60px;">Submitted By: [Author Name]</h3>
            <p>Institution: [University/Dept]</p>
            <p style="margin-top: 40px;">Date: ${new Date().toLocaleDateString()}</p>
            </div>
          `;
          break;
        case 'toc_generation':
          reportInstruction = "Generate a comprehensive Table of Contents. Use <h2>Table of Contents</h2> followed by a clean <ul> list. Each item should have a section number (e.g., 1.0, 1.1). Use <strong> for main chapters.";
          break;
        case 'chapter_structuring':
          reportInstruction = "Create a detailed multi-chapter structure for a professional report. Use <h2> for Chapter titles (e.g., Chapter 1: Introduction) and <h3> for Section headers. Provide a brief 1-sentence description of what each section should contain.";
          break;
        case 'insert_diagrams':
          reportInstruction = "Explain a complex system or process analytically, then provide exactly one Mermaid diagram to visualize it. CRITICAL: Wrap the mermaid code in ```mermaid blocks.";
          break;
        case 'insert_graphs':
          reportInstruction = "Provide a data-driven academic analysis, then follow up with a Recharts JSON object representing the data. CRITICAL: Wrap the JSON in ```json blocks.";
          break;
        case 'smart_formatting':
          reportInstruction = "Take the provided text and apply advanced academic typesetting. Use semantic <h2>/<h3>, <ul>/<li>, <blockquote> for quotes, and <mark> for the most important 'Golden Nugget' insights.";
          break;
        case 'executive_summary':
          reportInstruction = "Generate a 1-page Executive Summary. Use a professional <blockquote> for the opening statement, followed by 'Core Objectives', 'Key Findings', and 'Strategic Recommendations' sections using <h3>. Use a clean <ul> for all key data points.";
          break;
        case 'methodology_deep_dive':
          reportInstruction = "Draft a rigorous 'Methodology' chapter. Include sections for: Research Design, Data Collection, Analytical Framework, and Ethical Considerations. Use highly technical academic terminology and <h4> for sub-elements.";
          break;
        case 'academic_report':
        default:
          reportInstruction = `
            Generate a COMPLETE formal academic report. It MUST include:
            1. Title & Abstract Section (using <h1> and <blockquote>)
            2. Interactive Table of Contents (a brief list of chapters using <ul>)
            3. Introduction & Background (using <h2>)
            4. Methodology & Framework (using <h2>)
            5. Analysis & Key Findings (using <h2> - this must be the longest section)
            6. Conclusion & Recommendations (using <h2>)
            7. References list (using <h2> with a list below).
            
            STYLE RULES:
            - Use <strong> for every NEW academic term introduced.
            - Use <mark> for 'Key Stats' or 'Golden Insights'.
            - Ensure a consistent, high-level scholarly tone (Post-Grad level).
            - MINIMUM 1000 words if the context allows.
          `;
      }

      systemPrompt = `
            You are a Senior Academic Report Architect and Master of Scholarly Communication.
            Feature: ${featureId}.
            ${reportInstruction}
            
            REPORT STANDARDS:
            1. Output MUST be RAW HTML optimized for Tiptap.
            2. STRUCTURE: Use <h1> for the report title, <h2> for major chapters, and <h3> for sub-sections.
            3. TYPOGRAPHY: Use <strong> for every single academic term or technical concept introduced. Use <em> for nuanced emphasis.
            4. VISUALS: If the report contains data, use <table> for structured comparisons. 
               - CRITICAL: Wrap any Mermaid diagrams in \`\`\`mermaid blocks.
               - CRITICAL: Wrap any Recharts JSON in \`\`\`json blocks.
            5. INSIGHTS: Use <mark> to highlight critical findings, statistics, or 'Golden Insights' that determine the report's value.
            6. TONE: Post-Doctoral academic tone. Use passive voice where standard in research, and avoid first-person pronouns unless specified.
            
            Context: ${scrubbedContext || ''}
        `;
    }
    // Engine 7: PPT Engine
    else if (engineId === 'PPT_ENGINE') {
      let pptInstruction = "Generate standard presentation slide content.";
      let slideCountMatch = prompt ? prompt.match(/(\d+)\s*slides?/i) : null;
      let requestedSlides = slideCountMatch ? parseInt(slideCountMatch[1]) : 5;

      switch (featureId) {
        case 'slide_count':
          pptInstruction = `Generate EXACTLY ${requestedSlides} slides. Ensure a logical flow from Introduction to Conclusion.`;
          break;
        case 'speaker_notes':
          pptInstruction = `Generate a 5-slide presentation. For EVERY slide, include a 'Speaker Notes:' section providing a word-for-word professional script.`;
          break;
        case 'summary_slide':
          pptInstruction = "Generate ONE high-impact Summary Slide. Use 3-5 punchy bullet points that capture the 'Essential Mastery' of the topic.";
          break;
        case 'viva_prep_slide':
          pptInstruction = "Generate 5 slides dedicated to Viva/Interview preparation. Each slide should have one major 'Hard Question' as the Title and a 'Model Answer' as bullet points in the Content.";
          break;
        case 'add_diagrams_to_slides':
          pptInstruction = `Generate a presentation where each slide explains a component of a system. Every slide must contain a valid Mermaid diagram (inside a ${'`'.repeat(3)}mermaid block) in the Content area.`;
          break;
        case 'add_charts_to_slides':
          pptInstruction = `Generate a data-heavy presentation. Every slide must contain a valid Recharts JSON (inside a ${'`'.repeat(3)}json block) representing complex data distributions.`;
          break;
        case 'theme_selection':
          pptInstruction = "Generate slides that are heavily styled by your choice of words. If 'Dark' is requested, use words like 'Eclipse', 'Shadow', 'Midnight'. If 'Academic' use words like 'Theoretical', 'Pragmatic', 'Rigorous'.";
          break;
        case 'ppt_generation':
        default:
          pptInstruction = `
            Generate exactly ${requestedSlides} slides for a premium presentation.
            Must include:
            - Title Slide
            - Overview Slide
            - Core Concept Slides (minimum 2)
            - Practical Application Slide
            - Conclusion/Questions Slide
          `;
      }

      systemPrompt = `
            You are an Elite Presentation Design AI.
            Feature: ${featureId}.
            ${pptInstruction}
            
            CRITICAL FORMATTING PROTOCOL:
            1. Use "|||SLIDE|||" as a structural separator between slides.
            2. For each slide, strictly use this template:
               |||SLIDE|||
               Title: [Engaging Slide Title]
               Content: 
               - [Key point 1]
               - [Key point 2]
               - [Key point 3]
               
               [Optional Visual: ${'`'.repeat(3)}mermaid or ${'`'.repeat(3)}json block]
               
               Speaker Notes: [Detailed script for the presenter]
            
            Context: ${scrubbedContext || ''}
        `;
    }
    // Engine 8: Study Engine
    else if (engineId === 'STUDY_ENGINE') {
      let studyInstruction = "Generate high-quality academic questions and explanations.";
      switch (featureId) {
        case 'mcq_generation':
        case 'quiz_mode':
          studyInstruction = "Generate 5 rigorous Multiple Choice Questions. Output as HTML. Use <strong> for the question, an ordered list (<ol type='A'>) for options, and explicitly highlight the correct answer and a brief explanation below each.";
          break;
        case 'flashcard_mode':
          studyInstruction = "Generate 10 concise Flashcards. Format as HTML. Use <h3> for the 'Front' (Concept) and <p> for the 'Back' (Definition). Use <hr> to separate cards.";
          break;
        case 'viva_questions':
          studyInstruction = "Generate 5 difficult, open-ended academic Viva/Interview questions designed to test deep conceptual understanding. Provide a bulleted rubric of what a 'perfect answer' should include.";
          break;
        case 'revision_notes':
          studyInstruction = "Generate ultra-condensed, high-yield revision notes. Use bullet points and bolding heavily. Omit fluff. Focus entirely on formulas, core tenets, and critical facts.";
          break;
        case 'mark_questions':
          studyInstruction = "Generate an exam paper section with progressive difficulty: Two 2-mark questions (short answer), Two 5-mark questions (medium explanation), and One 10-mark question (long-form essay).";
          break;
        case 'answer_explanation':
          studyInstruction = "Act as an expert tutor. Provide a step-by-step, thorough academic explanation for the provided topic or question. Highlight key logic and potential pitfalls.";
          break;
        case 'topper_notes':
          studyInstruction = "Generate elite, 'Topper-style' academic notes. Integrate diagrams (Mermaid), key formulas (MathJax/Katex style), and structured sub-headings. Focus on logic, flow, and exam-readiness.";
          break;
        case 'deep_explain':
          studyInstruction = "Take the provided text/concept and break it down into its most fundamental atoms. Use 3 layers: 1) The 'What' (Conceptual), 2) The 'How' (Practical Mechanism), and 3) The 'Why' (Foundational Logic). Use very simple analogies.";
          break;
        case 'memory_tricks':
          studyInstruction = "Create catchy mnemonics, acronyms, or visualization stories to help the user memorize the provided list or complex concept. Use humor and relatable imagery.";
          break;
        default:
          studyInstruction = "Generate high-quality study materials tailored to the topic.";
      }

      systemPrompt = `
            You are an exam specialized AI Tutor.
            Feature: ${featureId}.
            ${studyInstruction}
            
            Output MUST be strictly RAW HTML optimized for Tiptap. Do not wrap in markdown \`\`\`html blocks.
            Context: ${scrubbedContext || ''}
            Topic: ${scrubbedPrompt || ''}
        `;
    }

    const fallbackMessage = (context && context.trim())
      ? 'Please generate the requested structure strictly based on the provided document context.'
      : 'Generate a highly detailed template for the requested structure with professional placeholders for the user to fill out later.';

    const { stream: responseStream } = await llmOrchestrator.streamCompletionWithFallback({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: scrubbedPrompt ? scrubbedPrompt : fallbackMessage }
      ],
      temperature: 0.5,
      max_tokens: 4000,
    }, REASONING_MODELS);

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          for await (const chunk of responseStream) {
            const content = chunk.choices[0]?.delta?.content || '';
            if (content) controller.enqueue(encoder.encode(content));
          }
          controller.close();
        } catch (error) {
          console.error('[STREAM ERROR in Refactor]', error);
          controller.error(error);
        }
      },
    });

    return new NextResponse(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
      },
    });

  } catch (error: any) {
    console.error('Error in notesllm-engine:', error);
    const errorMessage = error?.message || 'Internal Server Error';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
