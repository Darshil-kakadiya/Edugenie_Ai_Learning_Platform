"use client";
import React, { useState, useEffect } from 'react';
import {
    Code2, Play, Lightbulb, CheckCircle2, XCircle,
    Loader2, Terminal, MessageSquare, Eraser,
    ChevronRight, Brain, Sparkles, RefreshCcw,
    Layout, Sidebar as SidebarIcon, Settings, Search as SearchIcon,
    Maximize, Minimize, Plus as PlusIcon, Minus as MinusIcon,
    Trash2, AlignLeft
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.css';
import { Copy, Check } from 'lucide-react';
import Editor from '@monaco-editor/react';

interface Challenge {
    title: string;
    description: string;
    startingCode: string;
    hints: string[];
    expectedLogic: string;
}

const LANGUAGE_CONFIG: Record<string, { name: string; boilerplate: string }> = {
    javascript: {
        name: 'JavaScript',
        boilerplate: '// Write your code here...\n\nconsole.log("Hello, AI Tutor!");'
    },
    typescript: {
        name: 'TypeScript',
        boilerplate: 'let message: string = "Hello, TypeScript!";\nconsole.log(message);'
    },
    python: {
        name: 'Python',
        boilerplate: '# Write your code here...\n\nprint("Hello, AI Tutor!")'
    },
    cpp: {
        name: 'C++',
        boilerplate: '#include <iostream>\n\nint main() {\n    std::cout << "Hello, AI Tutor!" << std::endl;\n    return 0;\n}'
    },
    c: {
        name: 'C',
        boilerplate: '#include <stdio.h>\n\nint main() {\n    printf("Hello, AI Tutor!\\n");\n    return 0;\n}'
    },
    csharp: {
        name: 'C#',
        boilerplate: 'using System;\n\nclass Program {\n    static void Main() {\n        Console.WriteLine("Hello, AI Tutor!");\n    }\n}'
    },
    java: {
        name: 'Java',
        boilerplate: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, AI Tutor!");\n    }\n}'
    },
    ruby: {
        name: 'Ruby',
        boilerplate: 'puts "Hello, AI Tutor!"'
    },
    php: {
        name: 'PHP',
        boilerplate: '<?php\necho "Hello, AI Tutor!";\n?>'
    },
    rust: {
        name: 'Rust',
        boilerplate: 'fn main() {\n    println!("Hello, AI Tutor!");\n}'
    },
    go: {
        name: 'Go',
        boilerplate: 'package main\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Hello, AI Tutor!")\n}'
    },
    sql: {
        name: 'SQL',
        boilerplate: 'SELECT "Hello, AI Tutor!" AS greeting;'
    },
    assembly: {
        name: 'Assembly (x86)',
        boilerplate: 'section .data\n    msg db "Hello, AI Tutor!", 0xa\n\nsection .text\n    global _start\n\n_start:\n    mov eax, 4\n    mov ebx, 1\n    mov ecx, msg\n    mov edx, 18\n    int 0x80\n\n    mov eax, 1\n    int 0x80'
    }
};

export default function CodeAssistantContent() {
    const [mode, setMode] = useState<'assistant' | 'quiz'>('assistant');
    const [code, setCode] = useState(LANGUAGE_CONFIG.javascript.boilerplate);
    const [language, setLanguage] = useState('javascript');
    const [output, setOutput] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [challenge, setChallenge] = useState<Challenge | null>(null);
    const [hintsUsed, setHintsUsed] = useState(0);
    const [showHint, setShowHint] = useState(false);
    
    // UI & Zoom State
    const [zoomLevel, setZoomLevel] = useState(1);
    const [editorFontSize, setEditorFontSize] = useState(13);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [activeTab, setActiveTab] = useState<'chat' | 'files' | 'search'>('chat');

    const handleLanguageChange = (newLang: string) => {
        setLanguage(newLang);
        // Only reset code in assistant mode if it's either empty or just the old boilerplate
        if (mode === 'assistant') {
            const currentBoilerplate = LANGUAGE_CONFIG[language]?.boilerplate;
            if (!code.trim() || code === currentBoilerplate) {
                setCode(LANGUAGE_CONFIG[newLang].boilerplate);
            }
        }
    };

    // Assistance State
    const [assistantMessage, setAssistantMessage] = useState('');
    const [chatHistory, setChatHistory] = useState<{ role: string, content: string }[]>([]);

    const handleSendMessage = async (customMessage?: string) => {
        const messageToSend = customMessage || assistantMessage;
        if (!messageToSend.trim()) return;

        setLoading(true);
        const newUserMessage = { role: 'user', content: messageToSend };
        setChatHistory(prev => [...prev, newUserMessage]);
        setAssistantMessage('');

        try {
            const res = await fetch('/api/code-assistant', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'chat',
                    topic: messageToSend,
                    code,
                    language,
                    history: chatHistory,
                    challenge: mode === 'quiz' ? challenge : null
                })
            });

            if (!res.ok) {
                const errorData = await res.json().catch(() => ({ error: 'Unknown server error' }));
                const errorMessage = errorData.details 
                    ? `${errorData.error}: ${errorData.details}` 
                    : (errorData.error || `Server returned ${res.status}`);
                throw new Error(errorMessage);
            }

            const data = await res.json();

            if (data.content) {
                setChatHistory(prev => [...prev, { role: 'assistant', content: data.content }]);
            }
        } catch (error: any) {
            console.error('Chat failed:', error);
            setChatHistory(prev => [...prev, { 
                role: 'assistant', 
                content: `I'm sorry, I encountered an error: ${error.message}. Please try again.` 
            }]);
        } finally {
            setLoading(false);
        }
    };

    const startQuiz = async (topic = "Basic JavaScript") => {
        setLoading(true);
        setMode('quiz');
        try {
            const res = await fetch('/api/code-assistant', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'generate_challenge', topic, language })
            });

            if (!res.ok) {
                const errorData = await res.json().catch(() => ({ error: 'Failed to generate challenge' }));
                throw new Error(errorData.error || `Server error: ${res.status}`);
            }

            const data = await res.json();
            setChallenge(data);
            setCode(data.startingCode || '');
            setHintsUsed(0);
            setShowHint(false);
            setOutput(null);
        } catch (error) {
            console.error('Quiz initialization failed:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleRunCode = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/code-assistant', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'validate_code',
                    code,
                    language,
                    challenge: mode === 'quiz' ? challenge : { description: "General coding assistance" }
                })
            });

            if (!res.ok) {
                const errorData = await res.json().catch(() => ({ error: 'Code validation failed' }));
                throw new Error(errorData.error || `Server error: ${res.status}`);
            }

            const data = await res.json();
            setOutput(data);
        } catch (error) {
            console.error('Code validation failed:', error);
        } finally {
            setLoading(false);
        }
    };

    const useHint = () => {
        if (challenge && challenge.hints && hintsUsed < challenge.hints.length) {
            setHintsUsed(prev => prev + 1);
            setShowHint(true);
        }
    };

    const clearChat = () => {
        setChatHistory([]);
    };

    const formatCode = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/code-assistant', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'chat',
                    topic: "Please format my code perfectly. Ensure consistent indentation and spacing. Return ONLY the formatted code block.",
                    code,
                    language
                })
            });
            const data = await res.json();
            if (data.content) {
                // Extract code from markdown block if present
                const codeMatch = data.content.match(/```[\s\S]*?\n([\s\S]*?)```/);
                if (codeMatch && codeMatch[1]) {
                    setCode(codeMatch[1].trim());
                } else if (data.content.trim()) {
                    setCode(data.content.trim());
                }
            }
        } catch (error) {
            console.error('Formatting failed:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleZoomIn = () => setZoomLevel(prev => Math.min(prev + 0.1, 1.5));
    const handleZoomOut = () => setZoomLevel(prev => Math.max(prev - 0.1, 0.7));
    const handleResetZoom = () => {
        setZoomLevel(1);
        setEditorFontSize(13);
    };

    const handleEditorZoomIn = () => setEditorFontSize(prev => Math.min(prev + 2, 30));
    const handleEditorZoomOut = () => setEditorFontSize(prev => Math.max(prev - 2, 8));

    return (
        <div 
            className="flex flex-col h-screen bg-[#0d1117] text-[#c9d1d9] overflow-hidden select-none font-sans"
            style={{ fontSize: `${zoomLevel * 100}%` }}
        >
            {/* VS Code styled Header / Title Bar */}
            <div className="flex items-center justify-between h-9 px-3 bg-[#161b22] border-b border-[#30363d] shrink-0">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Code2 className="w-4 h-4 text-blue-400" />
                        <span className="text-[11px] font-semibold text-slate-400">AI Tutor - {LANGUAGE_CONFIG[language]?.name}</span>
                    </div>
                    {/* Tabs Placeholder */}
                    <div className="flex h-full">
                        <div className="flex items-center gap-2 px-3 bg-[#0d1117] border-t-2 border-orange-500 h-full text-[11px] text-white">
                            <span>{LANGUAGE_CONFIG[language]?.name} Assistant</span>
                            <XCircle className="w-3 h-3 text-slate-500" />
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <div className="flex bg-[#0d1117] p-0.5 rounded border border-[#30363d]">
                        <button
                            onClick={() => setMode('assistant')}
                            className={`px-3 py-1 rounded text-[10px] font-bold transition-all ${mode === 'assistant' ? 'bg-[#21262d] text-white' : 'text-slate-500 hover:text-white'}`}
                        >
                            Assistant
                        </button>
                        <button
                            onClick={() => mode !== 'quiz' && startQuiz()}
                            className={`px-3 py-1 rounded text-[10px] font-bold transition-all ${mode === 'quiz' ? 'bg-[#21262d] text-white' : 'text-slate-500 hover:text-white'}`}
                        >
                            Challenge
                        </button>
                    </div>
                </div>
            </div>

            <div className="flex-1 flex overflow-hidden">
                {/* Activity Bar (VS Code style) */}
                <div className="w-12 bg-[#0d1117] border-r border-[#30363d] flex flex-col items-center py-4 gap-6 shrink-0">
                    <button 
                        onClick={() => { setIsSidebarOpen(true); setActiveTab('chat'); }}
                        className={`p-2 transition-colors ${activeTab === 'chat' && isSidebarOpen ? 'text-white border-l-2 border-white' : 'text-slate-500 hover:text-white'}`}
                    >
                        <MessageSquare className="w-6 h-6" />
                    </button>
                    <button 
                        onClick={() => { setIsSidebarOpen(true); setActiveTab('files'); }}
                        className={`p-2 transition-colors ${activeTab === 'files' && isSidebarOpen ? 'text-white border-l-2 border-white' : 'text-slate-500 hover:text-white'}`}
                    >
                        <Layout className="w-6 h-6" />
                    </button>
                    <button 
                        onClick={() => { setIsSidebarOpen(true); setActiveTab('search'); }}
                        className={`p-2 transition-colors ${activeTab === 'search' && isSidebarOpen ? 'text-white border-l-2 border-white' : 'text-slate-500 hover:text-white'}`}
                    >
                        <SearchIcon className="w-6 h-6" />
                    </button>
                    <div className="mt-auto flex flex-col gap-6 mb-4 text-slate-500">
                        <button onClick={handleResetZoom} className="hover:text-white"><Settings className="w-6 h-6" /></button>
                    </div>
                </div>

                {/* Sidebar (Chat / Info) */}
                <div className={`flex flex-col bg-[#161b22] border-r border-[#30363d] transition-all duration-200 overflow-hidden ${isSidebarOpen ? 'w-80 lg:w-96' : 'w-0'}`}>
                    <div className="flex items-center justify-between px-4 py-3 bg-[#0d1117]/50 border-b border-[#30363d] shrink-0">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            {activeTab === 'chat' ? (mode === 'quiz' ? 'Current Challenge' : 'AI Assistant') : activeTab.toUpperCase()}
                        </span>
                        <div className="flex items-center gap-2">
                             {activeTab === 'chat' && (
                                <button onClick={clearChat} title="Clear Chat" className="p-1.5 hover:bg-[#30363d] rounded transition-colors">
                                    <Trash2 className="w-3 h-3 text-slate-500" />
                                </button>
                             )}
                            <button onClick={() => setIsSidebarOpen(false)} className="p-1 hover:bg-[#30363d] rounded transition-colors">
                                <XCircle className="w-4 h-4 text-slate-500" />
                            </button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-hidden flex flex-col">
                        {mode === 'quiz' && challenge ? (
                            <div className="flex-1 flex flex-col overflow-hidden p-6 animate-in fade-in slide-in-from-left-4">
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2">
                                        <Brain className="w-4 h-4 text-indigo-400" />
                                        <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Mission Parameters</span>
                                    </div>
                                    <h3 className="text-xl font-bold text-white leading-tight uppercase tracking-tight">{challenge.title}</h3>
                                    <p className="text-xs text-slate-400 font-medium leading-relaxed bg-[#0d1117] p-4 rounded-xl border border-[#30363d]">
                                        {challenge.description}
                                    </p>

                                    <div className="pt-4 flex items-center justify-between border-t border-[#30363d]">
                                        <div className="flex gap-1.5">
                                            {challenge.hints?.map((_, i) => (
                                                <div key={i} className={`w-6 h-1 rounded-full transition-colors ${i < hintsUsed ? 'bg-yellow-500' : 'bg-[#30363d]'}`} />
                                            ))}
                                        </div>
                                        <button
                                            onClick={useHint}
                                            disabled={hintsUsed >= (challenge.hints?.length || 0)}
                                            className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-yellow-500 hover:text-yellow-400 disabled:text-slate-700 transition-colors"
                                        >
                                            <Lightbulb className="w-3 h-3" />
                                            Get Intel ({challenge.hints?.length ? challenge.hints.length - hintsUsed : 0})
                                        </button>
                                    </div>

                                    {showHint && hintsUsed > 0 && (
                                        <div className="p-4 bg-yellow-500/5 border border-yellow-500/20 rounded-xl animate-in zoom-in-95">
                                            <p className="text-xs text-yellow-200/80 italic leading-relaxed">
                                                "{challenge.hints[hintsUsed - 1]}"
                                            </p>
                                        </div>
                                    )}
                                </div>

                                <div className="mt-auto">
                                    <button
                                        onClick={() => startQuiz()}
                                        className="w-full py-4 bg-[#21262d] hover:bg-[#30363d] rounded-xl text-[10px] font-black uppercase tracking-widest text-white transition-all border border-[#30363d] flex items-center justify-center gap-2"
                                    >
                                        <RefreshCcw className="w-3 h-3" />
                                        Request New Tactical Mission
                                    </button>
                                </div>
                            </div>
                        ) : activeTab === 'chat' ? (
                            <div className="flex-1 flex flex-col overflow-hidden">
                                {/* Chat Area */}
                                <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
                                    {chatHistory.length === 0 ? (
                                        <div className="h-full flex flex-col items-center justify-center text-center opacity-30 px-6">
                                            <Sparkles className="w-12 h-12 mb-4 text-blue-500" />
                                            <p className="text-[10px] font-bold uppercase tracking-[0.2em]">Ready to assist, Commander.</p>
                                            <p className="text-[9px] mt-2">Ask about architecture, security, or bug fixes.</p>
                                        </div>
                                    ) : (
                                        chatHistory.map((msg, i) => (
                                            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                                <div className={`max-w-[90%] p-3 rounded-xl text-xs font-medium leading-relaxed prose prose-invert prose-p:my-0 prose-pre:my-2 prose-pre:bg-[#0d1117] prose-pre:border prose-pre:border-[#30363d] prose-code:text-blue-300 ${msg.role === 'user'
                                                    ? 'bg-[#238636] text-white shadow-lg'
                                                    : 'bg-[#21262d] text-[#c9d1d9] border border-[#30363d]'
                                                    }`}>
                                                    <ReactMarkdown
                                                        remarkPlugins={[remarkGfm]}
                                                        rehypePlugins={[rehypeHighlight]}
                                                        components={{
                                                            code({ node, inline, className, children, ...props }: any) {
                                                                const match = /language-(\w+)/.exec(className || '');
                                                                const lang = match ? match[1] : '';

                                                                if (!inline && match) {
                                                                    return (
                                                                        <div className="my-3 rounded-lg overflow-hidden border border-[#30363d] bg-[#0d1117] shadow-2xl">
                                                                            <div className="flex items-center justify-between px-3 py-1.5 bg-[#161b22] border-b border-[#30363d]">
                                                                                <div className="flex items-center gap-1.5">
                                                                                    <div className="flex gap-1.5">
                                                                                        <div className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]" />
                                                                                        <div className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]" />
                                                                                        <div className="w-2.5 h-2.5 rounded-full bg-[#27c93f]" />
                                                                                    </div>
                                                                                    <span className="ml-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">{lang}</span>
                                                                                </div>
                                                                            </div>
                                                                            <div className="p-4 overflow-x-auto custom-scrollbar text-[12px] leading-relaxed font-mono">
                                                                                <code className={className} {...props}>
                                                                                    {children}
                                                                                </code>
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                }
                                                                return <code className="bg-[#161b22] px-1.5 py-0.5 rounded text-blue-300 font-mono text-[11px]" {...props}>{children}</code>;
                                                            }
                                                        }}
                                                    >
                                                        {msg.content}
                                                    </ReactMarkdown>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                    {loading && (
                                        <div className="flex justify-start">
                                            <div className="bg-[#21262d] p-3 rounded-xl border border-[#30363d]">
                                                <div className="flex gap-1">
                                                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                                                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                                                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" />
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Context Actions */}
                                <div className="p-4 bg-[#0d1117]/30 border-t border-[#30363d] grid grid-cols-2 gap-2">
                                    {[
                                        { label: 'Explain', icon: Lightbulb, color: 'text-yellow-500', prompt: 'Break down this code with professional analysis.' },
                                        { label: 'Optimize', icon: Sparkles, color: 'text-blue-400', prompt: 'Analyze and optimize this code for speed and memory usage.' },
                                        { label: 'Security', icon: CheckCircle2, color: 'text-green-500', prompt: 'Perform an elite security audit on this code.' },
                                        { label: 'Refactor', icon: RefreshCcw, color: 'text-indigo-500', prompt: 'Refactor this code using modern industry standards.' }
                                    ].map((action, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => handleSendMessage(action.prompt)}
                                            className="py-1.5 px-2 bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] rounded text-[9px] font-bold uppercase text-slate-400 transition-all flex items-center gap-2 group"
                                        >
                                            <action.icon className={`w-2.5 h-2.5 ${action.color} group-hover:scale-110 transition-transform`} />
                                            {action.label}
                                        </button>
                                    ))}
                                </div>

                                {/* Input */}
                                <div className="p-4 bg-[#0d1117] border-t border-[#30363d]">
                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={assistantMessage}
                                            onChange={(e) => setAssistantMessage(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                            placeholder="Ask a tactical question..."
                                            className="w-full bg-[#161b22] border border-[#30363d] rounded px-3 py-2.5 pr-10 text-xs text-white placeholder:text-slate-600 outline-none focus:border-blue-500 transition-colors"
                                        />
                                        <button
                                            onClick={() => handleSendMessage()}
                                            disabled={loading || !assistantMessage.trim()}
                                            className="absolute right-1 bottom-1 p-1.5 bg-blue-600 hover:bg-blue-500 rounded text-white disabled:bg-slate-800 disabled:text-slate-600 shadow-lg active:scale-95 transition-all"
                                        >
                                            <ChevronRight className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 p-8 text-center bg-[#0d1117]/10">
                                <Layout className="w-8 h-8 mb-4 opacity-20" />
                                <p className="text-[10px] font-bold uppercase tracking-wider">{activeTab} View Placeholder</p>
                                <p className="text-[9px] mt-2">This feature is coming in a future update to mirror the full VS Code ecosystem.</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 flex flex-col overflow-hidden bg-[#0d1117]">
                    {/* Secondary Toolbar */}
                    <div className="flex items-center justify-between px-4 py-1.5 bg-[#161b22] border-b border-[#30363d] shrink-0">
                        <div className="flex items-center gap-4">
                            <select
                                value={language}
                                onChange={(e) => handleLanguageChange(e.target.value)}
                                className="bg-transparent text-[11px] font-semibold text-slate-400 outline-none hover:text-white transition-colors cursor-pointer"
                            >
                                {Object.entries(LANGUAGE_CONFIG).map(([id, cfg]) => (
                                    <option key={id} value={id} className="bg-[#161b22] text-white underline-none">{cfg.name}</option>
                                ))}
                            </select>

                            <div className="h-4 w-px bg-[#30363d]" />

                            <div className="flex items-center gap-1">
                                <button onClick={formatCode} title="Format Code" className="p-1.5 hover:bg-[#30363d] rounded text-slate-400 hover:text-blue-400 transition-colors">
                                    <AlignLeft className="w-3.5 h-3.5" />
                                </button>
                                <button onClick={() => setCode('')} title="Clear Editor" className="p-1.5 hover:bg-[#30363d] rounded text-slate-400 hover:text-rose-400 transition-colors">
                                    <Eraser className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                             <div className="flex items-center gap-1 bg-[#0d1117] rounded p-0.5 border border-[#30363d] mr-2">
                                <button onClick={handleEditorZoomOut} className="p-1 hover:text-white transition-colors"><MinusIcon className="w-3 h-3" /></button>
                                <span className="text-[9px] font-bold w-6 text-center text-slate-500">{editorFontSize}</span>
                                <button onClick={handleEditorZoomIn} className="p-1 hover:text-white transition-colors"><PlusIcon className="w-3 h-3" /></button>
                            </div>

                            <button
                                onClick={handleRunCode}
                                disabled={loading}
                                className="flex items-center gap-2 px-3 py-1 bg-[#238636] hover:bg-[#2ea043] disabled:bg-[#21262d] rounded text-[10px] font-bold text-white transition-all shadow-md active:scale-95"
                            >
                                {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3 fill-current" />}
                                RUN
                            </button>
                        </div>
                    </div>

                    {/* Editor Container */}
                    <div className="flex-1 relative group overflow-hidden">
                        <Editor
                            height="100%"
                            language={language}
                            theme="vs-dark"
                            value={code}
                            onChange={(value) => setCode(value || '')}
                            options={{
                                fontSize: editorFontSize,
                                fontFamily: 'JetBrains Mono, Menlo, Monaco, "Courier New", monospace',
                                fontWeight: '500',
                                minimap: { enabled: true, scale: 0.75, side: 'right' },
                                scrollbar: {
                                    vertical: 'auto',
                                    horizontal: 'auto',
                                    useShadows: false,
                                    verticalScrollbarSize: 10,
                                    horizontalScrollbarSize: 10
                                },
                                lineNumbers: 'on',
                                roundedSelection: true,
                                scrollBeyondLastLine: false,
                                readOnly: false,
                                automaticLayout: true,
                                padding: { top: 12 },
                                cursorStyle: 'line',
                                cursorBlinking: 'smooth',
                                smoothScrolling: true,
                                wordWrap: 'on',
                                contextmenu: true,
                                renderLineHighlight: 'all',
                                lineDecorationsWidth: 5,
                                fixedOverflowWidgets: true
                            }}
                            className="monaco-editor-wrapper"
                        />
                    </div>

                    {/* Integrated Bottom Panel (Terminal) */}
                    <div className={`transition-all duration-300 ${output ? 'h-72' : 'h-10'} border-t border-[#30363d] bg-[#0d1117] flex flex-col z-20`}>
                        <div className="flex items-center justify-between px-4 h-8 bg-[#161b22] shrink-0 border-b border-[#30363d]">
                            <div className="flex gap-4 h-full">
                                <button className="border-b-2 border-orange-500 text-[11px] text-white px-2 h-full font-medium">TERMINAL</button>
                                <button className="text-[11px] text-slate-500 px-2 h-full font-medium hover:text-slate-300">OUTPUT</button>
                                <button className="text-[11px] text-slate-500 px-2 h-full font-medium hover:text-slate-300">DEBUG CONSOLE</button>
                            </div>
                            <div className="flex items-center gap-2">
                                <button onClick={() => output && setOutput(null)} className="p-1 hover:bg-[#30363d] rounded text-slate-500 transition-colors">
                                    <XCircle className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 p-6 overflow-y-auto custom-scrollbar font-mono">
                            {output ? (
                                <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    {output.isCorrect ? (
                                        <>
                                            <div className="flex items-center gap-2 text-[10px] font-bold text-green-400 mb-3 uppercase tracking-widest">
                                                <CheckCircle2 className="w-3 h-3" /> Execution Payload Success
                                            </div>
                                            <pre className="text-sm text-[#e6edf3] bg-[#161b22] p-4 rounded-lg border border-[#30363d] whitespace-pre-wrap leading-relaxed">
                                                {output.output || "> System idle. No buffer output."}
                                            </pre>
                                            
                                            {output.classification && (
                                                <div className="flex gap-4 mt-4 text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                                                    <span>Type: <span className="text-white">{output.classification.type}</span></span>
                                                    <span>Confidence: <span className="text-white">{output.classification.confidence}%</span></span>
                                                    <span>Engine: <span className="text-white">v3.3-Core</span></span>
                                                </div>
                                            )}

                                            {output.suggestions?.length > 0 && (
                                                <div className="mt-6 pt-6 border-t border-[#30363d]">
                                                    <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-3">Expert Refactoring Tips</p>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                        {output.suggestions.map((s: string, i: number) => (
                                                            <div key={i} className="flex gap-3 items-start p-3 bg-[#161b22] border border-[#30363d] rounded-lg hover:border-blue-500/50 transition-colors">
                                                                <Sparkles className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                                                                <p className="text-xs text-slate-300 font-medium leading-relaxed">{s}</p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-2 text-[11px] font-bold text-rose-500 uppercase tracking-widest">
                                                <XCircle className="w-4 h-4" /> Runtime Exception Encountered
                                            </div>
                                            <div className="p-4 bg-rose-500/5 border border-rose-500/20 rounded-lg">
                                                <p className="text-xs font-bold text-rose-200 leading-snug font-mono">
                                                    {output.error}
                                                </p>
                                            </div>
                                            <p className="text-[10px] text-slate-500 italic">"Re-evaluate the logic tree and ensure all dependencies are resolved."</p>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center text-slate-600 space-y-2 opacity-50">
                                    <Terminal className="w-8 h-8" />
                                    <p className="text-[10px] font-bold uppercase tracking-widest">Terminal ready</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Status Bar (VS Code styled) */}
            <div className="h-6 bg-[#0969da] text-white flex items-center justify-between px-3 text-[11px] font-medium shrink-0">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5 hover:bg-white/10 px-2 h-full cursor-pointer transition-colors">
                        <Maximize className="w-3 h-3" />
                        <span>Ready</span>
                    </div>
                    <div className="flex items-center gap-1.5 hover:bg-white/10 px-2 h-full cursor-pointer transition-colors">
                        <Sparkles className="w-3 h-3" />
                        <span>AI Active</span>
                    </div>
                </div>

                <div className="flex items-center gap-4 h-full">
                    <div className="flex items-center gap-3">
                         <div className="flex items-center gap-1 bg-black/20 rounded px-1.5 py-0.5">
                            <button onClick={handleZoomOut} className="hover:text-blue-200 transition-colors"><MinusIcon className="w-3 h-3" /></button>
                            <span className="text-[10px] font-bold w-12 text-center">UI: {Math.round(zoomLevel * 100)}%</span>
                            <button onClick={handleZoomIn} className="hover:text-blue-200 transition-colors"><PlusIcon className="w-3 h-3" /></button>
                         </div>
                    </div>
                    <div className="hover:bg-white/10 px-2 h-full flex items-center cursor-pointer transition-colors">
                        <span>Ln 1, Col 1</span>
                    </div>
                    <div className="hover:bg-white/10 px-2 h-full flex items-center cursor-pointer transition-colors">
                        <span>UTF-8</span>
                    </div>
                    <div className="hover:bg-white/10 px-2 h-full flex items-center cursor-pointer transition-colors font-bold">
                        {LANGUAGE_CONFIG[language]?.name}
                    </div>
                </div>
            </div>
            
            <style jsx global>{`
                .monaco-editor-wrapper .monaco-editor {
                    padding-top: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar {
                    width: 8px;
                    height: 8px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #30363d;
                    border-radius: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #484f58;
                }
                .prose pre {
                    background-color: #0d1117 !important;
                    border: 1px solid #30363d !important;
                    margin-top: 0.5rem !important;
                    margin-bottom: 0.5rem !important;
                }
            `}</style>
        </div >
    );
}
