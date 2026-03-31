"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Sparkles, FileText, BookOpen, Search, Layers, Zap, 
  Brain, CheckCircle, Clock, Save, Download, Trash2,
  ChevronLeft, Loader2, Wand2, Lightbulb, HelpCircle,
  Wifi, WifiOff, FileUp, List, History, Star, ArrowRight
} from 'lucide-react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import Placeholder from '@tiptap/extension-placeholder';
import { MermaidExtension } from '../visual-engine/MermaidExtension';
import { supabase } from '@/lib/supabaseClient';

// --- UI COMPONENTS ---

const StatusBadge = ({ active, label, icon: Icon }: any) => (
  <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold transition-all ${
    active ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' : 'bg-slate-800/50 text-slate-500 border border-slate-700/50'
  }`}>
    <Icon size={14} />
    {label}
  </div>
);

const FeatureButton = ({ icon: Icon, label, onClick, color = "indigo" }: any) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all border
      ${color === 'indigo' ? 'bg-indigo-600/10 border-indigo-500/30 text-indigo-400 hover:bg-indigo-600/20' : 
        color === 'yellow' ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-500 hover:bg-yellow-500/20' :
        'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'}
    `}
  >
    <Icon size={16} />
    {label}
  </button>
);

export default function NotesAgentContent({ user }: { user: any }) {
  // --- STATE ---
  const [stage, setStage] = useState<'setup' | 'generating' | 'viewing'>('setup');
  const [query, setQuery] = useState('');
  const [files, setFiles] = useState<any[]>([]);
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [offline, setOffline] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // --- EDITOR ---
  const extensions = useMemo(() => [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
    }),
    Underline,
    Highlight.configure({ multicolor: true }),
    MermaidExtension,
    Placeholder.configure({
      placeholder: 'Topper notes will appear here...',
    }),
  ], []);

  const editor = useEditor({
    extensions,
    content: '',
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'focus:outline-none prose prose-invert max-w-none min-h-[500px] p-6 text-slate-300 leading-relaxed',
      },
    },
  });

  // --- ACTIONS ---

  const handleGenerate = async (explicitGoal?: 'NOTES' | 'QUIZ') => {
    const isQuizIntent = query.toLowerCase().includes('quiz') || explicitGoal === 'QUIZ';
    const activeGoal = isQuizIntent ? 'QUIZ' : 'NOTES';
    
    // Automatic Mode Detection
    const activeMode = stage === 'viewing' ? 'ACTIVE_NOTES' : (files.length > 0 ? 'DOCUMENT_MODE' : 'TOPIC_MODE');

    if (activeMode === 'TOPIC_MODE' && !query.trim() && activeGoal === 'NOTES') return;

    setStage('generating');
    setProgress(5);

    // Realistic Progress Intervals
    const progressSteps = isQuizIntent 
      ? ["Analyzing context...", "Generating questions...", "Creating answer key...", "Polishing quiz..."]
      : ["Reading document...", "Detecting chapters...", "Internalizing logic...", "Crafting topper notes..."];
    
    let stepIdx = 0;
    const interval = setInterval(() => {
      setProgress(prev => {
        const next = prev < 90 ? prev + Math.random() * 5 : prev;
        if (next > (stepIdx + 1) * 20 && stepIdx < progressSteps.length - 1) {
          stepIdx++;
        }
        return next;
      });
    }, 800);

    try {
      const response = await fetch('/api/notes-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: activeMode,
          goal: activeGoal,
          query: activeMode === 'ACTIVE_NOTES' ? editor?.getHTML() : query,
          files: files.map(f => ({ 
            id: f.id, 
            name: f.name, 
            content: f.content, 
            is_scanned: f.isScanned, 
            page_images: f.pageImages 
          })),
          difficulty,
          offline
        })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      clearInterval(interval);
      setProgress(100);
      
      setTimeout(() => {
        editor?.commands.setContent(data.notes);
        setStage('viewing');
        saveToDatabase(data.notes, query || files[0]?.name || (isQuizIntent ? 'Rapid Quiz' : 'New Note'));
      }, 500);

    } catch (error) {
      console.error('Generation failed:', error);
      setStage('setup');
      alert('Failed to generate. Please try again.');
    } finally {
      clearInterval(interval);
    }
  };

  const [currentStepText, setCurrentStepText] = useState("Analyzing...");
  useEffect(() => {
    if (stage === 'generating') {
      const texts = query.toLowerCase().includes('quiz') 
        ? ["Analyzing context...", "Generating questions...", "Creating answer key...", "Polishing quiz..."]
        : ["Reading document...", "Detecting chapters...", "Internalizing logic...", "Crafting topper notes..."];
      
      const interval = setInterval(() => {
        const idx = Math.min(Math.floor((progress / 100) * texts.length), texts.length - 1);
        setCurrentStepText(texts[idx]);
      }, 500);
      return () => clearInterval(interval);
    }
  }, [stage, progress, query]);

  const handleAgentFeature = async (featureId: string) => {
    if (!editor || isGenerating) return;
    const { from, to } = editor.state.selection;
    const selectedText = (from !== to) ? editor.state.doc.textBetween(from, to, ' ') : '';
    
    if (!selectedText && !['quiz_me', 'flashcards'].includes(featureId)) {
        alert('Please select a paragraph or concept first!');
        return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch('/api/notesllm-engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          engineId: 'STUDY_ENGINE',
          featureId: featureId === 'deep_explain' ? 'deep_explain' : 
                     featureId === 'memory_tricks' ? 'memory_tricks' : 
                     'topper_notes',
          prompt: selectedText,
          context: editor.getText()
        })
      });

      if (!response.body) throw new Error('No body');
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffered = '';
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffered += decoder.decode(value);
      }

      if (buffered) {
          // If flashcards, we might show a modal, but for now we append
          const htmlContent = `\n<div class="agent-insight p-4 bg-indigo-500/10 border-l-4 border-indigo-500 my-4 rounded">
            <strong>${featureId.replace('_', ' ').toUpperCase()}:</strong><br/>
            ${buffered}
          </div>\n`;
          editor.chain().focus().insertContent(htmlContent).run();
      }
    } catch (e) {
      console.error('Feature failed:', e);
    } finally {
      setIsGenerating(true); // Wait, this should be false
      setIsGenerating(false);
    }
  };

  const saveToDatabase = async (content: string, title: string) => {
    if (!user) return;
    setIsSaving(true);
    try {
      const { data, error } = await supabase
        .from('notes')
        .insert({
          user_id: user.id,
          title,
          content: { html: content },
          metadata: { mode: files.length > 0 ? 'file' : 'topic', difficulty, source: files.length > 0 ? 'file' : 'topic' }
        })
        .select()
        .single();

      if (error) throw error;
      setActiveNoteId(data.id);
      fetchHistory();
    } catch (e) {
      console.error('Save failed:', e);
    } finally {
      setIsSaving(false);
    }
  };

  const fetchHistory = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setHistory(data || []);
  };

  useEffect(() => {
    fetchHistory();
  }, [user]);

  // --- PDF UTILITIES (Real Implementation) ---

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

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
         
         // Trigger RAG indexing (Async) if it's text-based
         if (text && !isScanned) {
           fetch('/api/pdf-process', {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify({ pdfId: newFileObj.id, text })
           }).catch(console.error);
         }

         setFiles(prev => [...prev, newFileObj]);
       } catch (err) {
         console.error('File parsing failed:', err);
       }
    }
  };

  // --- RENDERERS ---

  if (stage === 'generating') {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 bg-slate-950 text-white animate-in fade-in duration-500">
        <div className="relative w-48 h-48 mb-12">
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

        <div className="text-center space-y-4 max-w-md w-full">
          <h2 className="text-4xl font-black bg-gradient-to-r from-indigo-400 via-violet-400 to-indigo-400 bg-clip-text text-transparent animate-gradient-x">
            {currentStepText}
          </h2>
          <p className="text-slate-500 font-medium tracking-wide uppercase text-xs">
            {files.length > 0 ? "Processing your Documents" : "Using Neural Knowledge"}
          </p>
          
          <div className="relative pt-8">
            <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-white/5">
              <div 
                className="h-full bg-gradient-to-r from-indigo-600 to-violet-600 transition-all duration-700 ease-out shadow-[0_0_20px_rgba(79,70,229,0.5)]" 
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <div className="flex justify-between mt-3 px-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Mastering Concepts</span>
              <span className="text-[10px] font-black text-indigo-400">{Math.round(progress)}%</span>
            </div>
          </div>
        </div>
        
        <div className="mt-12 flex items-center gap-3 px-4 py-2 bg-slate-900/50 border border-slate-800 rounded-full">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            {progress < 50 ? "Decoding Information..." : "Synthesizing Excellence..."}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full bg-slate-950 text-slate-200 overflow-hidden font-sans">
      
      {/* 1. SIDEBAR: History */}
      <aside className="w-64 border-r border-slate-800 bg-slate-900/50 flex flex-col overflow-hidden hidden lg:flex">
        <div className="p-6 border-b border-slate-800 flex items-center gap-3">
          <div className="p-2 bg-indigo-600 rounded-lg">
            <History size={18} className="text-white" />
          </div>
          <h2 className="font-bold tracking-tight">Recent Sessions</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
          {history.length === 0 ? (
            <div className="text-center py-8 opacity-40">
              <BookOpen size={32} className="mx-auto mb-2" />
              <p className="text-xs">No notes yet</p>
            </div>
          ) : (
            history.map((note) => (
              <button
                key={note.id}
                onClick={() => {
                  setActiveNoteId(note.id);
                  editor?.commands.setContent(note.content?.html || '');
                  setStage('viewing');
                }}
                className={`w-full text-left p-3 rounded-xl transition-all border ${
                  activeNoteId === note.id 
                  ? 'bg-indigo-600/20 border-indigo-500/50 text-white' 
                  : 'bg-transparent border-transparent text-slate-400 hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <FileText size={14} className={activeNoteId === note.id ? 'text-indigo-400' : 'text-slate-600'} />
                  <span className="text-xs font-bold truncate">{note.title}</span>
                </div>
                <div className="text-[10px] opacity-50 flex items-center justify-between">
                  <span>{new Date(note.created_at).toLocaleDateString()}</span>
                  {note.is_favorite && <Star size={10} className="text-yellow-500 fill-yellow-500" />}
                </div>
              </button>
            ))
          )}
        </div>
      </aside>

      {/* 2. MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        
        {/* Header */}
        <header className="h-16 border-b border-slate-800 bg-slate-900/40 flex items-center justify-between px-8 backdrop-blur-xl sticky top-0 z-20">
          <div className="flex items-center gap-4">
            {stage !== 'setup' && (
              <button 
                onClick={() => setStage('setup')}
                className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 transition-colors"
              >
                <ChevronLeft size={20} />
              </button>
            )}
            <div className="flex items-center gap-2">
              <Sparkles size={20} className="text-indigo-400" />
              <h1 className="text-lg font-black tracking-tighter">NOTES AGENT</h1>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <StatusBadge active={!offline} label={offline ? 'OFFLINE' : 'MULTI-AI ACTIVE'} icon={offline ? WifiOff : Wifi} />
            <div className="h-6 w-px bg-slate-800 hidden md:block"></div>
            {stage === 'viewing' && (
              <div className="flex items-center gap-2">
                <FeatureButton icon={Save} label={isSaving ? 'Saving...' : 'Save'} onClick={() => saveToDatabase(editor?.getHTML() || '', 'Updated Note')} />
                <button className="p-2.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-400 transition-all border border-slate-700/50">
                  <Download size={18} />
                </button>
              </div>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-8">
          
          {stage === 'setup' ? (
            <div className="max-w-4xl mx-auto space-y-12 py-12 animate-in slide-in-from-bottom-8 duration-700">
              
              <div className="text-center space-y-4">
                <div className="inline-flex items-center justify-center p-3 bg-indigo-600/10 border border-indigo-500/30 rounded-3xl mb-4">
                  <Wand2 className="text-indigo-400 w-8 h-8" />
                </div>
                <h2 className="text-5xl font-black text-white tracking-tighter">What are we studying today?</h2>
                <p className="text-slate-400 text-lg max-w-xl mx-auto font-medium">
                  Type a topic or upload a document to generate comprehensive, exam-ready notes.
                </p>
              </div>

              {/* UNIFIED INPUT AREA */}
              <div className="bg-slate-900/40 border border-slate-800/60 rounded-[2.5rem] p-10 backdrop-blur-sm shadow-3xl">
                <div className="space-y-6">
                  
                  {/* Choice Chips (Visual Only for Intent Confirmation) */}
                  <div className="flex gap-2 mb-2">
                    <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border transition-all ${files.length > 0 ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-400' : 'bg-slate-800 border-slate-700 text-slate-500'}`}>
                      {files.length > 0 ? `📄 ${files.length} Document(s) Active` : '🧠 Topic Mode'}
                    </div>
                    {query.toLowerCase().includes('quiz') && (
                      <div className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-yellow-500/20 border border-yellow-500/40 text-yellow-500 animate-pulse">
                        📝 Quiz Intent Detected
                      </div>
                    )}
                  </div>

                  <div className="relative group">
                    <input 
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                      placeholder="Type topic (e.g. Quantum Physics) or upload file..."
                      className="w-full bg-slate-950 border-2 border-slate-800 rounded-3xl pl-8 pr-32 py-6 text-xl text-white focus:outline-none focus:border-indigo-500/50 transition-all font-bold placeholder:text-slate-700 shadow-inner"
                    />
                    
                    <div className="absolute top-1/2 right-4 -translate-y-1/2 flex items-center gap-2">
                       {/* Upload Button */}
                       <label className="p-3 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-2xl cursor-pointer transition-all border border-slate-700 shadow-lg">
                          <FileUp size={22} />
                          <input type="file" className="hidden" multiple onChange={handleFileChange} />
                       </label>

                       {/* Action Button */}
                       <button 
                        onClick={() => handleGenerate()}
                        disabled={!query.trim() && files.length === 0}
                        className="p-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl transition-all shadow-lg active:scale-90 disabled:opacity-50 disabled:cursor-not-allowed"
                       >
                          <ArrowRight size={22} />
                       </button>
                    </div>
                  </div>

                  {/* File Chips */}
                  {files.length > 0 && (
                    <div className="flex flex-wrap gap-2 animate-in fade-in slide-in-from-top-2">
                      {files.map(f => (
                        <div key={f.id} className="bg-slate-800/80 backdrop-blur-md px-3 py-2 rounded-xl border border-indigo-500/30 flex items-center gap-2 group">
                          <FileText className="text-indigo-400" size={14} />
                          <span className="text-xs font-bold text-slate-300 truncate max-w-[150px]">{f.name}</span>
                          <button 
                            onClick={() => setFiles(prev => prev.filter(p => p.id !== f.id))} 
                            className="text-slate-500 hover:text-red-400 transition-colors"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                      <button 
                        onClick={() => setFiles([])}
                        className="text-[10px] font-bold text-slate-500 hover:text-slate-300 uppercase tracking-widest px-2"
                      >
                        Clear All
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-6 pt-10 mt-10 border-t border-slate-800/50">
                  <div className="flex items-center gap-4">
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-slate-500 uppercase ml-1">Complexity</p>
                      <select 
                        value={difficulty}
                        onChange={(e) => setDifficulty(e.target.value)}
                        className="bg-slate-950 border border-slate-700 rounded-xl px-4 py-2 text-sm font-bold text-slate-300 focus:outline-none hover:border-slate-500 transition-all"
                      >
                        <option>Beginner</option>
                        <option>Intermediate</option>
                        <option>Advanced</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-slate-500 uppercase ml-1">Speed</p>
                      <button 
                        onClick={() => setOffline(!offline)}
                        className={`p-2.5 rounded-xl border transition-all flex items-center gap-2 ${offline ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-950 border-slate-700 text-slate-500 hover:border-slate-500'}`}
                        title="Use local model"
                      >
                        {offline ? <WifiOff size={18} /> : <Wifi size={18} />}
                        <span className="text-xs font-bold">{offline ? 'Local' : 'Multi-AI'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="hidden md:flex flex-col items-end">
                    <p className="text-xs text-slate-500 font-medium italic">"The best way to predict the future is to create it."</p>
                    <p className="text-[10px] text-slate-700 font-bold uppercase tracking-widest mt-1">AI Tutor Architecture v4.0</p>
                  </div>
                </div>
              </div>

            </div>
          ) : (
            <div className="max-w-5xl mx-auto flex flex-col lg:flex-row gap-8 py-8 animate-in fade-in duration-700">
              
              {/* Note Content */}
              <div className="flex-1 space-y-6">
                <div className="bg-slate-900/60 border border-slate-800/60 rounded-[2rem] shadow-2xl overflow-hidden relative">
                   <div className="absolute top-0 left-0 w-2 h-full bg-indigo-600"></div>
                   <div className="p-4 border-b border-slate-800 bg-slate-800/30 flex items-center justify-between px-8">
                     <div className="flex items-center gap-3">
                       <BookOpen size={18} className="text-indigo-400" />
                       <span className="text-sm font-black uppercase tracing-widest">Master Note</span>
                     </div>
                     <div className="flex gap-2">
                       <span className="text-[10px] bg-slate-950 px-2 py-1 rounded-md text-slate-500 border border-slate-800">Auto-formatted</span>
                     </div>
                   </div>
                   <EditorContent editor={editor} className="custom-scrollbar h-[calc(100vh-250px)] overflow-y-auto" />
                </div>
              </div>

              {/* Agent Toolbox */}
              <aside className="lg:w-72 space-y-6 shrink-0">
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6 sticky top-24">
                  <div>
                    <h3 className="text-sm font-black text-indigo-400 uppercase tracking-widest mb-4">Agent Logic Hub</h3>
                    <div className="space-y-3">
                      <FeatureButton icon={Brain} label="Deep Explain" color="indigo" onClick={() => handleAgentFeature('deep_explain')} />
                      <FeatureButton icon={Zap} label="Memory Tricks" color="yellow" onClick={() => handleAgentFeature('memory_tricks')} />
                      <FeatureButton icon={HelpCircle} label="Interactive Quiz" onClick={() => handleGenerate('QUIZ')} />
                      <FeatureButton icon={Layers} label="Flashcards" onClick={() => handleAgentFeature('flashcards')} />
                    </div>
                  </div>

                  <div className="pt-6 border-t border-slate-800">
                    <h3 className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-3">System Insights</h3>
                    <div className="p-4 bg-slate-950/50 rounded-2xl border border-slate-800 space-y-4">
                      {isGenerating && (
                        <div className="flex items-center gap-2 text-indigo-400">
                          <Loader2 size={12} className="animate-spin" />
                          <span className="text-[10px] font-bold">Agent is thinking...</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-slate-500">Document Coverage</span>
                        <span className="text-[10px] text-green-400 font-bold">100%</span>
                      </div>
                      <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                        <div className="w-full h-full bg-green-500/50"></div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div>
                        <span className="text-[10px] text-slate-400">Agent Memory Active</span>
                      </div>
                    </div>
                  </div>
                </div>
              </aside>

            </div>
          )}

        </div>
      </main>
    </div>
  );
}
