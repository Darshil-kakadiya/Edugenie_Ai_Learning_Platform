"use client";
import React, { useState } from 'react';
import {
    Search,
    BookOpen,
    Video,
    Globe,
    Download,
    Plus,
    X,
    Loader2,
    CheckCircle,
    ExternalLink,
    FileText,
    Save
} from 'lucide-react';
import { saveAs } from 'file-saver';

interface TopicResult {
    topic: string;
    notes: string;
    website_link?: string;
    video_link?: string;
    engine?: string;
    cached?: boolean;
}

export default function FinalAiTutor() {
    const [topics, setTopics] = useState<string[]>(['']);
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState<TopicResult[]>([]);
    const [progress, setProgress] = useState<{ [key: string]: string }>({});

    const addTopic = () => setTopics([...topics, '']);
    const removeTopic = (index: number) => {
        const newTopics = [...topics];
        newTopics.splice(index, 1);
        setTopics(newTopics);
    };

    const updateTopic = (index: number, value: string) => {
        const newTopics = [...topics];
        newTopics[index] = value;
        setTopics(newTopics);
    };

    const handleGenerate = async () => {
        const validTopics = topics.filter(t => t.trim() !== '');
        if (validTopics.length === 0) return;

        setLoading(true);
        setResults([]);

        try {
            const response = await fetch('/api/ai-tutor/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ topics: validTopics }),
            });

            const data = await response.json();
            if (data.results) {
                setResults(data.results);
            }
        } catch (error) {
            console.error('Generation Error:', error);
        } finally {
            setLoading(false);
        }
    };

    const downloadAll = async (format: 'pdf' | 'txt' | 'docx') => {
        if (results.length === 0) return;

        const combinedHtml = results.map(res => `
      <div style="margin-bottom: 40px; border-bottom: 1px solid #eee; padding-bottom: 20px;">
        <h1 style="color: #4f46e5;">Topic: ${res.topic}</h1>
        ${res.notes}
        <div style="margin-top: 15px; font-size: 14px;">
          <p><strong>Website:</strong> <a href="${res.website_link}">${res.website_link}</a></p>
          <p><strong>Video:</strong> <a href="${res.video_link}">${res.video_link}</a></p>
        </div>
      </div>
    `).join('');

        if (format === 'pdf') {
            try {
                const response = await fetch('/api/generate-pdf', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ html: combinedHtml, title: 'AI Tutor - Multi-Topic Notes' }),
                });
                const blob = await response.blob();
                saveAs(blob, `AI_Tutor_Notes_${new Date().getTime()}.pdf`);
            } catch (error) {
                console.error('PDF Export Error:', error);
            }
        } else if (format === 'txt') {
            const text = results.map(res => `
TOPIC: ${res.topic}
-------------------------
${res.notes.replace(/<[^>]*>/g, '')}

SOURCES:
Website: ${res.website_link}
Video: ${res.video_link}

=========================
`).join('\n');
            const blob = new Blob([text], { type: 'text/plain' });
            saveAs(blob, `AI_Tutor_Notes.txt`);
        }
    };

    return (
        <div className="max-w-6xl mx-auto p-6 space-y-8 animate-in fade-in duration-700">
            {/* Header */}
            <div className="text-center space-y-2">
                <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600">
                    AI Tutor Premium
                </h1>
                <p className="text-slate-500 max-w-2xl mx-auto">
                    Enter multiple topics to generate comprehensive study notes, curated web resources, and video lectures instantly.
                </p>
            </div>

            {/* Input Section */}
            <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 p-8 border border-slate-100 transition-all hover:shadow-2xl">
                <div className="space-y-4">
                    <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-indigo-500" />
                        What do you want to learn today?
                    </label>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {topics.map((topic, index) => (
                            <div key={index} className="flex items-center gap-2 group">
                                <div className="relative flex-1">
                                    <input
                                        type="text"
                                        value={topic}
                                        onChange={(e) => updateTopic(index, e.target.value)}
                                        placeholder={`Topic ${index + 1} (e.g., Photosynthesis)`}
                                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border-transparent rounded-2xl focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-slate-700"
                                    />
                                    <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                </div>
                                {topics.length > 1 && (
                                    <button
                                        onClick={() => removeTopic(index)}
                                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between pt-4 gap-4">
                        <button
                            onClick={addTopic}
                            className="flex items-center gap-2 px-4 py-2 text-indigo-600 font-semibold hover:bg-indigo-50 rounded-xl transition-all"
                        >
                            <Plus className="w-5 h-5" />
                            Add Another Topic
                        </button>

                        <button
                            onClick={handleGenerate}
                            disabled={loading || topics.every(t => t.trim() === '')}
                            className="px-8 py-3 bg-indigo-600 text-white font-bold rounded-2xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2"
                        >
                            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                            Generate AI Notes
                        </button>
                    </div>
                </div>
            </div>

            {/* Results Section */}
            {results.length > 0 && (
                <div className="space-y-8 animate-in slide-in-from-bottom-5 duration-500">
                    <div className="flex items-center justify-between">
                        <h2 className="text-2xl font-bold text-slate-800">Your Learning Hub</h2>
                        <div className="flex gap-2">
                            <button
                                onClick={() => downloadAll('pdf')}
                                className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium transition-all"
                            >
                                <Download className="w-4 h-4" />
                                PDF
                            </button>
                            <button
                                onClick={() => downloadAll('txt')}
                                className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium transition-all"
                            >
                                <FileText className="w-4 h-4" />
                                Text
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-8">
                        {results.map((res, idx) => (
                            <div key={idx} className="bg-white rounded-3xl border border-slate-100 shadow-lg overflow-hidden flex flex-col md:flex-row">
                                {/* Side Info */}
                                <div className="md:w-64 bg-slate-50 p-8 space-y-6 border-r border-slate-100">
                                    <div className="space-y-1">
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-500">Topic {idx + 1}</span>
                                        <h3 className="text-xl font-bold text-slate-900 break-words">{res.topic}</h3>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                                                <Globe className="w-3 h-3" /> External Resource
                                            </p>
                                            <a
                                                href={res.website_link}
                                                target="_blank"
                                                className="block p-3 bg-white rounded-2xl border border-slate-200 text-xs font-medium text-indigo-600 hover:border-indigo-300 hover:shadow-md transition-all group overflow-hidden text-ellipsis whitespace-nowrap"
                                            >
                                                <ExternalLink className="w-3 h-3 inline mr-1 opacity-0 group-hover:opacity-100 transition-all" />
                                                View Best Website
                                            </a>
                                        </div>

                                        <div className="space-y-2">
                                            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                                                <Video className="w-3 h-3" /> Video Lecture
                                            </p>
                                            <a
                                                href={res.video_link}
                                                target="_blank"
                                                className="block p-3 bg-white rounded-2xl border border-slate-200 text-xs font-medium text-indigo-600 hover:border-indigo-300 hover:shadow-md transition-all group overflow-hidden text-ellipsis whitespace-nowrap"
                                            >
                                                <ExternalLink className="w-3 h-3 inline mr-1 opacity-0 group-hover:opacity-100 transition-all" />
                                                Watch Best Video
                                            </a>
                                        </div>
                                    </div>

                                    {res.cached && (
                                        <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-600 rounded-full w-fit">
                                            <CheckCircle className="w-3 h-3" />
                                            <span className="text-[10px] font-bold">Fast Cached</span>
                                        </div>
                                    )}
                                </div>

                                {/* Notes Content */}
                                <div className="flex-1 p-8 prose prose-slate prose-indigo max-w-none prose-h2:text-indigo-900 prose-h2:border-b prose-h2:pb-2 prose-h3:text-slate-800">
                                    <div dangerouslySetInnerHTML={{ __html: res.notes }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Empty State */}
            {!loading && results.length === 0 && (
                <div className="flex flex-col items-center justify-center py-20 text-slate-400 space-y-4">
                    <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center">
                        <BookOpen className="w-8 h-8 opacity-20" />
                    </div>
                    <p className="text-sm font-medium">Ready to start your deep learning session.</p>
                </div>
            )}
        </div>
    );
}
