"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useEditor, EditorContent, JSONContent, Extension, Node, NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Highlight from '@tiptap/extension-highlight';

import { supabase } from "@/lib/supabaseClient";
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough,
  AlignLeft, AlignCenter, AlignRight,
  Heading1, Heading2, Heading3, Download, Menu, ChevronLeft,
  Sparkles, Check, RefreshCw, Trash2, Plus, FileText,
  Calendar, Loader2, ListTodo, CheckSquare, Square, X,
  Wand2, Type, List, ListOrdered, Highlighter, ArrowRight,
  Save, History,
  GitBranch, Share2, FilePieChart, Presentation, GraduationCap, BarChart3,
  Database, BookOpen, Layout, Zap, Search, FileUp, Wifi, WifiOff
} from "lucide-react";
import { saveAs } from "file-saver";
import PptxGenJS from "pptxgenjs";
import { asBlob } from "html-docx-js-typescript";
import { ENGINES, FEATURES } from "@/app/components/EngineConstants";
import { extractJSON, extractMermaid, stripMarkdown } from "@/lib/ai-utils";
import { MermaidExtension } from "../visual-engine/MermaidExtension";
import { GraphExtension } from "../visual-engine/GraphExtension";
import { Mindmap, parseMindmap, renderMermaidToPNG, FlowchartRenderer } from "../visual-engine/VisualRenderer";

// --- FLOWCHART EXTENSION ---
const FlowchartExtension = Node.create({
  name: 'flowchart',
  group: 'block',
  content: 'text*',
  marks: '',
  code: true,
  defining: true,
  parseHTML() { return [{ tag: 'flowchart-node', preserveWhitespace: 'full' }]; },
  renderHTML({ HTMLAttributes }) { return ['flowchart-node', HTMLAttributes, 0]; },
  addNodeView() {
    return ReactNodeViewRenderer((props) => {
      let data: any = null;
      try {
        const cleanJson = extractJSON(props.node.textContent || '{}');
        data = JSON.parse(cleanJson);
      } catch (e) { console.error("Flowchart parse error", e); }
      return (
        <NodeViewWrapper className="my-8">
          {data ? <FlowchartRenderer data={data} /> : <div className="p-4 bg-rose-50 text-rose-500 rounded-xl">Invalid Flowchart Data</div>}
        </NodeViewWrapper>
      );
    });
  },
});

// --- CUSTOM FONT SIZE EXTENSION ---
const FontSize = Extension.create({
  name: 'fontSize',
  addOptions() { return { types: ['textStyle'] }; },
  addGlobalAttributes() {
    return [{
      types: this.options.types,
      attributes: {
        fontSize: {
          default: null,
          parseHTML: (element: HTMLElement) => element.style.fontSize.replace(/['"]+/g, ''),
          renderHTML: (attributes: { fontSize?: string }) => {
            if (!attributes.fontSize) return {};
            return { style: `font-size: ${attributes.fontSize}` };
          },
        },
      },
    }];
  },
  addCommands() {
    return {
      setFontSize: (fontSize: string) => ({ chain }: any) => {
        return chain().setMark('textStyle', { fontSize }).run();
      },
      unsetFontSize: () => ({ chain }: any) => {
        return chain().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run();
      },
    };
  },
});

// --- TYPES ---
interface Note {
  id: string;
  title: string;
  content: JSONContent;
  updated_at: string;
}

interface NoteVersion {
  id: string;
  note_id: string;
  content: JSONContent;
  created_at: string;
}

export default function NotesLLM() {
  // --- STATE ---
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [notesList, setNotesList] = useState<Note[]>([]);
  const [showSidebar, setShowSidebar] = useState(true);
  const [userId, setUserId] = useState<string>('default_user');
  const lastLoadedId = useRef<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedNoteIds, setSelectedNoteIds] = useState<Set<string>>(new Set());

  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [, setPendingApprovalContent] = useState<string>(''); // Kept for logic consistency
  const [lastGenerationPrompt, setLastGenerationPrompt] = useState<{ prompt: string; context: string }>({ prompt: '', context: '' });

  const [showFeaturePanel, setShowFeaturePanel] = useState(true);
  const [selectedEngine, setSelectedEngine] = useState(ENGINES[0].id);
  const [isEngineGenerating, setIsEngineGenerating] = useState(false);
  const [mindmapData, setMindmapData] = useState<any>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // --- VERSIONING STATE ---
  const [noteVersions, setNoteVersions] = useState<NoteVersion[]>([]);
  const [showHistoryPanel, setShowHistoryPanel] = useState(false);
  const [showAgentModal, setShowAgentModal] = useState(false);
  const [agentGoal, setAgentGoal] = useState<'NOTES' | 'QUIZ'>('NOTES');
  const [agentQuery, setAgentQuery] = useState('');
  const [agentFiles, setAgentFiles] = useState<any[]>([]);
  const [agentDifficulty, setAgentDifficulty] = useState('Intermediate');
  const [agentOffline, setAgentOffline] = useState(false);
  const [agentProgress, setAgentProgress] = useState(0);
  const [isAgentGenerating, setIsAgentGenerating] = useState(false);
  const [currentAgentStepText, setCurrentAgentStepText] = useState("Analyzing...");
  const [continuationToken, setContinuationToken] = useState<string | null>(null);

  useEffect(() => {
    if (isAgentGenerating) {
      const isQuiz = agentQuery.toLowerCase().includes('quiz') || agentGoal === 'QUIZ';
      const texts = isQuiz
        ? ["Analyzing context...", "Generating questions...", "Creating answer key...", "Polishing quiz..."]
        : ["Reading document...", "Detecting chapters...", "Internalizing logic...", "Crafting topper notes..."];

      const interval = setInterval(() => {
        const idx = Math.min(Math.floor((agentProgress / 100) * texts.length), texts.length - 1);
        setCurrentAgentStepText(texts[idx]);
      }, 500);
      return () => clearInterval(interval);
    }
  }, [isAgentGenerating, agentProgress, agentQuery, agentGoal]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // --- EDITOR SETUP ---
  const extensions = useMemo(() => [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      bulletList: { keepMarks: true, keepAttributes: false },
      orderedList: { keepMarks: true, keepAttributes: false },
    }),
    Underline,
    TextStyle,
    FontSize,
    Color,
    Highlight.configure({ multicolor: true }),
    TaskList,
    TaskItem.configure({ nested: true }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    MermaidExtension,
    GraphExtension,
    FlowchartExtension,
    Placeholder.configure({
      placeholder: "Type '/' for commands or Ctrl+Enter for AI magic...",
      emptyEditorClass: 'is-editor-empty before:content-[attr(data-placeholder)] before:text-slate-400 before:float-left before:pointer-events-none'
    }),
  ], []);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: extensions,
    editorProps: {
      attributes: {
        class: "focus:outline-none min-h-[700px] px-4 pb-32 text-slate-700",
      },
      handleKeyDown: (view, event) => {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
          event.preventDefault();
          handleAiGeneration();
          return true;
        }
        return false;
      }
    },
    onUpdate: ({ editor }) => {
      debouncedSave(editor.getJSON(), editor.getText());
    },
  });

  // --- INITIALIZATION ---
  useEffect(() => {
    const init = async () => {
      const { data } = await supabase.auth.getUser();
      const id = data?.user?.id || data?.user?.email || 'default_user';
      setUserId(id);

      const { data: notesData } = await supabase
        .from('notes')
        .select('*')
        .eq('user_id', id)
        .order('updated_at', { ascending: false });

      if (notesData) {
        setNotesList(notesData);
        if (notesData.length > 0 && !activeNoteId) {
          setActiveNoteId(notesData[0].id);
        }
      }
    };
    init();
  }, [activeNoteId]);

  // --- LOAD CONTENT ---
  useEffect(() => {
    if (activeNoteId && editor && notesList.length > 0) {
      if (lastLoadedId.current === activeNoteId) return;

      const note = notesList.find(n => n.id === activeNoteId);
      if (note) {
        // Defer to avoid flushSync/lifecycle conflicts
        setTimeout(() => {
          if (editor && !editor.isDestroyed) {
            editor.commands.setContent(note.content || {});
          }
        }, 0);
        lastLoadedId.current = activeNoteId;
        loadVersions(activeNoteId); // Fetch history
      }
    }
  }, [activeNoteId, editor, notesList]);

  // --- SAVE LOGIC ---
  const saveNote = async (content: JSONContent, text: string) => {
    if (!activeNoteId) return;
    setIsSaving(true);
    try {
      // Clean up empty paragraphs
      const cleanedText = text.replace(/\n\s*\n/g, '\n').trim();
      const noteTitle = cleanedText.split('\n')[0].substring(0, 50) || "Untitled Note";

      const { error } = await supabase
        .from('notes')
        .update({
          content,
          title: noteTitle,
          updated_at: new Date().toISOString()
        })
        .eq('id', activeNoteId);

      if (error) throw error;
      setNotesList(prev => prev.map(n => n.id === activeNoteId ? { ...n, title: noteTitle, updated_at: new Date().toISOString() } : n));
    } catch (e) {
      console.error("Save failed", e);
    } finally {
      setIsSaving(false);
    }
  };

  const saveVersion = async () => {
    if (!activeNoteId || !editor) return;
    try {
      const content = editor.getJSON();
      const { data, error } = await supabase
        .from('note_versions')
        .insert({ note_id: activeNoteId, content })
        .select()
        .single();

      if (error) throw error;
      if (data) setNoteVersions(prev => [data, ...prev]);
      alert("Version saved successfully!");
    } catch (e: any) {
      const errMsg = e?.message || e?.details || JSON.stringify(e);
      if (errMsg.includes('relation "public.note_versions" does not exist')) {
        alert("CRITICAL: The 'note_versions' table is missing from your database. Please run the SQL in database_setup.sql.");
      } else {
        console.error("Version save failed:", e);
        alert(`Failed to save version: ${e?.message || "Unknown error"}`);
      }
    }
  };

  const loadVersions = async (id: string) => {
    try {
      const { data, error } = await supabase
        .from('note_versions')
        .select('*')
        .eq('note_id', id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNoteVersions(data || []);
    } catch (e: any) {
      const errMsg = e?.message || e?.details || JSON.stringify(e);
      if (errMsg.includes('relation "public.note_versions" does not exist')) {
        console.warn("Versioning table not found. Please setup the database.");
      } else {
        console.error("Load versions failed:", e);
      }
    }
  };

  const revertToVersion = async (version: NoteVersion) => {
    if (!editor) return;
    if (confirm("Are you sure you want to revert to this version? Current unsaved changes will be lost.")) {
      editor.commands.setContent(version.content);
      setShowHistoryPanel(false);
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSave = useCallback((content: JSONContent, text: string) => {
    const handler = setTimeout(() => saveNote(content, text), 1500);
    return () => clearTimeout(handler);
  }, [activeNoteId, userId, saveNote]);

  const cleanupEmptyContent = (html: string): string => {
    let output = html;

    // Temporarily extract <pre>, <mermaid-node>, <graph-node>, and <flowchart-node> blocks to preserve their internal formatting
    const protectedBlocks: string[] = [];
    output = output.replace(/<(pre|mermaid-node|graph-node|flowchart-node)[\s\S]*?<\/\1>/gi, (match) => {
      protectedBlocks.push(match);
      return `__PROTECTED_BLOCK_${protectedBlocks.length - 1}__`;
    });

    output = output.replace(/\n|\r/g, ''); // Prevent Tiptap from parsing raw newlines as empty paragraphs
    output = output.replace(/<li[^>]*>\s*<\/li>/gi, '');
    output = output.replace(/<p[^>]*>(?:&nbsp;|\s|<br\s*\/?>)*<\/p>/gi, '');
    output = output.replace(/<h[2-3][^>]*>(?:&nbsp;|\s|<br\s*\/?>)*<\/h[2-3]>/gi, '');
    output = output.replace(/(<br\s*\/?>\s*){2,}/gi, '<br/>');

    // Restore protected blocks
    protectedBlocks.forEach((block, index) => {
      output = output.replace(`__PROTECTED_BLOCK_${index}__`, block);
    });

    return output.trim();
  };

  // --- CONTENT APPROVAL HANDLERS ---
  const handleApproveContent = () => {
    if (!editor) return;
    saveNote(editor.getJSON(), editor.getText());
    setShowApprovalModal(false);
    setPendingApprovalContent('');
  };

  const handleRetryGeneration = async () => {
    if (!editor) return;
    setShowApprovalModal(false);
    editor.chain().focus().undo().run();
    await generateContent(lastGenerationPrompt.prompt, lastGenerationPrompt.context);
  };

  const handleDeleteGenerated = () => {
    if (!editor) return;
    editor.chain().focus().undo().run();
    setShowApprovalModal(false);
    setPendingApprovalContent('');
  };

  const generateContent = async (prompt: string, context: string) => {
    if (!editor) return;

    // Abort existing generation
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    const { to } = editor.state.selection;
    setIsGenerating(true);

    try {
      editor.chain().focus().setTextSelection(to).run();
      const response = await fetch("/api/generate-notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, context }),
        signal: abortControllerRef.current.signal
      });

      if (!response.body) throw new Error("No response body");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let bufferedContent = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        bufferedContent += decoder.decode(value);
      }

      if (bufferedContent) {
        const cleanContent = stripMarkdown(bufferedContent);
        const cleanedContent = cleanupEmptyContent(cleanContent);
        if (cleanedContent) {
          editor.chain().focus().insertContent(cleanedContent).run();
          setPendingApprovalContent(cleanedContent);
          setLastGenerationPrompt({ prompt, context });
          setShowApprovalModal(true);
        }
      }
    } catch (error: any) {
      if (error.name === 'AbortError' || error.message?.includes('aborted')) return;
      console.error("AI Generation failed:", error);
      alert("Failed to generate AI content.");
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const handleAiGeneration = async () => {
    if (!editor || isGenerating) return;
    const { from, to } = editor.state.selection;
    const context = editor.getText();
    let prompt = "";
    if (from !== to) {
      prompt = editor.state.doc.textBetween(from, to, " ");
    } else {
      const { $head } = editor.state.selection;
      const start = $head.start($head.depth);
      const end = $head.end($head.depth);
      prompt = editor.state.doc.textBetween(start, end, " ");
    }
    if (!prompt.trim()) return;
    await generateContent(prompt, context);
  };

  const handleEngineGeneration = async (featureId: string) => {
    if (!editor || isEngineGenerating) return;
    const { from, to } = editor.state.selection;
    const context = editor.getText();
    let prompt = "";
    if (from !== to) {
      prompt = editor.state.doc.textBetween(from, to, " ");
    } else {
      const { $head } = editor.state.selection;
      const start = $head.start($head.depth);
      const end = $head.end($head.depth);
      prompt = editor.state.doc.textBetween(start, end, " ");
    }

    // Handle utility/export features directly
    if (featureId === 'export_pdf') { await handlePdfExport(); return; }
    if (featureId === 'export_docx') { await handleDocxExport(); return; }

    if (featureId === 'export_png' || featureId === 'export_svg') {
      if (mindmapData) {
        alert(`Use the 'Export ${featureId === 'export_png' ? 'PNG' : 'SVG'}' button inside the Mindmap window for the best quality.`);
      } else {
        alert("Please generate a Mindmap first.");
      }
      return;
    }

    if (featureId === 'graph_export') {
      const graphNodes = document.querySelectorAll('.graph-node-rendered');
      if (graphNodes.length === 0) {
        alert("No graphs found in the editor to export.");
        return;
      }
      const lastGraph = graphNodes[graphNodes.length - 1] as HTMLElement;
      setIsEngineGenerating(true);
      import('html-to-image').then((htmlToImage) => {
        htmlToImage.toPng(lastGraph, { backgroundColor: '#ffffff', pixelRatio: 2, skipFonts: true, fetchRequestInit: { credentials: 'omit' as const } })
          .then((dataUrl) => {
            const a = document.createElement('a');
            a.setAttribute('download', 'graph-export.png');
            a.setAttribute('href', dataUrl);
            a.click();
          }).catch(e => {
            console.error("Export failed", e);
            alert("Export failed.");
          }).finally(() => setIsEngineGenerating(false));
      }).catch(err => {
        console.error("html-to-image failed", err);
        setIsEngineGenerating(false);
      });
      return;
    }

    if (featureId === 'flowchart_export') {
      const diagrams = document.querySelectorAll('.mermaid-node-rendered');
      if (diagrams.length === 0) {
        alert("No diagrams found in the editor to export.");
        return;
      }
      const lastDiagram = diagrams[diagrams.length - 1] as HTMLElement;
      setIsEngineGenerating(true);
      import('html-to-image').then((htmlToImage) => {
        htmlToImage.toPng(lastDiagram, { backgroundColor: '#ffffff', pixelRatio: 2, skipFonts: true, fetchRequestInit: { credentials: 'omit' as const } })
          .then((dataUrl) => {
            const a = document.createElement('a');
            a.setAttribute('download', 'diagram-export.png');
            a.setAttribute('href', dataUrl);
            a.click();
          }).catch(e => {
            console.error("Export failed", e);
            alert("Export failed.");
          }).finally(() => setIsEngineGenerating(false));
      }).catch(err => {
        console.error("html-to-image failed", err);
        setIsEngineGenerating(false);
      });
      return;
    }

    if (featureId === 'versioning') {
      if (!activeNoteId || !userId) return;
      const currentNote = notesList.find(n => n.id === activeNoteId);
      if (!currentNote) return;

      setIsEngineGenerating(true);
      try {
        const { data } = await supabase.from('notes').insert({
          user_id: userId,
          title: `[Versioned] ${currentNote.title}`,
          content: editor.getJSON()
        }).select().single();

        if (data) {
          setNotesList([data, ...notesList]);
          setActiveNoteId(data.id);
          lastLoadedId.current = null;
          alert("Versioned snapshot saved successfully!");
        }
      } catch (err) {
        console.error("Versioning failed", err);
        alert("Failed to create versioned snapshot.");
      } finally {
        setIsEngineGenerating(false);
      }
      return;
    }

    if (!prompt.trim() && !['academic_report', 'title_page', 'toc_generation', 'chapter_structuring', 'executive_summary', 'methodology_deep_dive', 'notes_to_mindmap'].includes(featureId)) {
      alert("Please select or type some text for the AI to process.");
      return;
    }
    if (featureId === 'ppt_generation') { /* fall through to AI gen then export */ }

    // Abort existing generation
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    setIsEngineGenerating(true);
    try {
      editor.chain().focus().run();
      const docContext = agentFiles.map(f => `[Source: ${f.name}]\n${f.content}`).join('\n\n');
      
      const response = await fetch("/api/notesllm-engine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          engineId: selectedEngine, 
          featureId, 
          prompt, 
          context,
          additionalData: { documentContext: docContext }
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Internal Server Error");
      }

      if (!response.body) throw new Error("No response body");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let bufferedContent = "";

      // For diagrams, we handle differently (Mermaid vs Mindmap rendering)
      if (['flowchart_generation', 'process_flowchart', 'logic_breakdown'].includes(featureId)) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          bufferedContent += decoder.decode(value);
        }
        
        // Robust detection: if it clearly looks like mermaid syntax but we expected JSON for the mindmap modal
        const isMermaid = /^\s*(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram|erDiagram|pie|gantt)/i.test(extractMermaid(bufferedContent));
        
        if (isMermaid) {
          const cleanChart = extractMermaid(bufferedContent);
          editor.chain().focus().insertContent({
            type: 'mermaid',
            content: [{ type: 'text', text: cleanChart }]
          }).run();
        } else {
          const cleanJson = extractJSON(bufferedContent);
          try {
            const data = JSON.parse(cleanJson);
            if (data.steps && data.connections) {
              editor.chain().focus().insertContent({
                type: 'flowchart',
                content: [{ type: 'text', text: cleanJson }]
              }).run();
            } else {
              editor.chain().focus().insertContent({
                type: 'graph',
                content: [{ type: 'text', text: cleanJson }]
              }).run();
            }
          } catch (e) {
            editor.chain().focus().insertContent(stripMarkdown(bufferedContent)).run();
          }
        }
      } else if (selectedEngine === 'DIAGRAM_ENGINE') {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          bufferedContent += decoder.decode(value);
        }
        
        const cleanContent = bufferedContent.trim();
        const isMermaid = /^\s*(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram|erDiagram|pie|gantt)/i.test(extractMermaid(cleanContent));
        
        if (isMermaid) {
          const cleanChart = extractMermaid(cleanContent);
          editor.chain().focus().insertContent({
            type: 'mermaid',
            content: [{ type: 'text', text: cleanChart }]
          }).run();
        } else {
          const cleanJson = extractJSON(cleanContent);
          try {
            const data = JSON.parse(cleanJson);
            if (data.steps && data.connections) {
              editor.chain().focus().insertContent({
                type: 'flowchart',
                content: [{ type: 'text', text: cleanJson }]
              }).run();
            } else {
              // Fallback for other JSON types in diagram engine if any
              editor.chain().focus().insertContent({
                type: 'graph',
                content: [{ type: 'text', text: cleanJson }]
              }).run();
            }
          } catch (e) {
            // Last resort: raw markdown
            editor.chain().focus().insertContent(stripMarkdown(cleanContent)).run();
          }
        }
      } else if (selectedEngine === 'MINDMAP_ENGINE') {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          bufferedContent += decoder.decode(value);
        }
        const parsed = parseMindmap(bufferedContent);
        if (parsed && parsed.nodes) {
          setMindmapData(parsed);
        }
      } else if (selectedEngine === 'GRAPH_ENGINE') {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          bufferedContent += decoder.decode(value);
        }
        const cleanGraph = extractJSON(bufferedContent);
        // Insert as Graph block using structured command for reliability
        editor.chain().focus().insertContent({
          type: 'graph',
          content: [{ type: 'text', text: cleanGraph }]
        }).run();
      } else if (selectedEngine === 'PPT_ENGINE') {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          bufferedContent += decoder.decode(value);
        }
        await handlePPTExport(bufferedContent);
      } else {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          bufferedContent += decoder.decode(value);
        }
        const cleanContent = stripMarkdown(bufferedContent);
        const cleanedContent = cleanupEmptyContent(cleanContent);
        if (cleanedContent) {
          editor.chain().focus().insertContent(cleanedContent).run();
          // Auto-save title if it was a chapter/title generation
          if (featureId === 'title_page' || featureId === 'academic_report') {
             saveNote(editor.getJSON(), editor.getText());
          }
        }
      }
    } catch (error: any) {
      if (error.name === 'AbortError' || error.message?.includes('aborted')) return;
      console.error("Engine Generation failed:", error);
      alert("Failed to generate content.");
    } finally {
      setIsEngineGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const preprocessHtmlForExport = async (): Promise<string> => {
    if (!editor) return "";
    let rawHtml = editor.getHTML();

    try {
      // 1. Convert Mermaid nodes to images
      const mermaidMatches = Array.from(rawHtml.matchAll(/<mermaid-node[^>]*>([\s\S]*?)<\/mermaid-node>/gi));
      for (const match of mermaidMatches) {
        const fullMatch = match[0];
        const innerCode = match[1]
          .replace(/&gt;/g, '>')
          .replace(/&lt;/g, '<')
          .replace(/&amp;/g, '&')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'");

        const cleanChart = extractMermaid(innerCode);
        try {
          const pngDataUrl = await renderMermaidToPNG(cleanChart);
          if (pngDataUrl) {
            rawHtml = rawHtml.replace(fullMatch, `<div class="exported-visual" style="text-align: center; margin: 30px 0;"><img src="${pngDataUrl}" style="max-width: 100%; height: auto; border: 1px solid #e2e8f0; border-radius: 8px;" /></div>`);
          }
        } catch (err) {
          console.error("Failed to render mermaid chart to PNG for export", err);
        }
      }

      // 2. Convert Recharts (Graph nodes) and Flowcharts to images using html-to-image
      const graphNodes = document.querySelectorAll('.recharts-wrapper');
      const flowchartNodes = document.querySelectorAll('.flowchart-node-rendered');
      
      const graphMatches = Array.from(rawHtml.matchAll(/<graph-node[^>]*>([\s\S]*?)<\/graph-node>/gi));
      const flowchartMatches = Array.from(rawHtml.matchAll(/<flowchart-node[^>]*>([\s\S]*?)<\/flowchart-node>/gi));

      if ((graphNodes.length > 0 && graphMatches.length > 0) || (flowchartNodes.length > 0 && flowchartMatches.length > 0)) {
        const { toPng } = await import('html-to-image');

        // Handle Graphs
        for (let i = 0; i < Math.min(graphMatches.length, graphNodes.length); i++) {
          const fullMatch = graphMatches[i][0];
          try {
            const nodeToCapture = graphNodes[i].closest('.graph-node-rendered') || graphNodes[i];
            const pngDataUrl = await toPng(nodeToCapture as HTMLElement, { backgroundColor: '#ffffff', pixelRatio: 1.2, skipFonts: true });
            if (pngDataUrl) {
              rawHtml = rawHtml.replace(fullMatch, `<div class="exported-visual" style="text-align: center; margin: 30px 0;"><img src="${pngDataUrl}" style="max-width: 100%; height: auto; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);" /></div>`);
            }
          } catch (err) { console.error("Graph render failed", err); }
        }

        // Handle Flowcharts
        for (let i = 0; i < Math.min(flowchartMatches.length, flowchartNodes.length); i++) {
          const fullMatch = flowchartMatches[i][0];
          try {
            const pngDataUrl = await toPng(flowchartNodes[i] as HTMLElement, { backgroundColor: '#ffffff', pixelRatio: 1.2, skipFonts: true });
            if (pngDataUrl) {
              rawHtml = rawHtml.replace(fullMatch, `<div class="exported-visual" style="text-align: center; margin: 30px 0;"><img src="${pngDataUrl}" style="max-width: 100%; height: auto; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);" /></div>`);
            }
          } catch (err) { console.error("Flowchart render failed", err); }
        }
      }
    } catch (err) {
      console.error("Pre-processing HTML for export failed", err);
    }
    return rawHtml;
  };

  const handlePdfExport = async () => {
    if (!editor) return;
    setExportingPdf(true);
    try {
      // Show a non-blocking notification if possible, or just log
      console.log("Preparing PDF export...");
      const htmlContent = await preprocessHtmlForExport();
      
      // Payload size check for stability
      const payloadSize = new TextEncoder().encode(htmlContent).length;
      console.log(`[PDF] Export Payload Size: ${(payloadSize / 1024 / 1024).toFixed(2)} MB`);
      
      if (payloadSize > 8 * 1024 * 1024) {
        throw new Error("Note is too large for export (exceeds 8MB). Try reducing the number of complex diagrams or images.");
      }
      const currentNote = notesList.find((n: Note) => n.id === activeNoteId);
      const noteTitle = currentNote?.title || "Note";

      let response = await fetch('/api/generate-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html: htmlContent, title: noteTitle })
      });

      if (!response.ok) {
        if (response.status === 413) {
          throw new Error("Report is too large for export. Try reducing the amount of images or content.");
        }

        // Fallback to secondary backend if configured
        const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
        if (backendUrl && !backendUrl.includes('localhost')) {
          response = await fetch(`${backendUrl}/generate-pdf`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ html: htmlContent, title: noteTitle })
          });
        }
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Export failed with status ${response.status}`);
      }

      const blob = await response.blob();
      saveAs(blob, `${noteTitle.replace(/[/\\?%*:|"<>]/g, '-')}.pdf`);
    } catch (e: any) {
      console.error("PDF Export error:", e);
      
      // Fallback to client-side generation if server fails
      try {
        console.log("[PDF] Attempting client-side fallback...");
        const html2pdf = (await import('html2pdf.js')).default;
        const editorElement = document.querySelector('.ProseMirror') as HTMLElement;
        
        if (editorElement) {
          const opt = {
            margin: 10,
            filename: `${notesList.find((n: Note) => n.id === activeNoteId)?.title || "note"}.pdf`,
            image: { type: 'jpeg' as const, quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true, logging: false },
            jsPDF: { unit: 'mm' as const, format: 'a4', orientation: 'portrait' as const }
          };
          
          await html2pdf().set(opt).from(editorElement).save();
          return; // Success via fallback
        }
      } catch (fallbackError) {
        console.error("Client-side fallback failed:", fallbackError);
      }

      if (e.message === 'Failed to fetch' || e.name === 'TypeError') {
        alert("PDF Export failed: Network Error. The report might be too large for the local server to handle, or the connection was lost. Try reducing the amount of complex charts.");
      } else {
        alert(`PDF Export failed: ${e.message}`);
      }
    } finally {
      setExportingPdf(false);
    }
  };

  const handleDocxExport = async () => {
    if (!editor) return;
    try {
      const docxStyles = `<style>body { font-family: 'Arial', sans-serif; } ul[data-type="taskList"] { list-style-type: none !important; } .exported-visual { text-align: center; margin: 20px 0; }</style>`;
      const processedHtml = await preprocessHtmlForExport();
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8">${docxStyles}</head><body>${processedHtml}</body></html>`;
      const blob = await asBlob(html);
      saveAs(blob as Blob, `${notesList.find((n: Note) => n.id === activeNoteId)?.title || "note"}.docx`);
    } catch (e) {
      console.error("DOCX Export failed", e);
      alert("DOCX Export failed.");
    }
  };

  const handlePngExport = async () => {
    if (!editor) return;
    try {
      const { toPng } = await import('html-to-image');
      const editorElement = document.querySelector('.ProseMirror');
      if (editorElement) {
        const dataUrl = await toPng(editorElement as HTMLElement, {
          backgroundColor: '#ffffff',
          style: { padding: '40px', borderRadius: '0px' }
        });
        saveAs(dataUrl, `${notesList.find((n: Note) => n.id === activeNoteId)?.title || "note"}.png`);
      }
    } catch (e) {
      console.error("PNG Export failed", e);
      alert("PNG Export failed.");
    }
  };

  const handlePPTExport = async (content: string) => {
    try {
      const pptx = new PptxGenJS();
      pptx.layout = 'LAYOUT_16x9';
      const slides = content.split('|||SLIDE|||').filter(s => s.trim());
      const isDarkMode = content.toLowerCase().includes('dark mode') || content.toLowerCase().includes('dark theme');
      const isAcademic = content.toLowerCase().includes('academic') || content.toLowerCase().includes('formal');

      const theme = {
        bg: isDarkMode ? '0F172A' : (isAcademic ? 'F8FAFC' : 'FFFFFF'),
        accent: isDarkMode ? '6366F1' : '4F46E5',
        title: isDarkMode ? 'F8FAFC' : '1E293B',
        body: isDarkMode ? '94A3B8' : '475569',
        shape: isDarkMode ? '1E293B' : 'E2E8F0'
      };

      for (let i = 0; i < slides.length; i++) {
        const slideText = slides[i];
        const slide = pptx.addSlide();
        slide.background = { color: theme.bg };
        slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.1, h: '100%', fill: { color: theme.accent } });
        slide.addShape(pptx.ShapeType.triangle, { x: 9.3, y: -0.2, w: 0.8, h: 0.8, fill: { color: theme.accent, transparency: 80 }, rotate: 180 });

        let bodyText = slideText;
        const titleMatch = bodyText.match(/Title:\s*(.+)/i);
        const title = titleMatch ? titleMatch[1].trim() : "Slide " + (i + 1);
        bodyText = bodyText.replace(/Title:\s*(.+)/i, '').trim();

        const notesMatch = bodyText.match(/Speaker Notes:\s*([\s\S]*?)$/i);
        if (notesMatch) {
          slide.addNotes(notesMatch[1].trim());
          bodyText = bodyText.replace(/Speaker Notes:\s*([\s\S]*?)$/i, '').trim();
        }

        slide.addText(title, { x: 0.5, y: 0.4, w: '90%', h: 0.8, fontSize: 36, bold: true, color: theme.title, fontFace: 'Arial', margin: 0, valign: 'middle' });
        slide.addShape(pptx.ShapeType.line, { x: 0.5, y: 1.3, w: 2.5, h: 0, line: { color: theme.accent, width: 3 } });

        const mermaidMatch = bodyText.match(/```mermaid\s*([\s\S]*?)```/i);
        const graphMatch = bodyText.match(/```(?:json|graph)[\s\S]*?\n([\s\S]*?)```/i);
        let hasVisual = false;
        
        const renderVisualToPng = async (jsonStr: string) => {
          try {
            const cleanJson = extractJSON(jsonStr);
            const data = JSON.parse(cleanJson);
            if (data.steps && data.connections) {
              // It's a flowchart. We need a way to render it to PNG.
              // We can use a temporary hidden div if needed, but for now let's hope 
              // we can find a rendered flowchart in the document if it exists.
              const flowchartNodes = document.querySelectorAll('.flowchart-node-rendered');
              if (flowchartNodes.length > 0) {
                 const { toPng } = await import('html-to-image');
                 // This is a heuristic: we take the first available one or try to match.
                 // For now, let's just use html-to-image on the first one as a proof of concept.
                 return await toPng(flowchartNodes[0] as HTMLElement, { backgroundColor: '#ffffff', pixelRatio: 2 });
              }
            }
            return null;
          } catch(e) { return null; }
        };

        if (mermaidMatch) {
          hasVisual = true;
          bodyText = bodyText.replace(mermaidMatch[0], '');
          const pngDataUrl = await renderMermaidToPNG(mermaidMatch[1].trim());
          if (pngDataUrl) {
            slide.addShape(pptx.ShapeType.rect, { x: 5.2, y: 1.5, w: 4.3, h: 3.8, fill: { color: isDarkMode ? '1E293B' : 'F1F5F9' }, rectRadius: 0.2 });
            slide.addImage({ data: pngDataUrl, x: 5.3, y: 1.6, w: 4.1, h: 3.6, sizing: { type: 'contain', w: 4.1, h: 3.6 } });
          }
        } else if (graphMatch) {
          hasVisual = true;
          bodyText = bodyText.replace(graphMatch[0], '');
          try {
            const jsonStr = graphMatch[1].trim();
            const cleanJson = extractJSON(jsonStr);
            const jsonObj = JSON.parse(cleanJson);
            
            if (jsonObj.steps && jsonObj.connections) {
              // FLOWCHART detected in PPT
              const pngDataUrl = await renderVisualToPng(jsonStr);
              if (pngDataUrl) {
                slide.addShape(pptx.ShapeType.rect, { x: 5.2, y: 1.5, w: 4.3, h: 3.8, fill: { color: isDarkMode ? '1E293B' : 'F1F5F9' }, rectRadius: 0.2 });
                slide.addImage({ data: pngDataUrl, x: 5.3, y: 1.6, w: 4.1, h: 3.6, sizing: { type: 'contain', w: 4.1, h: 3.6 } });
              }
            } else {
              // GRAPH detected in PPT
              const rawData = Array.isArray(jsonObj) ? jsonObj : jsonObj.data;
              if (rawData && rawData.length > 0) {
                const firstObj = rawData[0];
                const labelKeys = ['name', 'label', 'Category', 'period', 'Year', 'month'];
                const labelKey = Object.keys(firstObj).find(k => labelKeys.includes(k)) || Object.keys(firstObj)[0];
                const labelsArr = rawData.map((d: any) => String(d[labelKey] || 'Item'));
                
                // Identify all potential numeric keys (excluding the label key)
                const valueKeys = Object.keys(firstObj).filter(k => k !== labelKey && !isNaN(parseFloat(String(firstObj[k]))));
                
                let chartData;
                if (valueKeys.length > 0) {
                  chartData = valueKeys.map(key => ({
                    name: key,
                    labels: labelsArr,
                    values: rawData.map((d: any) => {
                       const val = parseFloat(String(d[key]));
                       return isNaN(val) ? 0 : val;
                    })
                  }));
                } else {
                  chartData = [{ name: "Data", labels: labelsArr, values: rawData.map(() => 0) }];
                }
                
                slide.addChart(pptx.ChartType.bar, chartData, { 
                  x: 5.2, y: 1.5, w: 4.3, h: 3.8, 
                  showValue: true, 
                  barDir: 'col', 
                  chartColors: [theme.accent, '3b82f6', '10b981', 'f59e0b', 'ef4444', '8b5cf6'] 
                });
              }
            }
          } catch (e) { console.error("PPT Visual Error", e); }
        }

        const cleanBody = bodyText.replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1').replace(/`(.*?)`/g, '$1');
        const bodyLines = cleanBody.split('\n').filter(l => l.trim() && !l.trim().toLowerCase().startsWith('content:')).map(l => l.replace(/^[-*]\s*/, '').trim());
        if (bodyLines.length > 0) {
          slide.addText(bodyLines.join('\n'), { x: 0.5, y: 1.6, w: hasVisual ? 4.5 : 8.5, h: 3.5, fontSize: 20, color: theme.body, bullet: { code: '2022' }, lineSpacing: 28, valign: 'top' });
        }
        slide.addText(`${i + 1}`, { x: 9.3, y: 5.2, w: 0.5, h: 0.3, fontSize: 10, color: theme.body, align: 'right' });
      }
      pptx.writeFile({ fileName: `Academic_Presentation_${Date.now()}.pptx` });
    } catch (e) {
      console.error("PPT Export failed", e);
      alert("PPT Export failed.");
    }
  };

  const createNewNote = async () => {
    if (!userId) return;
    const { data } = await supabase.from('notes').insert({ user_id: userId, title: "New Note", content: {} }).select().single();
    if (data) {
      setNotesList([data, ...notesList]);
      setActiveNoteId(data.id);
      lastLoadedId.current = null;
    }
  };

  const deleteNote = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm("Delete this note?")) return;
    await supabase.from('notes').delete().eq('id', id);
    setNotesList(prev => prev.filter(n => n.id !== id));
    if (activeNoteId === id) {
      setActiveNoteId(null);
      editor?.commands.clearContent();
    }
  };

  const handleToggleSelection = (id: string) => {
    const newSet = new Set(selectedNoteIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedNoteIds(newSet);
  };

  // --- AGENT GENERATION LOGIC ---

  const extractTextFromPDF = async (file: File): Promise<string> => {
    const pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((it: any) => it.str).join(' ');
      fullText += `[Page ${i}] ${pageText}\n`;
    }
    return fullText;
  };

  const extractTextFromDocx = async (file: File): Promise<string> => {
    const mammoth = await import('mammoth');
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value || '';
  };

  const extractTextFromTxt = async (file: File): Promise<string> => {
    return await file.text();
  };

  const processImageFile = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const renderPagesToImages = async (file: File, maxPages: number = 5): Promise<string[]> => {
    const pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const images: string[] = [];
    const numPages = Math.min(pdf.numPages, maxPages);
    for (let i = 1; i <= numPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 1.0 });
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      if (context) {
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        await page.render({ canvasContext: context, viewport, canvas }).promise;
        images.push(canvas.toDataURL('image/jpeg', 0.8));
      }
    }
    return images;
  };

  const handleAgentFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFiles = e.target.files;
    if (!uploadedFiles) return;

    for (const f of Array.from(uploadedFiles)) {
       try {
         let text = '';
         let isScanned = false;
         let pageImages: string[] = [];
         
         const ext = f.name.toLowerCase().split('.').pop();
         
         if (ext === 'pdf') {
           text = await extractTextFromPDF(f);
           isScanned = text.trim().length < 50;
           if (isScanned) pageImages = await renderPagesToImages(f);
         } else if (ext === 'docx') {
           text = await extractTextFromDocx(f);
         } else if (ext === 'txt') {
           text = await extractTextFromTxt(f);
         } else if (['png', 'jpg', 'jpeg', 'webp'].includes(ext || '')) {
           const imgData = await processImageFile(f);
           pageImages = [imgData];
           isScanned = true;
           text = `[Visual Document: ${f.name}]`;
         }
         
         const newFileObj = {
           id: Math.random().toString(36).substr(2, 9),
           name: f.name,
           content: text,
           isScanned,
           pageImages
         };
         
         if (text && !isScanned) {
           fetch('/api/pdf-process', {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify({ pdfId: newFileObj.id, text })
           }).catch(console.error);
         }

         setAgentFiles(prev => [...prev, newFileObj]);
       } catch (err) { console.error('Agent file parsing failed:', err); }
    }
  };

  const handleAgentGenerate = async (explicitGoal?: 'NOTES' | 'QUIZ', isContinuation: boolean = false) => {
    const isQuizIntent = agentQuery.toLowerCase().includes('quiz') || explicitGoal === 'QUIZ';
    const activeGoal = isQuizIntent ? 'QUIZ' : 'NOTES';
    
    // Automatic Mode Detection
    const activeMode = agentFiles.length > 0 ? 'DOCUMENT_MODE' : 'TOPIC_MODE';

    if (activeMode === 'TOPIC_MODE' && !agentQuery.trim()) return;

    setIsAgentGenerating(true);
    setAgentProgress(5);

    const interval = setInterval(() => {
      setAgentProgress(prev => (prev < 90 ? prev + Math.random() * 5 : prev));
    }, 1000);

    try {
      // If continuing, adjust the query to signal resumption
      const finalQuery = isContinuation && continuationToken 
        ? `CONTINUE GENERATION EXACTLY FROM: ${continuationToken}. Do not repeat previous content. Resume with full detail.` 
        : agentQuery;

      const response = await fetch('/api/notes-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: activeMode,
          goal: activeGoal,
          query: finalQuery,
          files: agentFiles.map(f => ({ 
            id: f.id, 
            name: f.name, 
            content: f.content, 
            is_scanned: f.isScanned, 
            page_images: f.pageImages 
          })),
          difficulty: agentDifficulty,
          offline: agentOffline
        })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      clearInterval(interval);
      setAgentProgress(100);
      
      const rawNotes = data.notes || '';
      const continuationMatch = rawNotes.match(/⏭ CONTINUE FROM:\s*(.*)/i);
      const cleanNotes = rawNotes.replace(/⏭ CONTINUE FROM:\s*.*/i, '').trim();

      setTimeout(() => {
        if (isContinuation) {
           editor?.commands.insertContent(cleanNotes);
        } else {
           editor?.commands.setContent(cleanNotes);
        }

        if (continuationMatch && continuationMatch[1]) {
           setContinuationToken(continuationMatch[1].trim());
           // Keep modal open or show an indicator that more is available
        } else {
           setContinuationToken(null);
           setShowAgentModal(false);
           setAgentQuery('');
           setAgentFiles([]);
        }
        setIsAgentGenerating(false);
      }, 500);

    } catch (error) {
      console.error('Agent generation failed:', error);
      alert('Failed to generate. Please try again.');
      setIsAgentGenerating(false);
    } finally {
      clearInterval(interval);
    }
  };

  if (!editor) return null;

  return (

    <div className="flex h-screen bg-[#F8FAFC] text-slate-900 font-sans overflow-hidden">


      <style dangerouslySetInnerHTML={{ __html: `
        .ProseMirror { font-size: 1.05rem; line-height: 1.6; color: #334155; }
        .ProseMirror p { margin-top: 0; margin-bottom: 0.5em; }
        .ProseMirror ul, .ProseMirror ol { margin-top: 0.2em; margin-bottom: 0.5em; padding-left: 1.2rem; }
        .ProseMirror li { margin-bottom: 0.2em; }
        .ProseMirror h1 { font-size: 2.5rem; font-weight: 800; color: #0f172a; margin: 1.2em 0 0.4em; letter-spacing: -0.02em; }
        .ProseMirror h2 { font-size: 1.8rem; font-weight: 700; color: #1e293b; margin: 1rem 0 0.3em; }
        .ProseMirror h3 { font-size: 1.4rem; font-weight: 600; color: #334155; margin: 0.8em 0 0.25em; }
        
        .ProseMirror ul[data-type="taskList"] { list-style: none; padding: 0; margin: 1em 0; }
        .ProseMirror ul[data-type="taskList"] li { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 0.6em; }
        .ProseMirror ul[data-type="taskList"] li > label { flex-shrink: 0; margin-top: 5px; cursor: pointer; }
        .ProseMirror ul[data-type="taskList"] li > label input[type="checkbox"] { 
            appearance: none; width: 20px; height: 20px; border: 2px solid #cbd5e1; border-radius: 6px; 
            cursor: pointer; position: relative; transition: all 0.2s; background: white;
        }
        .ProseMirror ul[data-type="taskList"] li > label input[type="checkbox"]:checked { background: #4f46e5; border-color: #4f46e5; }
        .ProseMirror ul[data-type="taskList"] li > label input[type="checkbox"]:checked::after {
            content: ''; position: absolute; left: 6px; top: 2px; width: 5px; height: 10px;
            border: solid white; border-width: 0 2px 2px 0; transform: rotate(45deg);
        }
        .ProseMirror ul[data-type="taskList"] li[data-checked="true"] > div { color: #94a3b8; text-decoration: line-through; }
        .ProseMirror ul[data-type="taskList"] li > div { flex: 1; }

        .ProseMirror mark { background-color: #fef08a; border-radius: 4px; padding: 0.1em 0.3em; box-decoration-break: clone; font-weight: 600; color: #854d0e; }
        
        .ProseMirror blockquote { border-left: 4px solid #e2e8f0; padding-left: 1rem; margin-left: 0; color: #64748b; font-style: italic; margin: 0.5rem 0; }
        .ProseMirror hr { border: none; border-top: 2px solid #f1f5f9; margin: 1.5rem 0; }
        .ProseMirror pre { background: #0f172a; color: #f8fafc; font-family: 'JetBrains Mono', monospace; padding: 1rem; border-radius: 0.5rem; overflow-x: auto; margin: 1.5rem 0; font-size: 0.9rem; }
        .ProseMirror pre code { color: inherit; pading: 0; background: none; font-size: inherit; }
        .ProseMirror code { background: #f1f5f9; color: #475569; padding: 0.2em 0.4em; border-radius: 4px; font-family: 'JetBrains Mono', monospace; font-size: 0.9em; }

        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
      ` }} />

      {/* SIDEBAR */}
      <div className={`glass-panel border-r-white/20 transition-all duration-500 flex flex-col shrink-0 z-30 overflow-hidden ${showSidebar ? 'w-80 opacity-100' : 'w-0 opacity-0'}`}>
        <div className="p-6 flex items-center justify-between border-b border-white/10 min-w-[20rem]">
          <h2 className="font-black text-xl text-slate-800 flex items-center gap-3 tracking-tight lowercase">
            <div className="p-2.5 bg-gradient-to-tr from-indigo-600 to-violet-600 rounded-xl text-white shadow-lg shadow-indigo-200 animate-glow"><FileText size={20} /></div>
            {isSelectionMode ? `Selected (${selectedNoteIds.size})` : 'Library'}
          </h2>
          <div className="flex items-center gap-2">
            <button onClick={() => { setIsSelectionMode(!isSelectionMode); setSelectedNoteIds(new Set()); }} className={`p-2 rounded-xl transition-all ${isSelectionMode ? 'bg-red-50 text-red-600' : 'text-slate-400 hover:bg-slate-100'}`}>
              {isSelectionMode ? <X size={20} /> : <Trash2 size={20} />}
            </button>
            {!isSelectionMode && (
              <button onClick={createNewNote} className="p-2 bg-slate-900 text-white rounded-xl hover:bg-indigo-600 transition-all shadow-md"><Plus size={22} /></button>
            )}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar min-w-[20rem]">
          {notesList.map(note => {
            const isSelected = selectedNoteIds.has(note.id);
            const isActive = activeNoteId === note.id;
            return (
              <div key={note.id} onClick={() => isSelectionMode ? handleToggleSelection(note.id) : setActiveNoteId(note.id)}
                className={`group relative p-4 rounded-2xl cursor-pointer transition-all duration-300 border ${isSelectionMode ? (isSelected ? 'bg-red-50 border-red-200' : 'bg-white border-transparent hover:border-slate-200') : (isActive ? 'bg-white border-indigo-100 shadow-xl shadow-indigo-50/50 translate-x-1' : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200')}`}>
                <div className="flex items-start gap-4">
                  {isSelectionMode && (
                    <div className={`mt-1 shrink-0 ${isSelected ? 'text-red-500' : 'text-slate-300'}`}>
                      {isSelected ? <CheckSquare size={20} /> : <Square size={20} />}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className={`font-bold truncate text-[0.95rem] ${isActive ? 'text-indigo-600' : 'text-slate-700'}`}>{note.title || "Untitled Note"}</div>
                    <div className="flex items-center gap-3 text-[0.7rem] font-medium text-slate-400 mt-1.5 uppercase tracking-wider">
                      <span className="flex items-center gap-1.5"><Calendar size={12} /> {new Date(note.updated_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
                {!isSelectionMode && (
                  <button onClick={(e) => deleteNote(e, note.id)} className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"><Trash2 size={16} /></button>
                )}
              </div>
            );
          })}
        </div>

        {isSelectionMode && (
          <div className="p-4 border-t border-slate-100 bg-white">
            <button onClick={async () => { if (confirm(`Delete ${selectedNoteIds.size} notes?`)) { await supabase.from('notes').delete().in('id', Array.from(selectedNoteIds)); setNotesList(prev => prev.filter(n => !selectedNoteIds.has(n.id))); setIsSelectionMode(false); } }}
              disabled={selectedNoteIds.size === 0} className="w-full flex items-center justify-center gap-2 px-4 py-4 rounded-2xl bg-red-500 text-white font-bold hover:bg-red-600 disabled:bg-slate-100 disabled:text-slate-300 transition-all shadow-lg">
              <Trash2 size={18} /> Delete Selected
            </button>
          </div>
        )}
      </div>

      {/* MAIN CONTENT WRAPPER */}
      <div className="flex-1 flex flex-col h-full relative overflow-hidden">

        {/* TOOLBAR */}
        <div className="h-20 glass-panel px-6 flex items-center justify-between z-20 shadow-sm border-b-white/20">
          <div className="flex items-center gap-4">
            <button onClick={() => setShowSidebar(!showSidebar)} className="p-2.5 hover:bg-white/50 rounded-xl text-slate-500 transition-all active:scale-95">{showSidebar ? <ChevronLeft size={22} /> : <Menu size={22} />}</button>
            <div className="h-8 w-[1px] bg-slate-300/30" />

            {/* Font Size Handler */}
            <div className="flex items-center gap-1 bg-white/40 p-1 rounded-xl border border-white/40 ml-2 backdrop-blur-md shadow-sm">
              <Type size={16} className="ml-2 text-slate-400" />
              <select
                onChange={(e) => editor.chain().focus().setFontSize(e.target.value).run()}
                className="bg-transparent text-sm font-bold text-slate-600 outline-none px-2 cursor-pointer"
                defaultValue="16px"
              >
                <option value="12px">12</option>
                <option value="14px">14</option>
                <option value="16px">16</option>
                <option value="18px">18</option>
                <option value="24px">24</option>
                <option value="32px">32</option>
              </select>
            </div>
          </div>

          <div className="flex gap-1 bg-white/20 p-1.5 rounded-2xl border border-white/30 shadow-md backdrop-blur-md overflow-x-auto custom-scrollbar">
            <FormatBtn onClick={() => editor.chain().focus().toggleBold().run()} isActive={editor.isActive('bold')} icon={<Bold size={18} />} />
            <FormatBtn onClick={() => editor.chain().focus().toggleItalic().run()} isActive={editor.isActive('italic')} icon={<Italic size={18} />} />
            <FormatBtn onClick={() => editor.chain().focus().toggleUnderline().run()} isActive={editor.isActive('underline')} icon={<UnderlineIcon size={18} />} />
            <FormatBtn onClick={() => editor.chain().focus().toggleStrike().run()} isActive={editor.isActive('strike')} icon={<Strikethrough size={18} />} />
            <FormatBtn onClick={() => editor.chain().focus().toggleHighlight().run()} isActive={editor.isActive('highlight')} icon={<Highlighter size={18} />} />

            <div className="w-[1px] h-6 bg-slate-300 mx-1 self-center shrink-0" />

            <FormatBtn onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} isActive={editor.isActive('heading', { level: 1 })} icon={<Heading1 size={18} />} />
            <FormatBtn onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} isActive={editor.isActive('heading', { level: 2 })} icon={<Heading2 size={18} />} />
            <FormatBtn onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} isActive={editor.isActive('heading', { level: 3 })} icon={<Heading3 size={18} />} />

            <div className="w-[1px] h-6 bg-slate-300 mx-1 self-center shrink-0" />

            <FormatBtn onClick={() => editor.chain().focus().toggleTaskList().run()} isActive={editor.isActive('taskList')} icon={<ListTodo size={18} />} />

            <div className="w-[1px] h-6 bg-slate-300 mx-1 self-center shrink-0" />

            <FormatBtn onClick={() => editor.chain().focus().setTextAlign('left').run()} isActive={editor.isActive({ textAlign: 'left' })} icon={<AlignLeft size={18} />} />
            <FormatBtn onClick={() => editor.chain().focus().setTextAlign('center').run()} isActive={editor.isActive({ textAlign: 'center' })} icon={<AlignCenter size={18} />} />
            <FormatBtn onClick={() => editor.chain().focus().setTextAlign('right').run()} isActive={editor.isActive({ textAlign: 'right' })} icon={<AlignRight size={18} />} />
          </div>

          <div className="flex items-center gap-3">
            <button onClick={saveVersion} className="p-2.5 text-slate-400 hover:text-indigo-600 hover:bg-white/50 rounded-xl transition-all" title="Save Version"><Save size={20} /></button>
            <button onClick={() => setShowHistoryPanel(!showHistoryPanel)} className={`p-2.5 rounded-xl transition-all ${showHistoryPanel ? 'bg-indigo-50 text-indigo-600' : 'text-slate-400 hover:text-indigo-600 hover:bg-white/50'}`} title="History"><History size={20} /></button>
            <div className="h-8 w-[1px] bg-slate-300/30 mx-1" />
            <button 
              onClick={() => setShowAgentModal(true)} 
              className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white rounded-xl shadow-lg shadow-indigo-200 flex items-center gap-2 text-sm font-bold transition-all hover:scale-105 active:scale-95"
              title="Magic Agent Writer"
            >
              <Wand2 size={18} />
              <span>Magic Writer</span>
            </button>
            <div className="h-8 w-[1px] bg-slate-300/30 mx-1" />
            <button onClick={() => setShowFeaturePanel(!showFeaturePanel)} className={`p-2.5 rounded-xl transition-all duration-300 ${showFeaturePanel ? 'bg-indigo-600 text-white shadow-lg animate-glow' : 'text-slate-400 hover:text-indigo-600 hover:bg-white/50'}`} title="AI Engines">
              <Sparkles size={20} className={showFeaturePanel ? "animate-pulse" : ""} />
            </button>
            <div className="h-8 w-[1px] bg-slate-300/30 mx-1" />
            <button onClick={handlePdfExport} disabled={exportingPdf} className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all" title="Export PDF">
              {exportingPdf ? <Loader2 size={20} className="animate-spin" /> : <FileText size={20} />}
            </button>
            <button onClick={handleDocxExport} className="p-2.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-xl transition-all" title="Export DOCX"><Download size={20} /></button>
            <button onClick={handlePngExport} className="p-2.5 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-xl transition-all" title="Export PNG"><Sparkles size={20} /></button>
          </div>
        </div>

        {/* MAIN BODY (EDITOR + FEATURE PANEL) */}
        <div className="flex-1 flex flex-row overflow-hidden relative">

          {/* EDITOR AREA */}
          <div className="flex-1 overflow-y-auto bg-gradient-to-b from-white to-slate-50/50 p-6 sm:p-12 custom-scrollbar relative">
            <div className="max-w-4xl mx-auto min-h-full">
              {activeNoteId ? (
                <div className="relative group">
                  <EditorContent editor={editor} />
                  {isGenerating && (
                    <div className="fixed bottom-10 right-10 glass-panel text-slate-800 px-6 py-4 rounded-3xl shadow-2xl flex items-center gap-4 text-sm font-black animate-slide-up z-[60] border-white min-w-[200px] animate-glow">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-200">
                        <Wand2 size={16} className="text-white animate-pulse" />
                      </div>
                      <span className="tracking-tight uppercase">AI Magic in progress...</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-[70vh] animate-slide-up">
                  <div className="relative mb-10">
                    <div className="absolute inset-0 bg-indigo-500/20 blur-3xl rounded-full animate-breathing" />
                    <div className="relative w-32 h-32 glass-panel rounded-3xl flex items-center justify-center shadow-2xl animate-glow border-white/40">
                      <FileText size={56} className="text-indigo-600 animate-pulse" />
                    </div>
                  </div>
                  <h3 className="text-4xl font-black text-slate-800 tracking-tighter mb-4">Your canvas is waiting</h3>
                  <p className="text-slate-400 font-medium text-lg max-w-sm text-center leading-relaxed">
                    Start typing or use <span className="text-indigo-600 font-bold">AI Engines</span> to generate deep academic insights.
                  </p>
                  <div className="mt-10 flex gap-4">
                    <button onClick={createNewNote} className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-xl shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-95 flex items-center gap-2">
                      <Plus size={20} /> Create New Note
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* HISTORY PANEL */}
          {showHistoryPanel && (
            <div className="w-80 glass-panel border-l border-white/20 flex flex-col shrink-0 animate-slide-left z-20">
              <div className="p-6 border-b border-white/10 flex items-center justify-between">
                <h3 className="font-black text-lg text-slate-800 flex items-center gap-2">
                  <History size={18} className="text-indigo-600" /> Version History
                </h3>
                <button onClick={() => setShowHistoryPanel(false)} className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg"><X size={18} /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                {noteVersions.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 text-sm italic">No history preserved yet.</div>
                ) : (
                  noteVersions.map(v => (
                    <div key={v.id} onClick={() => revertToVersion(v)} className="p-4 bg-white/50 border border-transparent hover:border-indigo-200 rounded-2xl cursor-pointer transition-all hover:bg-white group">
                      <div className="text-xs font-bold text-indigo-600 mb-1 uppercase tracking-wider">{new Date(v.created_at).toLocaleDateString()}</div>
                      <div className="text-sm font-semibold text-slate-700">{new Date(v.created_at).toLocaleTimeString()}</div>
                      <div className="text-[0.7rem] text-slate-400 mt-2 group-hover:text-indigo-500 transition-all font-bold">Click to Restore</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* SMART FEATURE PANEL (Right Drawer) */}
          <div className={`glass-panel border-l-white/20 transition-all duration-500 flex flex-col shrink-0 z-30 overflow-hidden ${showFeaturePanel ? 'w-80 opacity-100 animate-slide-in-right' : 'w-0 opacity-0'}`}>
            <div className="p-6 flex items-center justify-between border-b border-white/20 min-w-[20rem]">
              <h2 className="font-black text-xl text-slate-800 flex items-center gap-3 tracking-tight uppercase">
                <div className="p-2.5 bg-gradient-to-tr from-indigo-600 to-violet-600 rounded-xl text-white shadow-lg shadow-indigo-200/50 animate-glow"><Sparkles size={20} /></div>
                AI Engines
              </h2>
              <button onClick={() => setShowFeaturePanel(false)} className="p-2 text-slate-400 hover:bg-white/50 rounded-xl transition-all active:scale-95">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar min-w-[20rem]">
              <div className="grid grid-cols-4 gap-3">
                {ENGINES.map(engine => {
                  const Icon = {
                    Sparkles,
                    FileText: BookOpen,
                    Share2,
                    GitBranch,
                    BarChart3,
                    FilePieChart,
                    Presentation,
                    GraduationCap
                  }[engine.icon] || Sparkles;

                  const colors: Record<string, string> = {
                    indigo: 'bg-indigo-600',
                    emerald: 'bg-emerald-600',
                    blue: 'bg-blue-600',
                    purple: 'bg-purple-600',
                    orange: 'bg-orange-600',
                    cyan: 'bg-cyan-600',
                    rose: 'bg-rose-600',
                    amber: 'bg-amber-600',
                  };

                  const isSelected = selectedEngine === engine.id;

                  return (
                    <button
                      key={engine.id}
                      onClick={() => setSelectedEngine(engine.id)}
                      className={`relative p-3.5 rounded-2xl flex items-center justify-center transition-all duration-300 group/btn ${isSelected
                        ? `${colors[engine.color] || 'bg-indigo-600'} text-white shadow-xl scale-110 z-10`
                        : 'glass-card text-slate-400 hover:text-indigo-600 hover:bg-white'
                        }`}
                      title={engine.name}
                    >
                      <Icon size={24} className={isSelected ? "animate-pulse" : "group-hover/btn:scale-110 transition-transform"} />
                      {isSelected && (
                        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-white rounded-full shadow-lg border border-white/20" />
                      )}
                    </button>
                  );
                })}
              </div>

              <hr className="border-slate-100" />

              <div className="space-y-2">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
                  {ENGINES.find(e => e.id === selectedEngine)?.name} FEATURES
                </h3>
                {FEATURES[selectedEngine]?.map(feature => (
                  <button
                    key={feature.id}
                    onClick={() => handleEngineGeneration(feature.id)}
                    disabled={isEngineGenerating}
                    className="w-full text-left p-3 rounded-xl glass-card text-sm font-semibold text-slate-600 border border-transparent hover:border-indigo-100 transition-all flex items-center justify-between group disabled:opacity-50 active:scale-[0.98]"
                  >
                    <span className="group-hover:text-indigo-600 transition-colors">{feature.name}</span>
                    <ChevronLeft size={16} className="text-slate-300 rotate-180 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all" />
                  </button>
                ))}
              </div>
            </div>

            {isEngineGenerating && (
              <div className="p-4 border-t border-slate-100 bg-indigo-50/50 flex items-center gap-3 animate-pulse">
                <Loader2 size={18} className="text-indigo-600 animate-spin" />
                <span className="text-sm font-bold text-indigo-600">Engine working...</span>
              </div>
            )}
          </div>
        </div>

        {/* FIXED AI APPROVAL BAR */}
        {showApprovalModal && (
          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] w-full max-w-2xl px-6">
            <div className="bg-slate-900/95 backdrop-blur-xl border border-white/20 p-2 shadow-2xl rounded-3xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-4">
              <div className="px-5 py-2 hidden md:block border-r border-white/10 mr-2">
                <span className="text-white font-bold text-sm flex items-center gap-2">
                  <Sparkles size={16} className="text-indigo-400" /> AI Content
                </span>
              </div>
              <button onClick={handleApproveContent} className="flex-1 py-3 px-6 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-2xl transition-all flex items-center justify-center gap-2">
                <Check size={18} /> Keep
              </button>
              <button onClick={handleRetryGeneration} className="flex-1 py-3 px-6 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-2xl transition-all flex items-center justify-center gap-2">
                <RefreshCw size={18} /> Retry
              </button>
              <button onClick={handleDeleteGenerated} className="flex-1 py-3 px-6 bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white font-bold rounded-2xl transition-all flex items-center justify-center gap-2">
                <Trash2 size={18} /> Discard
              </button>
            </div>
          </div>
        )}

        {/* MODALS */}
        {mindmapData && (
          <Mindmap data={mindmapData} onClose={() => setMindmapData(null)} documentContext={editor.getText()} />
        )}

        {/* AGENT MAGIC MODAL */}
        {showAgentModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
             <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-[2.5rem] shadow-3xl overflow-hidden animate-in zoom-in-95 duration-300">
               
                {isAgentGenerating ? (
                  <div className="p-20 text-center space-y-8 flex flex-col items-center justify-center">
                    <div className="relative w-48 h-48 mb-4">
                      {/* Outer Ring */}
                      <div className="absolute inset-0 border-2 border-indigo-500/10 rounded-full scale-110"></div>
                      {/* Spinning Ring */}
                      <div 
                        className="absolute inset-0 border-4 border-indigo-500 rounded-full border-t-transparent animate-spin"
                        style={{ animationDuration: '1.5s' }}
                      ></div>
                      {/* Inner Glow */}
                      <div className="absolute inset-4 bg-indigo-500/5 rounded-full blur-2xl animate-pulse"></div>
                      {/* Icon */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Sparkles className="text-indigo-400 w-16 h-16 animate-bounce" />
                      </div>
                    </div>
                    <div className="space-y-4 max-w-sm w-full text-center">
                       <h2 className="text-3xl font-black bg-gradient-to-r from-indigo-400 via-violet-400 to-indigo-400 bg-clip-text text-transparent transform transition-all duration-500">
                         {currentAgentStepText}
                       </h2>
                       <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden border border-white/5 mx-auto">
                          <div className="h-full bg-gradient-to-r from-indigo-600 to-violet-600 transition-all duration-700 ease-out shadow-[0_0_20px_rgba(79,70,229,0.5)]" style={{ width: `${agentProgress}%` }}></div>
                       </div>
                       <div className="flex justify-between items-center mt-2 px-1">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest text-left">Mastering Concepts</span>
                          <span className="text-[10px] font-black text-indigo-400">{Math.round(agentProgress)}%</span>
                       </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="p-8 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
                       <div className="flex items-center gap-3 text-left">
                          <div className="p-2.5 bg-indigo-600/10 border border-indigo-500/30 rounded-xl">
                            <Wand2 size={24} className="text-indigo-400" />
                          </div>
                          <div>
                            <h2 className="text-xl font-black text-white tracking-tight leading-none">Agent Magic Writer</h2>
                            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1.5">Universal AI Study Partner</p>
                          </div>
                       </div>
                       <button onClick={() => setShowAgentModal(false)} className="p-2.5 hover:bg-slate-800 rounded-xl text-slate-500 transition-all active:scale-90 text-left"><X size={20} /></button>
                    </div>

                    <div className="p-8 space-y-10">
                       <div className="space-y-6">
                          {/* Choice Chips */}
                          <div className="flex gap-2 text-left">
                             <div className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border transition-all ${agentFiles.length > 0 ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-400' : 'bg-slate-800 border-slate-700 text-slate-600'}`}>
                                {agentFiles.length > 0 ? `📁 ${agentFiles.length} Doc(s) Syncing` : 'Knowledge mode'}
                             </div>
                             {agentQuery.toLowerCase().includes('quiz') && (
                               <div className="px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 animate-pulse">
                                 Smart Quiz Target
                               </div>
                             )}
                          </div>

                          {/* Unified Input Bar */}
                          <div className="relative group">
                            <input 
                              value={agentQuery}
                              onChange={(e) => setAgentQuery(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && handleAgentGenerate()}
                              placeholder="Type topic (e.g. Quantum Physics) or upload file..."
                              className="w-full bg-slate-950/80 border-2 border-slate-800 focus:border-indigo-500/40 rounded-3xl pl-8 pr-32 py-6 text-lg text-white transition-all font-bold placeholder:text-slate-700 shadow-inner text-left"
                            />
                            <div className="absolute top-1/2 right-4 -translate-y-1/2 flex items-center gap-2">
                               {/* Upload Button */}
                               <label className="p-3 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-2xl cursor-pointer transition-all border border-slate-700 shadow-lg group-hover:border-indigo-500/30">
                                  <FileUp size={20} />
                                  <input type="file" id="agentFileInput" className="hidden" multiple onChange={handleAgentFileChange} />
                               </label>
                               {/* Action Button */}
                               <button 
                                onClick={() => handleAgentGenerate()}
                                disabled={!agentQuery.trim() && agentFiles.length === 0}
                                className="p-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl transition-all shadow-lg active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed"
                               >
                                  <ArrowRight size={20} />
                               </button>
                            </div>
                          </div>                           {/* File Chips */}
                          {agentFiles.length > 0 && (
                            <div className="flex flex-wrap gap-2 animate-in slide-in-from-top-2">
                              {agentFiles.map(f => (
                                <div key={f.id} className="bg-slate-800/80 backdrop-blur-md px-3 py-2 rounded-xl border border-indigo-500/30 flex items-center gap-2 group transition-all text-left">
                                  <FileText className="text-indigo-400 shrink-0" size={14} />
                                  <span className="text-[11px] font-bold text-slate-300 truncate max-w-[150px]">{f.name}</span>
                                  <button onClick={() => setAgentFiles(prev => prev.filter(p => p.id !== f.id))} className="text-slate-500 hover:text-red-400"><X size={12} /></button>
                                </div>
                              ))}
                              <button onClick={() => setAgentFiles([])} className="text-[10px] font-black text-slate-600 hover:text-slate-400 uppercase tracking-widest px-2">Clear All</button>
                            </div>
                          )}

                          {/* Continuation Notice */}
                          {continuationToken && (
                            <div className="p-4 bg-indigo-500/10 border border-indigo-500/30 rounded-2xl flex items-center justify-between animate-in fade-in slide-in-from-bottom-2">
                               <div className="flex items-center gap-3">
                                  <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-400">
                                     <ArrowRight size={16} />
                                  </div>
                                  <div>
                                     <p className="text-xs font-bold text-white">Generation Paused</p>
                                     <p className="text-[10px] text-slate-500 font-medium">Last topic: {continuationToken}</p>
                                  </div>
                               </div>
                               <button 
                                 onClick={() => handleAgentGenerate(undefined, true)}
                                 className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-xl transition-all shadow-lg active:scale-95"
                               >
                                 Continue
                               </button>
                            </div>
                          )}
                       </div>

                       <div className="grid grid-cols-2 gap-8 pt-6 border-t border-slate-800/50">
                          <div className="space-y-3">
                            <label className="text-[10px] font-black uppercase text-slate-600 tracking-[0.15em] ml-1 text-left block">Learning Depth</label>
                            <select 
                              value={agentDifficulty}
                              onChange={(e) => setAgentDifficulty(e.target.value)}
                              className="w-full bg-slate-950 border-2 border-slate-800 rounded-2xl px-5 py-3 text-slate-300 text-sm font-bold focus:outline-none hover:border-slate-700 transition-all cursor-pointer"
                            >
                              <option>Beginner</option>
                              <option>Intermediate</option>
                              <option>Advanced</option>
                            </select>
                          </div>
                          <div className="space-y-3 text-left">
                            <label className="text-[10px] font-black uppercase text-slate-600 tracking-[0.15em] ml-1 block">AI Orchestration</label>
                            <button 
                              onClick={() => setAgentOffline(!agentOffline)}
                              className={`w-full py-3 rounded-2xl border-2 flex items-center justify-center gap-2 text-sm font-black transition-all ${agentOffline ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-900/20' : 'bg-slate-950 border-slate-800 text-slate-600 hover:border-slate-700'}`}
                            >
                              {agentOffline ? <WifiOff size={16} /> : <Wifi size={16} />}
                              {agentOffline ? 'LOCAL CORE' : 'CLOUD POWER'}
                            </button>
                          </div>
                       </div>
                    </div>
                  </>
                )}
             </div>
          </div>
        )}
      </div>
    </div>
  );
}

const FormatBtn = ({ onClick, isActive, icon }: any) => (
  <button onClick={onClick} className={`p-2.5 rounded-xl transition-all duration-300 active:scale-[0.95] ${isActive ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100 ring-1 ring-indigo-400" : "text-slate-400 hover:bg-white hover:text-indigo-600 hover:shadow-sm"}`}>{icon}</button>
);
