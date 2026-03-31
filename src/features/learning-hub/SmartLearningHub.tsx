"use client";
import React, { useState, useEffect } from 'react';
import {
  Brain, TrendingUp, Clock, Zap, AlertCircle, CheckCircle2,
  Lightbulb, Gauge, Heart, BookOpen, Award, Calendar,
  BarChart3, Loader2, Copy, MessageSquare, Scroll, Flame, Mic,
  Phone, Pause, Play as PlayIcon, Volume2, X, ChevronRight, Code2, Sparkles, Settings, Sliders
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import CodeAssistantContent from '../code-engine/CodeAssistantContent';

interface MoodDetection {
  mood: string;
  moodScore: number;
  indicators: string[];
  recommendedStyle: string;
  aiAnalysis?: string;
  recoveryHack?: string;
}

interface LearningStyle {
  primaryStyle: string;
  secondaryStyle: string;
  styleScores: Record<string, number>;
  teachingRecommendations: string[];
  masteryHack?: string;
}

// Speech Recognition Type Definition
interface Window {
  SpeechRecognition: any;
  webkitSpeechRecognition: any;
}

interface SpeechRecognitionEvent {
  results: {
    [key: number]: {
      [key: number]: {
        transcript: string;
      };
    };
  };
}

export default function SmartLearningHub() {
  const [user, setUser] = useState<any>(null);
  const [activeView, setActiveView] = useState<'dashboard' | 'mood' | 'explain' | 'mistakes' | 'voice' | 'reallife' | 'crash' | 'style' | 'analytics' | 'code-assistant'>('dashboard');

  // Smart Learning Data
  const [mood, setMood] = useState<MoodDetection | null>(null);
  const [learningStyle, setLearningStyle] = useState<LearningStyle | null>(null);
  const [crashlessonTopic, setCrashlessonTopic] = useState('');
  const [crashLesson, setCrashLesson] = useState<any>(null);
  const [studentExplanation, setStudentExplanation] = useState('');
  const [explanationFeedback, setExplanationFeedback] = useState<any>(null);
  const [realLifeMap, setRealLifeMap] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [voiceScript, setVoiceScript] = useState<any>(null);
  const [voiceTopic, setVoiceTopic] = useState('');
  const [mistakes, setMistakes] = useState<any[]>([]); // State for user mistakes
  const [explainTopic, setExplainTopic] = useState('Photosynthesis');
  const [mistakeAnalysis, setMistakeAnalysis] = useState<any>(null); // State for AI analysis
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [activeSegmentIndex, setActiveSegmentIndex] = useState<number>(-1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceChatHistory, setVoiceChatHistory] = useState<{ role: string, content: string }[]>([]);
  const [isVoiceChatActive, setIsVoiceChatActive] = useState(false);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>('');
  const [voiceRate, setVoiceRate] = useState(0.95);
  const [voicePitch, setVoicePitch] = useState(1.02);
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);
  const [isTranscriptOpen, setIsTranscriptOpen] = useState(false);
  const [isWaitingForInteraction, setIsWaitingForInteraction] = useState(false);

  // Interactive Mood Check-in State
  const [checkInStep, setCheckInStep] = useState<number>(0); // 0 = idle, 1, 2, 3 = steps
  const [checkInData, setCheckInData] = useState<any>({ focus: '', difficulty: '', motivation: '' });

  // UI State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const speechRef = React.useRef<SpeechSynthesisUtterance | null>(null);
  const voicesLoadedRef = React.useRef(false);
  const isLoadingRef = React.useRef(false);
  const abortControllerRef = React.useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const getNewAbortSignal = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();
    return abortControllerRef.current.signal;
  };

  useEffect(() => { isLoadingRef.current = loading; }, [loading]);
  const [conceptInput, setConceptInput] = useState(''); // New state for Mapper input


  useEffect(() => {
    const init = async () => {
      const { data } = await supabase.auth.getUser();
      if (data?.user) {
        setUser(data.user);
        loadAnalytics(data.user.id);
      }
    };
    init();

    // Initialize voices
    const loadVoices = () => {
      const vs = window.speechSynthesis.getVoices();
      if (vs.length > 0) {
        setVoices(vs);
        voicesLoadedRef.current = true;
      }
    };

    window.speechSynthesis.onvoiceschanged = loadVoices;
    loadVoices();

    return () => {
      window.speechSynthesis.cancel();
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const getBestVoice = (vs: SpeechSynthesisVoice[]) => {
    if (selectedVoiceName) {
      const userVoice = vs.find(v => v.name === selectedVoiceName);
      if (userVoice) return userVoice;
    }
    const priority = [
      "Google UK English Female",
      "Google US English",
      "Natural",
      "Microsoft Aria",
      "Microsoft Libby",
      "Microsoft Guy",
      "premium",
      "en-GB",
      "en-US"
    ];
    for (const namePart of priority) {
      const found = vs.find(v => v.name.includes(namePart) || v.lang.includes(namePart));
      if (found) return found;
    }
    return vs.find(v => v.lang.startsWith('en')) || vs[0];
  };

  const loadAnalytics = async (userId: string) => {
    try {
      const signal = getNewAbortSignal();
      const res = await fetch('/api/smart-learning-analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({ action: 'concept_heatmap', userId })
      });
      const data = await res.json();
      setAnalytics(data);
    } catch (e: any) {
      if (e.name === 'AbortError' || e.message?.includes('aborted')) return;
      console.error("Analytics load failed:", e);
    }
  };

  // ===== MOOD DETECTION =====
  const detectMood = async () => {
    setLoading(true);
    try {
      // Step 1: Fetch latest behavioral telemetry from Supabase
      const { data: latestResult } = await supabase
        .from('quiz_results')
        .select('behaviorMetrics, topic, created_at')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      const metrics = latestResult?.behaviorMetrics || {
        trend: 'stable',
        mistakeCount: 0,
        rapidWrongAnswers: false,
        sessionDuration: 0
      };

      const signal = getNewAbortSignal();
      const res = await fetch('/api/smart-learning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'detect_mood',
          userResponses: `Latest activity: ${latestResult?.topic || 'No recent activity'}`,
          pastPerformance: metrics
        })
      });
      const data = await res.json();
      setMood(data);
      if (data.mood) detectLearningStyle(data.mood);
    } catch (e: any) {
      if (e.name === 'AbortError' || e.message?.includes('aborted')) return;
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  const determineMoodFromCheckIn = async (data: any) => {
    setLoading(true);
    try {
      // Map check-in responses to a prompt for the AI to finalize
      const checkInSummary = `
        Student reported:
        - Focus level: ${data.focus}
        - Difficulty perceived: ${data.difficulty}
        - Motivation level: ${data.motivation}
      `;

      const signal = getNewAbortSignal();
      const res = await fetch('/api/smart-learning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'detect_mood',
          userResponses: checkInSummary,
          pastPerformance: { manualCheckIn: true }
        })
      });
      const moodResult = await res.json();
      setMood(moodResult);
      if (moodResult.mood) detectLearningStyle(moodResult.mood);
      setCheckInStep(0); // Reset after completion
    } catch (e: any) {
      if (e.name === 'AbortError') return;
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const checkInQuestions = [
    {
      id: 'focus',
      title: 'How focused are you right now?',
      options: [
        { label: 'Deep Flow', value: 'High', icon: '🔥' },
        { label: 'Steady', value: 'Medium', icon: '⚖️' },
        { label: 'Easily Distracted', value: 'Low', icon: '🦋' }
      ]
    },
    {
      id: 'difficulty',
      title: 'How is the current material?',
      options: [
        { label: 'Too Easy', value: 'Low', icon: '👶' },
        { label: 'Just Right', value: 'Medium', icon: '🎯' },
        { label: 'Brutally Hard', value: 'High', icon: '🧗' }
      ]
    },
    {
      id: 'motivation',
      title: 'Energy level?',
      options: [
        { label: 'Hyped', value: 'High', icon: '⚡' },
        { label: 'Okay', value: 'Medium', icon: '👌' },
        { label: 'Drained', value: 'Low', icon: '🪫' }
      ]
    }
  ];

  // ===== CRASH LESSON =====
  const generateCrashLesson = async () => {
    if (!crashlessonTopic.trim()) {
      setError('Please enter a topic');
      return;
    }
    setLoading(true);
    const signal = getNewAbortSignal();
    try {
      const res = await fetch('/api/smart-learning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'crash_lesson',
          topic: crashlessonTopic
        })
      });
      const data = await res.json();
      setCrashLesson(data);
    } catch (e: any) {
      if (e.name === 'AbortError') return;
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // ===== LEARNING STYLE DETECTION =====
  const detectLearningStyle = async (forcedMood?: string) => {
    setLoading(true);
    const signal = getNewAbortSignal();
    try {
      const activeMood = forcedMood || mood?.mood;
      const res = await fetch('/api/smart-learning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'detect_learning_style',
          mood: activeMood,
          userResponses: [
            { prefersDiagrams: true, prefersReading: false, learnsByDoing: true },
            { questionsAsked: 5, likeExamples: true }
          ]
        })
      });
      const data = await res.json();
      setLearningStyle(data);
    } catch (e: any) {
      if (e.name === 'AbortError') return;
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // ===== EXPLAIN-IT-BACK =====
  const gradeExplanation = async () => {
    if (!studentExplanation.trim()) {
      setError('Please explain the topic');
      return;
    }
    setLoading(true);
    const signal = getNewAbortSignal();
    try {
      const res = await fetch('/api/smart-learning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'grade_explanation',
          topic: explainTopic,
          studentExplanation,
          correctConcepts: [] // The API will now infer concepts from the topic if empty, or we can add dynamic ones
        })
      });
      const data = await res.json();
      setExplanationFeedback(data);
    } catch (e: any) {
      if (e.name === 'AbortError') return;
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // ===== MISTAKE MEMORY =====
  const loadMistakes = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // Fetch quiz history to dynamically generate mistake memory
      const { data, error } = await supabase
        .from('quiz_results')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data && data.length > 0) {
        const aggregatedMistakes: Record<string, any> = {};

        data.forEach(quiz => {
          const { quiz_data, user_answers, topic } = quiz;

          if (!quiz_data || !quiz_data.questions || !user_answers) return;

          quiz_data.questions.forEach((q: any, index: number) => {
            // Support both string keys ("0") and integer keys (0) for user_answers
            const userAnswer = user_answers[index] || user_answers[index.toString()];

            // If the user answered and it was incorrect
            if (userAnswer && userAnswer !== q.correctAnswer) {
              // Determine the concept/topic
              let concept = 'General Review';
              if (quiz_data.concepts && quiz_data.concepts.length > 0) {
                concept = quiz_data.concepts[0];
              } else if (q.relatedTask) {
                concept = q.relatedTask;
              } else if (topic) {
                // Remove "Smart Quiz from PDF: " or "Quiz on " prefixes for cleaner display
                concept = topic.replace(/^(Smart Quiz from PDF: |Quiz on )/, '');
              }

              const mistakeText = q.question;
              const key = mistakeText; // unique identifier

              if (aggregatedMistakes[key]) {
                aggregatedMistakes[key].frequency += 1;
              } else {
                aggregatedMistakes[key] = {
                  topic: concept,
                  mistake: mistakeText,
                  frequency: 1
                };
              }
            }
          });
        });

        const mistakesArray = Object.values(aggregatedMistakes)
          .sort((a: any, b: any) => b.frequency - a.frequency)
          .slice(0, 15); // limit to top 15 mistakes

        if (mistakesArray.length > 0) {
          setMistakes(mistakesArray);
        } else {
          // No actual mistakes found in the quizzes taken!
          setMistakes([]);
        }
      } else {
        // Fallback for demo if absolutely no quiz history
        setMistakes([
          { topic: 'Geometry', mistake: 'Confused radius with diameter', frequency: 3 },
          { topic: 'Algebra', mistake: 'Sign error in quadratic formula', frequency: 2 },
          { topic: 'Physics', mistake: 'Forgot gravity constant', frequency: 1 }
        ]);
      }
    } catch (e: any) {
      console.error("Error loading mistakes:", e);
      // Fallback on error too
      if (!mistakes.length) {
        setMistakes([
          { topic: 'Geometry', mistake: 'Confused radius with diameter', frequency: 3 },
          { topic: 'Algebra', mistake: 'Sign error in quadratic formula', frequency: 2 },
          { topic: 'Physics', mistake: 'Forgot gravity constant', frequency: 1 }
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const analyzeMistakes = async () => {
    if (mistakes.length === 0) {
      setError('No mistakes to analyze yet!');
      return;
    }
    setLoading(true);
    const signal = getNewAbortSignal();
    try {
      // Map database fields to API expected format
      const formattedMistakes = mistakes.map(m => ({
        topic: m.topic,
        mistake: m.mistake_description || m.mistake // Handle differing field names
      }));

      const res = await fetch('/api/smart-learning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'analyze_mistakes',
          mistakes: formattedMistakes,
          currentTopic: 'General Review'
        })
      });
      const data = await res.json();
      setMistakeAnalysis(data);
    } catch (e: any) {
      if (e.name === 'AbortError') return;
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // ===== CONCEPT TO REAL LIFE =====
  const mapToRealLife = async (concept: string) => {
    setLoading(true);
    const signal = getNewAbortSignal();
    try {
      const res = await fetch('/api/smart-learning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'concept_to_reallife',
          concept,
          studentAge: 15
        })
      });
      const data = await res.json();
      setRealLifeMap(data);
    } catch (e: any) {
      if (e.name === 'AbortError') return;
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // ===== VOICE MODE =====
  const handleStartListening = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert("Voice recognition is not supported in this browser. Please use Chrome.");
      return;
    }

    // Stop AI from talking when user wants to speak
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setIsPaused(false);

    const recognition = new (window as any).webkitSpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = async (event: any) => {
      const transcript = event.results[0][0].transcript.toLowerCase();
      setVoiceTopic(transcript);

      if (isWaitingForInteraction) {
        if (transcript.includes('go') || transcript.includes('continue') || transcript.includes('ready') || transcript.includes('yes')) {
          setIsWaitingForInteraction(false);
          playSegment(activeSegmentIndex + 1, voiceScript.script);
          return;
        }
      }

      if (isVoiceChatActive) {
        handleVoiceChatInteraction(transcript);
      } else {
        if (!isWaitingForInteraction) {
          handleVoiceLesson(transcript); // Auto-submit for lesson generation
        }
      }
    };

    recognition.onerror = (event: any) => {
      // Silence noisy errors from common interruptions
      if (event.error === 'aborted' || event.error === 'no-speech' || event.error === 'audio-capture' || event.error === 'not-allowed') {
        setIsListening(false);
        return;
      }
      console.error("Speech Recognition Error:", event.error);
      setIsListening(false);
      setError('🎤 Voice input error. Please try again.');
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  const handleVoiceChatInteraction = async (message: string) => {
    setLoading(true);
    const updatedHistory = [...voiceChatHistory, { role: "user", content: message }];
    setVoiceChatHistory(updatedHistory);

    const signal = getNewAbortSignal();
    try {
      const res = await fetch('/api/smart-learning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'voice_chat',
          message,
          history: updatedHistory
        })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setVoiceChatHistory(prev => [...prev, { role: "assistant", content: data.response }]);

      // AI Speaks back
      const utterance = new SpeechSynthesisUtterance(data.response);
      const preferredVoice = getBestVoice(voices);
      if (preferredVoice) utterance.voice = preferredVoice;
      utterance.rate = voiceRate;
      utterance.pitch = voicePitch;
      utterance.volume = 1.0;

      // Handle TTS errors for the chat response
      utterance.onerror = (e) => {
        if (e.error === 'interrupted' || e.error === 'canceled') return;
        console.warn('Chat TTS error');
      };

      setIsPlaying(true);
      utterance.onend = () => {
        setIsPlaying(false);
        // Add auto-listening restart if applicable
        setTimeout(() => {
          if (activeView === 'voice' && !isPlaying && !isLoadingRef.current) handleStartListening();
        }, 1000);
      };
      window.speechSynthesis.speak(utterance);

    } catch (e: any) {
      if (e.name === 'AbortError') return;
      setError("AI Chat failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceLesson = async (topicOverride?: string) => {
    const topicToUse = topicOverride || voiceTopic;
    if (!topicToUse.trim()) {
      setError('Please enter a topic');
      return;
    }
    setVoiceScript(null);
    setVoiceChatHistory([]);
    setIsWaitingForInteraction(false);
    setActiveSegmentIndex(-1);
    setLoading(true);
    const signal = getNewAbortSignal();
    try {
      const res = await fetch('/api/smart-learning-gamification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'generateVoiceLesson',
          topic: topicToUse,
          concepts: [topicToUse],
          duration: 60
        })
      });
      const data = await res.json();

      if (data.error) throw new Error(data.error);

      setVoiceScript(data);
      // Auto-play after generation
      setTimeout(() => startPlayback(data), 500);
    } catch (e: any) {
      if (e.name === 'AbortError') return;
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // Helper to start playback easily
  const startPlayback = (scriptData: any) => {
    if (!scriptData?.script) return;
    // Stop any existing audio
    window.speechSynthesis.cancel();

    setIsPlaying(true);
    setIsPaused(false);
    setIsWaitingForInteraction(false);
    setActiveSegmentIndex(0);
    playSegment(0, scriptData.script);
  }

  const playSegment = (index: number, script: any[]) => {
    if (index >= script.length) {
      setIsPlaying(false);
      setActiveSegmentIndex(-1);
      setIsWaitingForInteraction(false);
      return;
    }

    const segment = script[index];
    const utterance = new SpeechSynthesisUtterance(segment.text);

    // Improved voice selection
    const preferredVoice = getBestVoice(voices);

    if (preferredVoice) utterance.voice = preferredVoice;

    utterance.rate = voiceRate - 0.05; // Slightly slower for lessons
    utterance.pitch = voicePitch;
    utterance.volume = 1.0;

    utterance.onstart = () => {
      setActiveSegmentIndex(index);
      setIsWaitingForInteraction(false);
    };

    utterance.onend = () => {
      if (segment.interactive) {
        setIsWaitingForInteraction(true);
        // Speak the interaction prompt
        const promptUtterance = new SpeechSynthesisUtterance(segment.interactionPrompt);
        const pVoice = getBestVoice(voices);
        if (pVoice) promptUtterance.voice = pVoice;
        promptUtterance.rate = voiceRate;
        promptUtterance.pitch = voicePitch;
        window.speechSynthesis.speak(promptUtterance);
      } else {
        // Add natural pause between segments
        setTimeout(() => {
          if (activeView === 'voice' && isPlaying) playSegment(index + 1, script);
        }, 800);
      }
    };

    utterance.onerror = (e) => {
      if (e.error === 'interrupted' || e.error === 'canceled') return;
      console.warn('TTS playback error, skipping segment');
      playSegment(index + 1, script);
    };

    speechRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const handlePlayVoice = () => {
    if (!voiceScript?.script) return;
    if (isPlaying && !isPaused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
      return;
    }
    if (isPlaying && isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
      return;
    }
    startPlayback(voiceScript);
  };

  const stopVoice = () => {
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setIsPaused(false);
    setIsListening(false);
    setActiveSegmentIndex(-1);
  };

  // ===== DASHBOARD VIEW =====
  if (activeView === 'dashboard') {
    return (
      <div className="min-h-screen bg-slate-900 text-white p-8 overflow-y-auto custom-scrollbar">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
            <div>
              <h1 className="text-5xl font-black bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent mb-3 tracking-tighter">
                Smart Learning Hub
              </h1>
              <p className="text-slate-400 text-lg font-medium">AI-powered personalized learning ecosystem</p>
            </div>
            <div className="flex items-center gap-4 bg-slate-800/50 p-4 rounded-3xl border border-slate-700 backdrop-blur-sm">
              <div className="w-12 h-12 bg-purple-500/20 rounded-2xl flex items-center justify-center">
                <Brain className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">AI Status</p>
                <p className="text-sm font-black text-green-400">Ready to Assist</p>
              </div>
            </div>
          </div>

          {/* Feature Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {[
              {
                id: 'mood',
                title: 'Mood Detection',
                desc: 'Adapts teaching style to your mental state',
                icon: Heart,
                color: 'from-pink-500 to-rose-600',
                onClick: () => { detectMood(); setActiveView('mood'); }
              },
              {
                id: 'explain',
                title: 'Explain-It-Back',
                desc: 'Grade your understanding by teaching AI',
                icon: MessageSquare,
                color: 'from-blue-500 to-indigo-600',
                onClick: () => setActiveView('explain')
              },
              {
                id: 'crash',
                title: '60s Crash Course',
                desc: 'Quick concept mastery in a minute',
                icon: Zap,
                color: 'from-orange-400 to-amber-600',
                onClick: () => setActiveView('crash')
              },
              {
                id: 'style',
                title: 'Learning Persona',
                desc: 'Optimize how you process new info',
                icon: Lightbulb,
                color: 'from-green-500 to-emerald-600',
                onClick: () => { detectLearningStyle(); setActiveView('style'); }
              },
              {
                id: 'reallife',
                title: 'Real-Life Mapper',
                desc: 'Connect concepts to daily life',
                icon: Scroll,
                color: 'from-cyan-500 to-blue-600',
                onClick: () => setActiveView('reallife')
              },
              {
                id: 'analytics',
                title: 'Analytics Pro',
                desc: 'Deep insights into your progress',
                icon: BarChart3,
                color: 'from-indigo-500 to-purple-600',
                onClick: () => setActiveView('analytics')
              },
              {
                id: 'mistakes',
                title: 'Mistake Memory',
                desc: 'Target and fix recurring errors',
                icon: AlertCircle,
                color: 'from-red-500 to-rose-600',
                onClick: () => { loadMistakes(); setActiveView('mistakes'); }
              },
              {
                id: 'voice',
                title: 'Voice Mode',
                desc: 'Learn while walking or traveling',
                icon: Mic,
                color: 'from-cyan-500 to-blue-600',
                onClick: () => setActiveView('voice')
              },
              {
                id: 'code-assistant',
                title: 'Code Assistant',
                desc: 'Master coding with AI help & quizzes',
                icon: Code2,
                color: 'from-blue-600 to-indigo-700',
                onClick: () => setActiveView('code-assistant')
              }
            ].map((f) => (
              <button
                key={f.id}
                onClick={f.onClick}
                className="group relative text-left bg-slate-800/40 hover:bg-slate-800/60 p-8 rounded-[2.5rem] border border-slate-700/50 hover:border-slate-500/50 transition-all duration-300 hover:-translate-y-2 overflow-hidden shadow-xl"
              >
                <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${f.color} opacity-10 blur-3xl group-hover:opacity-20 transition-opacity`}></div>
                <div className={`w-14 h-14 bg-gradient-to-br ${f.color} rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-black/20`}>
                  <f.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-black text-white mb-2 tracking-tight">{f.title}</h3>
                <p className="text-slate-400 leading-relaxed text-sm font-medium">{f.desc}</p>
              </button>
            ))}
          </div>

          {/* Quick Profile Section */}
          <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 backdrop-blur-md border border-slate-700 rounded-[3rem] p-8 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-5">
              <Award className="w-48 h-48 text-white" />
            </div>
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-8">
                <div className="p-3 bg-yellow-500/20 rounded-xl">
                  <Award className="w-6 h-6 text-yellow-400" />
                </div>
                <h3 className="text-2xl font-black text-white tracking-tight uppercase">Performance Overview</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { label: 'Strongest Topic', value: analytics?.strongAreas?.[0]?.concept || 'Calculating...', color: 'text-green-400', icon: CheckCircle2 },
                  { label: 'Growth Area', value: analytics?.weakAreas?.[0]?.concept || 'Analyzing...', color: 'text-orange-400', icon: TrendingUp },
                  { label: 'Hub Mastery', value: 'Level 14', color: 'text-blue-400', icon: Award },
                  { label: 'Learning Streak', value: '5 Days', color: 'text-purple-400', icon: Flame }
                ].map((stat, i) => (
                  <div key={i} className="bg-slate-900/60 p-6 rounded-3xl border border-slate-800/50 flex flex-col gap-1">
                    <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em] mb-2">{stat.label}</p>
                    <p className={`text-lg font-black ${stat.color} truncate`}>{stat.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===== MOOD DETECTION VIEW =====
  if (activeView === 'mood') {
    const moodColors: Record<string, string> = {
      confident: 'from-green-500 to-emerald-600',
      tired: 'from-yellow-400 to-orange-600',
      confused: 'from-red-500 to-pink-600',
      frustrated: 'from-purple-500 to-pink-600',
      engaged: 'from-blue-500 to-indigo-600'
    };

    const moodEmojis: Record<string, string> = {
      confident: '💪',
      tired: '😴',
      confused: '🤔',
      frustrated: '😤',
      engaged: '🔥'
    };

    return (
      <div className="min-h-screen bg-slate-900 text-white p-8 overflow-y-auto custom-scrollbar">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => setActiveView('dashboard')}
            className="mb-8 flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-bold uppercase tracking-widest text-[10px]"
          >
            <ChevronRight className="w-3 h-3 rotate-180" /> Back to Hub
          </button>

          {!mood ? (
            <div className="py-20 flex flex-col items-center justify-center text-center">
              {checkInStep === 0 ? (
                <>
                  <div className="w-32 h-32 bg-pink-500/20 rounded-[3rem] flex items-center justify-center mb-8 animate-pulse relative">
                    <div className="absolute inset-0 bg-pink-500/10 blur-2xl rounded-full"></div>
                    <Heart className="w-12 h-12 text-pink-400 relative z-10" />
                  </div>
                  <h3 className="text-3xl font-black text-white mb-3 tracking-tight">How's your Brain?</h3>
                  <p className="text-slate-500 max-w-sm mx-auto font-medium">Synchronizing with your learning rhythms and behavior patterns to optimize your session.</p>

                  <div className="mt-10 flex flex-col sm:flex-row gap-4">
                    <button
                      onClick={detectMood}
                      className="bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 px-10 py-5 rounded-3xl font-black transition-all shadow-xl border border-white/10 flex items-center gap-3 group"
                    >
                      <Brain className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                      Start Brain Scan
                    </button>
                    <button
                      onClick={() => setCheckInStep(1)}
                      className="bg-slate-800 hover:bg-slate-700 px-10 py-5 rounded-3xl font-black transition-all border border-slate-700 flex items-center gap-3 group"
                    >
                      <MessageSquare className="w-5 h-5 text-pink-400" />
                      Manual Check-in
                    </button>
                  </div>
                </>
              ) : (
                <div className="w-full max-w-2xl animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="bg-slate-800/50 backdrop-blur-xl border border-white/10 p-10 rounded-[3rem] shadow-2xl relative overflow-hidden">
                    {/* Progress Bar */}
                    <div className="absolute top-0 left-0 w-full h-1.5 bg-slate-900">
                      <div
                        className="h-full bg-gradient-to-r from-pink-500 to-indigo-500 transition-all duration-500"
                        style={{ width: `${(checkInStep / checkInQuestions.length) * 100}%` }}
                      ></div>
                    </div>

                    <div className="mb-10 text-left">
                      <span className="text-[10px] font-black text-pink-400 uppercase tracking-[0.3em]">Step {checkInStep} of 3</span>
                      <h4 className="text-3xl font-black text-white mt-2 tracking-tight line-clamp-2">
                        {checkInQuestions[checkInStep - 1].title}
                      </h4>
                    </div>

                    <div className="grid gap-4">
                      {checkInQuestions[checkInStep - 1].options.map((opt, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            const newData = { ...checkInData, [checkInQuestions[checkInStep - 1].id]: opt.value };
                            setCheckInData(newData);
                            if (checkInStep < checkInQuestions.length) {
                              setCheckInStep(checkInStep + 1);
                            } else {
                              determineMoodFromCheckIn(newData);
                            }
                          }}
                          className="flex items-center gap-5 p-6 bg-slate-900/50 hover:bg-slate-700/50 border border-slate-700/50 hover:border-pink-500/50 rounded-2xl transition-all group text-left"
                        >
                          <div className="text-3xl grayscale group-hover:grayscale-0 transition-all transform group-hover:scale-110">{opt.icon}</div>
                          <div>
                            <p className="text-white font-black uppercase text-xs tracking-widest mb-1 group-hover:text-pink-400">{opt.label}</p>
                            <p className="text-slate-400 text-sm font-medium">{opt.value} Level</p>
                          </div>
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => setCheckInStep(0)}
                      className="mt-8 text-slate-500 hover:text-white transition-colors text-xs font-bold uppercase tracking-widest"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 space-y-8 pb-12">
              <div className={`bg-gradient-to-br ${moodColors[mood.mood] || 'from-slate-600 to-slate-800'} rounded-[3.5rem] p-12 text-white text-center shadow-2xl relative overflow-hidden border-4 border-white/10`}>
                <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 blur-[100px] rounded-full translate-x-32 -translate-y-32"></div>
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-black/10 blur-[80px] rounded-full -translate-x-32 translate-y-32"></div>

                <div className="relative z-10">
                  <div className="text-9xl mb-8 drop-shadow-[0_20px_40px_rgba(0,0,0,0.3)] filter animate-bounce-slow">{moodEmojis[mood.mood]}</div>
                  <h2 className="text-6xl font-black mb-4 capitalize tracking-tighter leading-none">You Feel {mood.mood}</h2>
                  <div className="inline-flex items-center gap-2 px-6 py-2 bg-black/30 rounded-full backdrop-blur-xl border border-white/20">
                    <Zap className="w-4 h-4 text-yellow-300" />
                    <span className="text-xs font-black uppercase tracking-[0.2em]">{mood.moodScore}% AI Confidence</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* AI DEEP ANALYSIS */}
                <div className="bg-slate-800/40 border border-slate-700/50 rounded-[3rem] p-10 backdrop-blur-md shadow-2xl flex flex-col">
                  <h3 className="text-xs font-black text-blue-400 uppercase tracking-[0.3em] mb-8 flex items-center gap-3">
                    <Brain className="w-5 h-5" /> AI Insight Engine
                  </h3>
                  <div className="flex-1 space-y-6">
                    <p className="text-2xl font-bold leading-tight text-white/90">
                      "{mood.aiAnalysis || "I've detected a shift in your learning momentum based on recent telemetry data."}"
                    </p>
                    <div className="h-px bg-slate-700/50 w-full"></div>
                    <div className="space-y-4">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Behavior Triggers</p>
                      <div className="flex flex-wrap gap-2">
                        {mood.indicators?.map((indicator, i) => (
                          <div key={i} className="flex items-center gap-3 bg-slate-900/60 px-5 py-3 rounded-2xl border border-slate-700/50 group hover:border-blue-500/30 transition-colors">
                            <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>
                            <p className="text-sm text-slate-300 font-bold tracking-tight">{indicator}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ADAPTIVE ACTION */}
                <div className="bg-slate-800/40 border border-slate-700/50 rounded-[3rem] p-10 backdrop-blur-md shadow-2xl">
                  <h3 className="text-xs font-black text-yellow-500 uppercase tracking-[0.3em] mb-8 flex items-center gap-3">
                    <Zap className="w-5 h-5" /> Adaptive Strategy
                  </h3>
                  <div className="space-y-8">
                    <div className="bg-gradient-to-br from-slate-900 to-black p-8 rounded-[2rem] border border-slate-800 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-500/5 blur-2xl rounded-full"></div>
                      <p className="text-[10px] font-black text-yellow-500 uppercase tracking-widest mb-3">Target Method</p>
                      <p className="text-3xl font-black text-white leading-[0.9] tracking-tighter group-hover:text-yellow-400 transition-colors capitalize">{mood.recommendedStyle || 'Adaptive'}</p>
                    </div>

                    <div className="p-8 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 rounded-[2rem] relative">
                      <div className="absolute -top-4 -right-4 w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-900/20">
                        <Zap className="w-6 h-6 text-white" />
                      </div>
                      <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-3">Science-Backed Recovery</p>
                      <p className="text-lg text-indigo-100 font-bold leading-snug">
                        {mood.recoveryHack || "Try the 20-20-20 rule to reset your cognitive focus and reduce visual strain."}
                      </p>
                    </div>

                    <div className="p-6 bg-slate-900/40 rounded-2xl italic text-sm text-slate-400 border border-slate-800 font-medium">
                      " {mood.mood === 'tired' && "I notice you might be getting tired. Let's take a short break or slow down the pace. Your brain learns better when fresh!"}
                      {mood.mood === 'confused' && "You seem to be struggling with this topic. I'm switching to simpler examples and more visual explanations."}
                      {mood.mood === 'frustrated' && "It's okay to feel frustrated! Let's start with easier problems to rebuild confidence."}
                      {mood.mood === 'confident' && "You're doing amazing! Let's level up the difficulty to keep you challenged and engaged."}
                      {mood.mood === 'engaged' && "You're fully in the zone! This is the perfect time to learn something new and challenging."} "
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-center pt-8">
                <button
                  onClick={() => setMood(null)}
                  className="px-12 py-4 bg-slate-800/80 hover:bg-slate-700 rounded-2xl font-black uppercase text-xs tracking-[0.2em] transition-all border border-slate-700"
                >
                  Clear Analysis
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ===== CRASH LESSON VIEW =====
  if (activeView === 'crash') {
    return (
      <div className="min-h-screen bg-slate-900 text-white p-8 overflow-y-auto custom-scrollbar">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => setActiveView('dashboard')}
            className="mb-8 flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-bold uppercase tracking-widest text-[10px]"
          >
            ← Back to Hub
          </button>

          <div className="flex items-center gap-4 mb-10">
            <div className="p-4 bg-orange-500/20 rounded-2xl">
              <Zap className="w-10 h-10 text-orange-400" />
            </div>
            <div>
              <h2 className="text-4xl font-black tracking-tight">60s Crash Course</h2>
              <p className="text-slate-400 font-medium">Master complex topics in under a minute</p>
            </div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-[2.5rem] border border-slate-700 shadow-2xl mb-10 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 blur-3xl rounded-full translate-x-10 -translate-y-10"></div>
            <label className="block text-[10px] font-black text-orange-400 mb-4 uppercase tracking-[0.2em]">What do you want to master?</label>
            <div className="flex flex-col md:flex-row gap-4 relative z-10">
              <div className="relative flex-1">
                <Lightbulb className="absolute left-5 top-5 text-slate-500 w-5 h-5" />
                <input
                  type="text"
                  value={crashlessonTopic}
                  onChange={(e) => setCrashlessonTopic(e.target.value)}
                  placeholder="e.g. Quantum Entanglement, French Revolution"
                  className="w-full bg-slate-900/50 border-2 border-slate-700 focus:border-orange-500 rounded-2xl pl-14 pr-6 py-4 outline-none transition-all text-white font-bold shadow-inner"
                />
              </div>
              <button
                onClick={generateCrashLesson}
                disabled={loading || !crashlessonTopic.trim()}
                className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-400 hover:to-red-500 disabled:from-slate-700 disabled:to-slate-800 rounded-2xl px-10 py-4 font-black transition-all active:scale-95 shadow-lg shadow-orange-900/40 flex items-center justify-center gap-3"
              >
                {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : (
                  <>
                    <Zap className="w-5 h-5 text-orange-100 fill-orange-100" />
                    Blast Off
                  </>
                )}
              </button>
            </div>
          </div>

          {crashLesson ? (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 space-y-8 pb-12">
              <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-[3rem] overflow-hidden border border-slate-700 shadow-2xl">
                <div className="bg-gradient-to-r from-orange-600 to-rose-700 p-10 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-8 opacity-10">
                    <Clock className="w-32 h-32 text-white" />
                  </div>
                  <div className="flex items-center justify-between mb-4 relative z-10">
                    <h3 className="text-3xl font-black text-white uppercase tracking-tighter">{crashLesson.topic}</h3>
                    <div className="flex items-center gap-2 bg-black/20 px-4 py-2 rounded-full border border-white/10 backdrop-blur-md">
                      <Clock className="w-4 h-4 text-orange-200" />
                      <span className="text-xs font-black text-white">{crashLesson.readingTimeSeconds}s Read</span>
                    </div>
                  </div>
                  <p className="text-2xl font-black text-orange-50 leading-tight tracking-tight relative z-10">
                    "{crashLesson['60SecondLesson']}"
                  </p>
                </div>

                <div className="p-10 space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="bg-slate-900/50 p-8 rounded-[2rem] border border-slate-800">
                      <h4 className="text-[10px] font-black text-orange-400 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4" /> Essential Points
                      </h4>
                      <div className="space-y-4">
                        {crashLesson.keyPoints?.map((point: string, i: number) => (
                          <div key={i} className="flex gap-3 text-slate-300 font-medium">
                            <span className="text-orange-500 font-black">0{i + 1}.</span>
                            <p>{point}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="bg-slate-900/50 p-8 rounded-[2rem] border border-slate-800">
                        <h4 className="text-[10px] font-black text-rose-400 uppercase tracking-[0.2em] mb-4">Core Takeaway</h4>
                        <p className="text-xl font-black text-white tracking-tight">{crashLesson.mainTakeaway}</p>
                      </div>
                      <div className="bg-orange-500/10 border-2 border-dashed border-orange-500/20 p-8 rounded-[2rem]">
                        <h4 className="text-[10px] font-black text-orange-300 uppercase tracking-[0.2em] mb-3">Up Next</h4>
                        <p className="text-slate-300 font-medium leading-relaxed">{crashLesson.nextStep}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : !loading && (
            <div className="py-20 flex flex-col items-center justify-center text-center opacity-30 grayscale pointer-events-none">
              <Zap className="w-20 h-20 mb-6 text-slate-500" />
              <h3 className="text-xl font-black text-slate-400">Rocket Prefueled</h3>
              <p className="text-sm font-medium text-slate-500">Pick a topic to start your crash course</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ===== EXPLAIN-IT-BACK VIEW =====
  if (activeView === 'explain') {
    return (
      <div className="min-h-screen bg-slate-900 text-white p-8 overflow-y-auto custom-scrollbar">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => setActiveView('dashboard')}
            className="mb-8 flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-bold uppercase tracking-widest text-[10px]"
          >
            ← Back to Hub
          </button>

          <div className="flex items-center gap-4 mb-10">
            <div className="p-4 bg-blue-500/20 rounded-2xl">
              <MessageSquare className="w-10 h-10 text-blue-400" />
            </div>
            <div>
              <h2 className="text-4xl font-black tracking-tight">Explain It Back</h2>
              <p className="text-slate-400 font-medium">Teach the AI to master the topic yourself</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
            <div className="lg:col-span-2">
              <div className="bg-slate-800/40 backdrop-blur-xl p-10 rounded-[3rem] border border-slate-700/50 shadow-2xl relative overflow-hidden h-full group">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 blur-[100px] rounded-full translate-x-32 -translate-y-32 group-hover:bg-blue-500/20 transition-all duration-700"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-indigo-500/5 blur-[80px] rounded-full -translate-x-20 translate-y-20"></div>

                <div className="relative z-10 space-y-8">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 ml-2">
                      <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>
                      <label className="text-[10px] font-black text-blue-400 uppercase tracking-[0.4em]">Target Topic</label>
                    </div>
                    <div className="relative">
                      <div className="absolute inset-0 bg-blue-500/10 rounded-2xl blur-md opacity-0 group-focus-within:opacity-100 transition-opacity"></div>
                      <input
                        type="text"
                        value={explainTopic}
                        onChange={(e) => setExplainTopic(e.target.value)}
                        placeholder="What concept are you explaining?"
                        className="w-full bg-slate-900/80 border-2 border-slate-700/50 focus:border-blue-500/50 rounded-2xl px-8 py-5 outline-none transition-all text-white font-black text-lg placeholder:text-slate-600 relative z-10"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center gap-3 ml-2">
                      <div className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]"></div>
                      <label className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.4em]">Your Explanation</label>
                    </div>
                    <div className="relative">
                      <textarea
                        value={studentExplanation}
                        onChange={(e) => setStudentExplanation(e.target.value)}
                        placeholder="Break it down simply. How does it work? Why does it matter?"
                        className="w-full h-80 bg-slate-900/80 border-2 border-slate-800/50 focus:border-indigo-500/50 rounded-[2.5rem] px-8 py-8 outline-none transition-all text-white font-medium text-lg shadow-inner placeholder:text-slate-600 resize-none custom-scrollbar relative z-10 leading-relaxed"
                      />
                    </div>
                  </div>

                  <button
                    onClick={gradeExplanation}
                    disabled={loading || !studentExplanation.trim() || !explainTopic.trim()}
                    className="w-full group/btn relative overflow-hidden bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 disabled:from-slate-800 disabled:to-slate-900 rounded-[2rem] px-10 py-6 font-black text-xl transition-all active:scale-[0.98] shadow-2xl shadow-blue-900/40 flex items-center justify-center gap-4 border border-white/10"
                  >
                    <div className="absolute inset-0 bg-white/10 translate-y-full group-hover/btn:translate-y-0 transition-transform duration-300"></div>
                    {loading ? <Loader2 className="w-8 h-8 animate-spin text-white relative z-10" /> : (
                      <>
                        <Zap className="w-6 h-6 text-white relative z-10 fill-white/20 animate-pulse" />
                        <span className="text-white relative z-10 uppercase tracking-widest">Analyze My Mastery</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-1 space-y-8">
              <div className="bg-slate-800/40 backdrop-blur-xl border border-slate-700/50 rounded-[3rem] p-10 h-full shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 blur-3xl rounded-full"></div>
                <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-10 border-b border-slate-700/50 pb-6 flex items-center gap-2">
                  <Brain className="w-4 h-4 text-blue-400" /> Mastery Checklist
                </h4>
                <div className="space-y-10">
                  {[
                    { title: "The 'Why' Factor", desc: "Explain the purpose before the process.", icon: Lightbulb, color: "text-yellow-400" },
                    { title: "No Tech Jargon", desc: "Can a 10-year-old understand this?", icon: MessageSquare, color: "text-green-400" },
                    { title: "Mental Models", desc: "Link it to something they already know.", icon: Scroll, color: "text-purple-400" }
                  ].map((tip, i) => (
                    <div key={i} className="group/tip flex gap-6">
                      <div className={`p-4 bg-slate-900/80 rounded-2xl border border-slate-700/50 group-hover/tip:border-blue-500/30 transition-all shrink-0 h-fit`}>
                        <tip.icon className={`w-5 h-5 ${tip.color}`} />
                      </div>
                      <div className="space-y-1">
                        <p className="font-black text-slate-100 uppercase text-[10px] tracking-widest">{tip.title}</p>
                        <p className="text-sm text-slate-400 leading-relaxed font-medium">{tip.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-12 p-8 bg-blue-500/10 border border-blue-500/20 rounded-3xl relative group/suggest">
                  <div className="flex items-center gap-2 mb-4">
                    <Sparkles className="w-4 h-4 text-blue-400" />
                    <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Try These</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {['Gravity', 'Stock Market', 'The Internet'].map(t => (
                      <button
                        key={t}
                        onClick={() => setExplainTopic(t)}
                        className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-[10px] font-black text-slate-400 uppercase tracking-widest hover:border-blue-500/50 hover:text-white transition-all shadow-lg"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {explanationFeedback && (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 space-y-8 pb-12">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-[2.5rem] p-10 text-white shadow-2xl flex flex-col items-center justify-center text-center">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] mb-4 opacity-70">Knowledge Score</p>
                  <div className="text-7xl font-black tracking-tighter mb-4">{explanationFeedback.overallScore}%</div>
                  <div className="px-6 py-2 bg-black/20 rounded-full font-black uppercase text-sm tracking-widest border border-white/10">
                    {explanationFeedback.understanding}
                  </div>
                </div>

                <div className="md:col-span-2 bg-slate-800/40 border border-slate-700/50 rounded-[2.5rem] p-10 grid grid-cols-1 sm:grid-cols-2 gap-8">
                  {[
                    { label: 'Correctness', score: explanationFeedback.correctness, color: 'bg-green-500' },
                    { label: 'Completeness', score: explanationFeedback.completeness, color: 'bg-blue-500' },
                    { label: 'Clarity', score: explanationFeedback.clarity, color: 'bg-purple-500' },
                    { label: 'Depth', score: explanationFeedback.depth, color: 'bg-cyan-500' }
                  ].map((item, i) => (
                    <div key={i}>
                      <div className="flex justify-between items-center mb-3">
                        <p className="text-xs font-black text-slate-400 uppercase tracking-widest">{item.label}</p>
                        <p className="text-sm font-black text-white">{item.score}%</p>
                      </div>
                      <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                        <div className={`h-full ${item.color} shadow-[0_0_10px_rgba(0,0,0,0.5)]`} style={{ width: `${item.score}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-slate-800/50 p-10 rounded-[2.5rem] border border-slate-700">
                  <h4 className="text-[10px] font-black text-green-400 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> Strong Points
                  </h4>
                  <div className="space-y-4">
                    {explanationFeedback.strongPoints?.map((point: string, i: number) => (
                      <div key={i} className="bg-slate-900/50 border border-slate-800 p-4 rounded-2xl text-slate-300 font-medium">
                        {point}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="bg-slate-800/50 p-10 rounded-[2.5rem] border border-slate-700">
                  <h4 className="text-[10px] font-black text-rose-400 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" /> Areas to Refine
                  </h4>
                  <div className="space-y-4">
                    {explanationFeedback.gaps?.map((gap: string, i: number) => (
                      <div key={i} className="bg-slate-900/50 border border-slate-800 p-4 rounded-2xl text-slate-300 font-medium">
                        {gap}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 p-10 rounded-[3rem] shadow-2xl">
                <div className="flex flex-col md:flex-row gap-10">
                  <div className="flex-1">
                    <p className="text-[10px] font-black text-blue-400 uppercase tracking-[0.3em] mb-4">Detailed Feedback</p>
                    <p className="text-xl text-white font-medium leading-relaxed italic">"{explanationFeedback.feedback}"</p>
                  </div>
                  <div className="md:w-px md:h-24 bg-slate-700 my-auto hidden md:block"></div>
                  <div className="flex-1 bg-blue-500/10 p-8 rounded-[2rem] border border-blue-500/20">
                    <p className="text-[10px] font-black text-blue-400 uppercase tracking-[0.3em] mb-4">Follow-up Challenge</p>
                    <p className="text-xl font-black text-white tracking-tight">{explanationFeedback.followUpQuestion}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ===== LEARNING STYLE VIEW =====
  if (activeView === 'style') {
    const styleDescriptions: Record<string, string> = {
      visual: '🎨 You learn best with diagrams, charts, colors, and visual representations',
      auditory: '🎧 You learn best by listening, discussions, and hearing explanations',
      reading: '📖 You prefer written text, notes, and reading material',
      kinesthetic: '🎮 You learn by doing, hands-on practice, and movement',
      logical: '🧩 You like step-by-step logic, reasoning, and systematic thinking',
      story: '📖 You learn through narratives, stories, and real-world examples'
    };

    const styleColors: Record<string, string> = {
      visual: 'from-blue-500 to-indigo-600',
      auditory: 'from-purple-500 to-pink-600',
      reading: 'from-emerald-500 to-teal-600',
      kinesthetic: 'from-orange-500 to-red-600',
      logical: 'from-cyan-500 to-blue-600',
      story: 'from-amber-500 to-orange-600'
    };

    return (
      <div className="min-h-screen bg-slate-900 text-white p-8 overflow-y-auto custom-scrollbar">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => setActiveView('dashboard')}
            className="mb-8 flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-bold uppercase tracking-widest text-[10px]"
          >
            <ChevronRight className="w-3 h-3 rotate-180" /> Back to Hub
          </button>

          {!learningStyle ? (
            <div className="py-20 flex flex-col items-center justify-center text-center animate-in fade-in duration-700">
              <div className="w-40 h-40 bg-green-500/10 rounded-full flex items-center justify-center mb-10 relative">
                <div className="absolute inset-0 border-2 border-green-500/20 rounded-full animate-[ping_3s_infinite]"></div>
                <div className="absolute inset-4 border-2 border-green-400/30 rounded-full animate-[ping_2s_infinite_0.5s]"></div>
                <div className="w-32 h-32 bg-green-500/20 rounded-[3rem] flex items-center justify-center relative z-10 shadow-[0_0_50px_rgba(34,197,94,0.2)]">
                  <Brain className="w-16 h-16 text-green-400 animate-pulse" />
                </div>
              </div>
              <h3 className="text-4xl font-black text-white mb-4 tracking-tighter">Decoding Your Persona...</h3>
              <div className="flex flex-col gap-2">
                <p className="text-slate-400 max-w-sm mx-auto font-medium text-lg leading-relaxed">
                  Analyzing response patterns and cognitive triggers to map your unique learning signature.
                </p>
                <div className="flex items-center justify-center gap-2 mt-4">
                  <div className="h-1 w-1 bg-green-500 rounded-full animate-bounce"></div>
                  <div className="h-1 w-1 bg-green-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="h-1 w-1 bg-green-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                  <span className="text-[10px] font-black uppercase tracking-[0.3em] text-green-500/70 ml-2">Synaptic Sync in Progress</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 space-y-8">
              <div className="flex items-center gap-4 mb-12">
                <div className="p-4 bg-green-500/20 rounded-3xl relative overflow-hidden group">
                  <div className="absolute inset-0 bg-green-500/10 blur-xl group-hover:blur-2xl transition-all"></div>
                  <Lightbulb className="w-10 h-10 text-green-400 relative z-10" />
                </div>
                <div>
                  <h2 className="text-4xl font-black tracking-tighter bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">Learning Persona</h2>
                  <p className="text-slate-400 font-medium tracking-tight">Your cognitive fingerprint decoded by AI</p>
                </div>
              </div>

              <div className={`bg-gradient-to-br ${styleColors[learningStyle.primaryStyle.toLowerCase()] || 'from-green-600 to-emerald-700'} rounded-[3.5rem] p-12 text-white mb-10 shadow-2xl relative overflow-hidden border-4 border-white/10 group`}>
                <div className="absolute top-0 right-0 w-80 h-80 bg-white/20 blur-[120px] rounded-full translate-x-32 -translate-y-32 transition-transform duration-1000 group-hover:scale-110"></div>
                <div className="relative z-10">
                  <p className="text-[10px] font-black uppercase tracking-[0.4em] mb-6 opacity-70">Primary Dominance Identified</p>
                  <h2 className="text-7xl font-black capitalize mb-8 tracking-tighter leading-none">{learningStyle.primaryStyle} Learner</h2>
                  <p className="text-2xl font-bold leading-tight max-w-2xl opacity-90 drop-shadow-lg italic">
                    "{styleDescriptions[learningStyle.primaryStyle.toLowerCase()]}"
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
                {Object.entries(learningStyle.styleScores).map(([style, score], i) => (
                  <div key={i} className="bg-slate-800/30 border border-slate-700/30 p-8 rounded-[2.5rem] hover:bg-slate-800/60 transition-all group relative overflow-hidden">
                    <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${styleColors[style.toLowerCase()]} opacity-0 group-hover:opacity-5 blur-2xl transition-opacity`}></div>
                    <div className="flex justify-between items-end mb-6">
                      <p className="text-xs font-black text-slate-500 uppercase tracking-widest group-hover:text-white transition-colors">{style}</p>
                      <p className="text-2xl font-black text-white leading-none">{score}%</p>
                    </div>
                    <div className="h-4 bg-slate-900/80 rounded-full overflow-hidden shadow-inner border border-slate-700/30">
                      <div
                        className={`h-full bg-gradient-to-r ${styleColors[style.toLowerCase()] || 'from-slate-500 to-slate-600'} transition-all duration-[1.5s] ease-out shadow-[0_0_10px_rgba(0,0,0,0.5)]`}
                        style={{ width: `${score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
                <div className="bg-slate-800/40 p-10 rounded-[3rem] border border-slate-700/50 backdrop-blur-md shadow-2xl">
                  <h3 className="text-xs font-black text-white mb-8 tracking-[0.3em] uppercase flex items-center gap-3">
                    <div className="p-2 bg-green-500/20 rounded-xl">
                      <CheckCircle2 className="w-5 h-5 text-green-400" />
                    </div>
                    Optimized Study Plan
                  </h3>
                  <div className="space-y-4">
                    {learningStyle.teachingRecommendations?.map((rec: string, i: number) => (
                      <div key={i} className="flex gap-4 bg-slate-900/60 p-6 rounded-3xl border border-slate-800/80 group hover:border-green-500/30 transition-all">
                        <div className="w-10 h-10 bg-green-500/10 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:bg-green-500/20 transition-all">
                          <Zap className="w-5 h-5 text-green-400" />
                        </div>
                        <p className="text-slate-300 font-bold leading-snug tracking-tight">{rec}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-indigo-900/20 to-blue-900/20 p-10 rounded-[3rem] border border-indigo-500/20 backdrop-blur-sm shadow-2xl flex flex-col items-center justify-center text-center relative overflow-hidden group">
                  <div className="absolute inset-0 bg-indigo-600/5 scale-150 blur-3xl rounded-full translate-y-1/2"></div>
                  <div className="w-20 h-20 bg-indigo-500/20 rounded-[2rem] flex items-center justify-center mb-8 shadow-xl border border-indigo-400/20 group-hover:scale-110 transition-transform">
                    <Zap className="w-10 h-10 text-indigo-400 filter drop-shadow-[0_0_10px_rgba(129,140,248,0.5)]" />
                  </div>
                  <p className="text-xs font-black text-indigo-400 uppercase tracking-[0.4em] mb-4">AI Mastery Hack</p>
                  <p className="text-3xl font-black text-white leading-tight mb-6 tracking-tighter">
                    "{learningStyle.masteryHack || "Engage dual-coding by combining your primary style with diagrams and movement."}"
                  </p>
                  <div className="px-6 py-2 bg-indigo-500/20 rounded-full border border-indigo-500/30 text-[10px] font-black uppercase tracking-widest text-indigo-200">
                    Persona Optimized
                  </div>
                </div>
              </div>

              <div className="flex justify-center pb-12">
                <button
                  onClick={() => {
                    setLearningStyle(null);
                    detectLearningStyle();
                  }}
                  className="px-12 py-4 bg-slate-800/80 hover:bg-slate-700 rounded-2xl font-black uppercase text-xs tracking-[0.2em] transition-all border border-slate-700"
                >
                  Analyze Again
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ===== MISTAKE MEMORY VIEW =====
  if (activeView === 'mistakes') {
    return (
      <div className="min-h-screen bg-slate-900 text-white p-8 overflow-y-auto custom-scrollbar">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => setActiveView('dashboard')}
            className="mb-8 flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-bold uppercase tracking-widest text-[10px]"
          >
            ← Back to Hub
          </button>

          <div className="flex items-center gap-4 mb-10">
            <div className="p-4 bg-red-500/20 rounded-2xl">
              <AlertCircle className="w-10 h-10 text-red-400" />
            </div>
            <div>
              <h2 className="text-4xl font-black tracking-tight">Mistake Memory</h2>
              <p className="text-slate-400 font-medium">Turn your weaknesses into strengths</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
            <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-[2.5rem] border border-slate-700 shadow-xl">
              <h3 className="text-xl font-black text-white mb-6">Recent Stumbling Blocks</h3>
              <div className="space-y-4 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
                {mistakes.length > 0 ? (
                  mistakes.map((m, i) => (
                    <div key={i} className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800 flex justify-between items-center group hover:border-red-500/30 transition-colors">
                      <div>
                        <p className="text-sm font-black text-slate-300">{m.topic}</p>
                        <p className="text-xs text-slate-500">{m.mistake_description || m.mistake}</p>
                      </div>
                      <div className="px-3 py-1 bg-red-500/20 rounded-full text-[10px] font-black text-red-400 uppercase tracking-wider">
                        x{m.mistake_count || m.frequency || 1}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-500 text-center py-10">No mistakes recorded yet. You're doing great (or haven't started)!</p>
                )}
              </div>
            </div>

            <div className="bg-gradient-to-br from-red-900/20 to-rose-900/20 border border-red-500/20 p-8 rounded-[2.5rem] flex flex-col justify-center text-center relative overflow-hidden">

              {!mistakeAnalysis ? (
                <>
                  <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Brain className="w-8 h-8 text-red-400" />
                  </div>
                  <h3 className="text-2xl font-black text-white mb-2">AI Analysis</h3>
                  <p className="text-slate-400 text-sm mb-6">Let's analyze your pattern and generate a fix.</p>
                  <button
                    onClick={analyzeMistakes}
                    disabled={loading || mistakes.length === 0}
                    className="bg-red-500 hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black py-4 px-8 rounded-2xl transition-all shadow-lg shadow-red-900/50 flex items-center justify-center gap-2 mx-auto"
                  >
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Fix These Mistakes'}
                  </button>
                </>
              ) : (
                <div className="animate-in fade-in zoom-in duration-500 text-left h-full flex flex-col">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="p-2 bg-red-500/20 rounded-lg"><Zap className="w-5 h-5 text-red-400" /></div>
                    <h3 className="text-xl font-black text-white">Analysis Complete</h3>
                  </div>

                  <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-2">
                    <div className="bg-slate-900/60 p-4 rounded-2xl border border-red-500/20">
                      <p className="text-[10px] font-black text-red-400 uppercase tracking-widest mb-1">Recurring Pattern</p>
                      <ul className="list-disc list-inside text-sm text-slate-300">
                        {mistakeAnalysis.recurringMistakes?.map((m: string, i: number) => <li key={i}>{m}</li>)}
                      </ul>
                    </div>

                    <div className="bg-slate-900/60 p-4 rounded-2xl border border-red-500/20">
                      <p className="text-[10px] font-black text-red-400 uppercase tracking-widest mb-1">Weak Concepts</p>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {mistakeAnalysis.conceptualWeaknesses?.map((w: string, i: number) => (
                          <span key={i} className="px-2 py-1 bg-red-500/10 text-red-300 rounded-md text-xs font-bold">{w}</span>
                        ))}
                      </div>
                    </div>

                    <div className="bg-green-500/10 p-4 rounded-2xl border border-green-500/20">
                      <p className="text-[10px] font-black text-green-400 uppercase tracking-widest mb-1">Recommended Fix</p>
                      <p className="text-sm text-green-100 leading-relaxed font-medium">"{mistakeAnalysis.retargetingStrategy}"</p>
                    </div>
                  </div>

                  <button
                    onClick={() => setMistakeAnalysis(null)}
                    className="mt-4 w-full py-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-black uppercase tracking-widest transition-colors"
                  >
                    Reset Analysis
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===== VOICE MODE VIEW (CHATGPT STYLE) =====
  // ===== VOICE MODE VIEW (STORY MODE STYLE) =====
  if (activeView === 'voice') {
    return (
      <div className="min-h-screen bg-slate-900 text-white p-8 overflow-y-auto custom-scrollbar">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => {
              stopVoice();
              setActiveView('dashboard');
              setVoiceScript(null);
              setVoiceTopic('');
              setIsVoiceChatActive(false);
              setVoiceChatHistory([]);
            }}
            className="mb-8 flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-bold uppercase tracking-widest text-[10px]"
          >
            ← Back to Hub
          </button>

          <div className="flex items-center gap-4 mb-10">
            <div className="p-4 bg-blue-500/20 rounded-2xl">
              <Mic className="w-10 h-10 text-blue-400" />
            </div>
            <div>
              <h2 className="text-4xl font-black tracking-tight">Voice Mode Learning</h2>
              <p className="text-slate-400 font-medium">Master concepts through interactive voice conversation</p>
            </div>
          </div>

          {/* Input Section (Story Mode Style) */}
          <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-[2.5rem] border border-slate-700 shadow-2xl mb-10 overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-3xl rounded-full translate-x-10 -translate-y-10"></div>

            <div className="flex items-center justify-between mb-4">
              <label className="block text-[10px] font-black text-blue-400 uppercase tracking-[0.2em]">What shall we discuss?</label>
              <button
                onClick={() => setIsVoiceChatActive(!isVoiceChatActive)}
                className={`flex items-center gap-2 px-3 py-1 rounded-full transition-all border ${isVoiceChatActive ? 'bg-blue-500/20 border-blue-500/50 text-blue-300' : 'bg-slate-700/50 border-slate-600 text-slate-400'}`}
              >
                <div className={`w-1.5 h-1.5 rounded-full ${isVoiceChatActive ? 'bg-blue-400 animate-pulse' : 'bg-slate-500'}`}></div>
                <span className="text-[9px] font-black uppercase tracking-widest">{isVoiceChatActive ? 'Chat Mode' : 'Lesson Mode'}</span>
              </button>
            </div>

            <div className="flex flex-col md:flex-row gap-4 relative z-10">
              <div className="relative flex-1">
                <MessageSquare className="absolute left-5 top-5 text-slate-500 w-5 h-5" />
                <input
                  type="text"
                  value={voiceTopic}
                  onChange={(e) => setVoiceTopic(e.target.value)}
                  placeholder={isVoiceChatActive ? "Ask me anything..." : "e.g. History of Rome, Quantum Mechanics"}
                  className="w-full bg-slate-900/50 border-2 border-slate-700 focus:border-blue-500 rounded-2xl pl-14 pr-6 py-4 outline-none transition-all text-white font-bold shadow-inner"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (isVoiceChatActive) handleVoiceChatInteraction(voiceTopic);
                      else handleVoiceLesson();
                    }
                  }}
                />
              </div>
              <button
                onClick={isVoiceChatActive ? () => handleVoiceChatInteraction(voiceTopic) : () => handleVoiceLesson()}
                disabled={loading || !voiceTopic.trim()}
                className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 disabled:from-slate-700 disabled:to-slate-800 rounded-2xl px-10 py-5 font-black transition-all active:scale-95 shadow-lg shadow-blue-900/40 flex items-center justify-center gap-3 whitespace-nowrap h-fit self-start md:self-auto"
              >
                {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : (
                  <>
                    <Zap className="w-5 h-5 text-blue-100 fill-blue-100" />
                    Ignite Lesson
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Active Voice Session Area */}
          {(voiceScript || voiceChatHistory.length > 0) && (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 space-y-8 pb-12">
              <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-[3rem] overflow-hidden border border-slate-700 shadow-2xl relative min-h-[500px] flex flex-col">

                {/* Visualizer Background */}
                <div className="absolute inset-0 bg-slate-900 z-0">
                  <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-500/10 blur-[100px] rounded-full transition-all duration-1000 ${isPlaying ? 'scale-110 opacity-60' : 'scale-100 opacity-30'}`}></div>
                </div>

                {/* Header within Visualizer */}
                <div className="relative z-10 p-6 flex justify-between items-start">
                  <div className="flex gap-3">
                    <div className="bg-slate-900/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/5">
                      <p className="text-xs font-black text-blue-300 uppercase tracking-widest flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${isListening ? 'bg-red-500 animate-pulse' : isPlaying ? 'bg-green-500 animate-pulse' : 'bg-blue-500'}`}></span>
                        {isListening ? "Listening..." : isPlaying ? "Speaking..." : "Idle"}
                      </p>
                    </div>
                    <button
                      onClick={() => setShowVoiceSettings(!showVoiceSettings)}
                      className={`px-4 py-2 rounded-full border border-white/5 text-[10px] font-black uppercase tracking-widest transition-all ${showVoiceSettings ? 'bg-blue-500 text-white' : 'bg-slate-900/40 text-slate-400 hover:text-white'}`}
                    >
                      <Settings className="w-3 h-3 inline mr-2" />
                      Settings
                    </button>
                    <button
                      onClick={() => setIsTranscriptOpen(!isTranscriptOpen)}
                      className={`px-4 py-2 rounded-full border border-white/5 text-[10px] font-black uppercase tracking-widest transition-all ${isTranscriptOpen ? 'bg-blue-500 text-white' : 'bg-slate-900/40 text-slate-400 hover:text-white'}`}
                    >
                      {isTranscriptOpen ? 'Close Transcript' : 'View Transcript'}
                    </button>
                  </div>
                  <button
                    onClick={stopVoice}
                    className="p-2 rounded-full bg-slate-800/50 hover:bg-slate-700 transition-colors text-slate-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Voice Settings Overlay */}
                {showVoiceSettings && (
                  <div className="absolute inset-x-6 top-24 z-50 bg-slate-900/95 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] p-8 shadow-2xl animate-in fade-in slide-in-from-top-4 duration-300">
                    <div className="flex justify-between items-center mb-8">
                      <h3 className="text-sm font-black uppercase tracking-[0.2em] text-blue-400">Voice Configuration</h3>
                      <button onClick={() => setShowVoiceSettings(false)} className="text-slate-500 hover:text-white">
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="space-y-8">
                      {/* Speed Control */}
                      <div className="space-y-4">
                        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-500">
                          <span>Playback Speed</span>
                          <span className="text-white">{voiceRate.toFixed(2)}x</span>
                        </div>
                        <input
                          type="range"
                          min="0.5"
                          max="1.5"
                          step="0.05"
                          value={voiceRate}
                          onChange={(e) => setVoiceRate(parseFloat(e.target.value))}
                          className="w-full accent-blue-500 bg-slate-800 h-1.5 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>

                      {/* Pitch Control */}
                      <div className="space-y-4">
                        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-500">
                          <span>Vocal Pitch</span>
                          <span className="text-white">{voicePitch.toFixed(2)}</span>
                        </div>
                        <input
                          type="range"
                          min="0.5"
                          max="1.5"
                          step="0.05"
                          value={voicePitch}
                          onChange={(e) => setVoicePitch(parseFloat(e.target.value))}
                          className="w-full accent-indigo-500 bg-slate-800 h-1.5 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>

                      {/* Voice Selection */}
                      <div className="space-y-4">
                        <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Voice Engine</div>
                        <select
                          value={selectedVoiceName}
                          onChange={(e) => setSelectedVoiceName(e.target.value)}
                          className="w-full bg-slate-900 border border-white/5 rounded-xl px-4 py-3 text-sm font-bold text-white outline-none focus:border-blue-500/50 transition-colors"
                        >
                          <option value="">Standard (Auto)</option>
                          {voices.filter(v => v.lang.startsWith('en')).map((v, i) => (
                            <option key={i} value={v.name}>{v.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Main Visualizer Content */}
                <div className="flex-1 relative z-10 flex flex-col items-center justify-center p-8 overflow-hidden">

                  {isTranscriptOpen ? (
                    <div className="w-full max-w-2xl h-96 overflow-y-auto custom-scrollbar-zinc bg-black/20 rounded-[2rem] p-8 border border-white/5 animate-in fade-in slide-in-from-top-4 duration-500">
                      {isVoiceChatActive ? (
                        <div className="space-y-6">
                          {voiceChatHistory.map((chat, i) => (
                            <div key={i} className={`flex flex-col ${chat.role === 'user' ? 'items-end' : 'items-start'}`}>
                              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-2">{chat.role}</p>
                              <div className={`p-4 rounded-2xl max-w-[80%] ${chat.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-slate-800 text-slate-200 rounded-tl-none border border-slate-700'}`}>
                                <p className="text-sm font-medium">{chat.content}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {voiceScript?.script.map((seg: any, i: number) => (
                            <div key={i} className={`p-6 rounded-3xl border transition-all ${activeSegmentIndex === i ? 'bg-blue-600/20 border-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.2)]' : 'bg-slate-900/40 border-slate-800 grayscale opacity-40'}`}>
                              <div className="flex items-center justify-between mb-3">
                                <span className="text-[8px] font-black uppercase tracking-[0.3em] text-blue-400">{seg.section}</span>
                                {activeSegmentIndex === i && <Zap className="w-3 h-3 text-yellow-400 fill-yellow-400 animate-pulse" />}
                              </div>
                              <p className="text-sm text-slate-200 leading-relaxed font-medium">{seg.text}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      {/* Avatar / Visualizer */}
                      <div className="relative mb-12">
                        <div className={`w-64 h-64 rounded-full flex items-center justify-center transition-all duration-700 animate-blob-organic ${isPlaying ? 'scale-110 shadow-[0_0_100px_rgba(59,130,246,0.3)]' : 'scale-100 shadow-none'}`}>
                          <div className={`absolute inset-0 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full blur-2xl transition-opacity duration-1000 ${isPlaying ? 'opacity-30 animate-pulse animate-energy-pulse' : 'opacity-10'}`}></div>

                          {/* Pulsing rings */}
                          {isPlaying && (
                            <>
                              <div className="absolute inset-0 border-2 border-blue-500/20 rounded-full animate-ping"></div>
                              <div className="absolute inset-4 border-2 border-indigo-400/10 rounded-full animate-ping [animation-delay:0.5s]"></div>
                            </>
                          )}

                          <div className="relative w-48 h-48 bg-slate-800/80 backdrop-blur-xl rounded-full border border-white/10 flex items-center justify-center overflow-hidden shadow-2xl">
                            {isPlaying ? (
                              <div className="flex gap-2 items-end h-24">
                                {[1, 2, 3, 4, 5, 6, 7].map(i => (
                                  <div
                                    key={i}
                                    className="w-2 bg-gradient-to-t from-blue-600 to-cyan-400 rounded-full transition-all duration-300 animate-bounce"
                                    style={{
                                      height: `${30 + Math.random() * 70}%`,
                                      animationDuration: `${0.4 + Math.random() * 0.6}s`,
                                      animationDelay: `${i * 0.1}s`
                                    }}
                                  ></div>
                                ))}
                              </div>
                            ) : (
                              <div className="flex flex-col items-center gap-4">
                                <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${isListening ? 'bg-red-500 shadow-[0_0_30px_rgba(239,68,68,0.5)]' : 'bg-slate-900 border border-white/5'}`}>
                                  <Mic className={`w-8 h-8 ${isListening ? 'text-white animate-pulse' : 'text-slate-500'}`} />
                                </div>
                                {isWaitingForInteraction && (
                                  <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest animate-pulse">Waiting for you...</p>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Text Area */}
                      <div className="w-full max-w-3xl text-center space-y-8 animate-in fade-in duration-1000">
                        {isVoiceChatActive ? (
                          <div className="h-48 flex flex-col items-center justify-center">
                            {voiceChatHistory.length > 0 ? (
                              <p className="text-2xl font-bold text-white leading-relaxed tracking-tight max-w-xl italic">
                                "{voiceChatHistory[voiceChatHistory.length - 1].content}"
                              </p>
                            ) : (
                              <p className="text-slate-500 font-bold uppercase tracking-widest">Ready to chat...</p>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <p className="text-3xl md:text-4xl font-black text-white leading-tight tracking-tighter">
                              {activeSegmentIndex !== -1 && voiceScript ? (
                                <span className="animate-in fade-in duration-500">"{voiceScript.script[activeSegmentIndex].text}"</span>
                              ) : "Initializing system..."}
                            </p>
                            {isWaitingForInteraction && voiceScript?.script[activeSegmentIndex]?.interactionPrompt && (
                              <div className="bg-blue-500/10 border border-blue-500/30 px-6 py-4 rounded-2xl inline-block animate-bounce mt-8">
                                <p className="text-sm font-black text-blue-300">
                                  {voiceScript.script[activeSegmentIndex].interactionPrompt}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </>
                  )}

                </div>

                {/* Footer Controls */}
                <div className="relative z-10 p-10 flex justify-center items-center gap-8 bg-slate-950/20 backdrop-blur-md border-t border-white/5">
                  <button
                    onClick={handleStartListening}
                    disabled={isPlaying && !isPaused}
                    className={`h-20 w-20 rounded-full flex items-center justify-center transition-all shadow-2xl ${isListening ? 'bg-red-500 text-white scale-110 shadow-red-900/40' : 'bg-slate-800 border-2 border-slate-700 text-slate-400 hover:border-blue-500 hover:text-blue-400'}`}
                  >
                    <Mic className="w-8 h-8" />
                  </button>

                  <div className="flex gap-4">
                    <button
                      onClick={handlePlayVoice}
                      className="h-16 w-16 rounded-full bg-blue-600 text-white flex items-center justify-center hover:bg-blue-500 transition-all shadow-xl shadow-blue-900/40"
                    >
                      {isPlaying && !isPaused ? <Pause className="w-6 h-6" /> : <PlayIcon className="w-6 h-6 fill-current" />}
                    </button>

                    {isWaitingForInteraction && (
                      <button
                        onClick={() => {
                          setIsWaitingForInteraction(false);
                          playSegment(activeSegmentIndex + 1, voiceScript.script);
                        }}
                        className="px-8 h-16 bg-green-600 hover:bg-green-500 text-white rounded-full font-black uppercase tracking-widest transition-all shadow-xl shadow-green-900/40 flex items-center gap-3 animate-in fade-in zoom-in"
                      >
                        <ChevronRight className="w-5 h-5" />
                        Next Concept
                      </button>
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ===== ANALYTICS VIEW =====
  if (activeView === 'analytics') {
    return (
      <div className="min-h-screen bg-slate-900 text-white p-8 overflow-y-auto custom-scrollbar">
        <div className="max-w-5xl mx-auto">
          <button
            onClick={() => setActiveView('dashboard')}
            className="mb-8 flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-bold uppercase tracking-widest text-[10px]"
          >
            ← Back to Hub
          </button>

          <div className="flex items-center gap-4 mb-10">
            <div className="p-4 bg-purple-500/20 rounded-2xl">
              <BarChart3 className="w-10 h-10 text-purple-400" />
            </div>
            <div>
              <h2 className="text-4xl font-black tracking-tight">Analytics Pro</h2>
              <p className="text-slate-400 font-medium">Deep insights into your learning biology</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
            {/* Concept Heatmap */}
            <div className="lg:col-span-2">
              <div className="bg-slate-800/40 border border-slate-700/50 rounded-[3rem] p-10 backdrop-blur-sm h-full shadow-2xl">
                <h3 className="text-[10px] font-black text-purple-400 uppercase tracking-[0.2em] mb-8 flex items-center gap-2">
                  <Gauge className="w-4 h-4" /> Mastery Heatmap
                </h3>
                <div className="space-y-6">
                  {analytics?.conceptMap && Object.keys(analytics.conceptMap).length > 0 ? (
                    Object.entries(analytics.conceptMap).map(([concept, data]: any, i) => (
                      <div key={i} className="group">
                        <div className="flex justify-between items-center mb-2">
                          <p className="text-lg font-black text-white tracking-tight group-hover:text-purple-400 transition-colors">{concept}</p>
                          <p className={`text-sm font-black ${data.mastery > 75 ? 'text-green-400' : data.mastery > 50 ? 'text-yellow-400' : 'text-rose-400'}`}>{data.mastery}%</p>
                        </div>
                        <div className="h-4 bg-slate-900/80 rounded-full overflow-hidden shadow-inner border border-slate-700/30 group-hover:border-purple-500/30 transition-all">
                          <div
                            className={`h-full transition-all duration-[1.5s] ease-out ${data.mastery > 75 ? 'bg-gradient-to-r from-green-500 to-emerald-600 shadow-[0_0_15px_rgba(34,197,94,0.4)]' :
                              data.mastery > 50 ? 'bg-gradient-to-r from-yellow-500 to-orange-600 shadow-[0_0_15px_rgba(234,179,8,0.4)]' :
                                'bg-gradient-to-r from-rose-500 to-red-600 shadow-[0_0_15px_rgba(244,63,94,0.4)]'
                              }`}
                            style={{ width: `${data.mastery}%` }}
                          />
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-24 flex flex-col items-center justify-center text-center">
                      <div className="w-24 h-24 bg-slate-900/50 rounded-[2rem] flex items-center justify-center mb-6 border border-slate-700/50 relative group">
                        <div className="absolute inset-0 bg-purple-500/10 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        <BarChart3 className="w-12 h-12 text-slate-600 group-hover:text-purple-400 transition-colors" />
                      </div>
                      <h4 className="text-2xl font-black text-white mb-2 tracking-tight">No Learning Data Yet</h4>
                      <p className="text-slate-500 max-w-sm mx-auto font-medium leading-relaxed">
                        Complete your first few quizzes or lessons to unlock your personalized mastery heatmap and AI insights.
                      </p>
                      <button
                        onClick={() => setActiveView('dashboard')}
                        className="mt-10 px-10 py-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-purple-500/50 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all active:scale-95 shadow-xl"
                      >
                        Start Your Journey
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Fast Stats */}
            <div className="space-y-6">
              <div className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border border-green-500/20 rounded-[2.5rem] p-8 group hover:border-green-500/40 transition-all">
                <h4 className="text-[10px] font-black text-green-400 uppercase tracking-[0.2em] mb-4">Strong Topic</h4>
                <p className="text-2xl font-black text-white tracking-tight group-hover:scale-[1.02] transition-transform origin-left">
                  {analytics?.strongAreas?.[0]?.concept || (analytics ? 'None Yet' : 'Calculating...')}
                </p>
                <p className="text-green-500/70 text-sm font-bold mt-1">
                  {analytics?.strongAreas?.[0] ? `Mastery: ${analytics.strongAreas[0].mastery}%` : 'Keep practicing!'}
                </p>
              </div>
              <div className="bg-gradient-to-br from-rose-500/10 to-red-500/10 border border-rose-500/20 rounded-[2.5rem] p-8 group hover:border-rose-500/40 transition-all">
                <h4 className="text-[10px] font-black text-rose-400 uppercase tracking-[0.2em] mb-4">Focus Required</h4>
                <p className="text-2xl font-black text-white tracking-tight group-hover:scale-[1.02] transition-transform origin-left">
                  {analytics?.weakAreas?.[0]?.concept || (analytics ? 'Crystal Clear' : 'Analyzing...')}
                </p>
                <p className="text-rose-500/70 text-sm font-bold mt-1">
                  {analytics?.weakAreas?.[0] ? 'Status: Needs Revision' : 'Solid understanding!'}
                </p>
              </div>
              <div className="bg-slate-800/40 border border-slate-700/50 rounded-[2.5rem] p-8 hover:border-slate-500/50 transition-all">
                <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4">Next Goal</h4>
                <p className="text-xl font-black text-white tracking-tight italic">
                  {analytics?.weakAreas?.[0] ? `Review ${analytics.weakAreas[0].concept}` : '"Complete Quiz #4"'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 p-10 rounded-[3rem] shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-5">
              <Lightbulb className="w-48 h-48 text-white" />
            </div>
            <h3 className="text-2xl font-black text-white mb-8 tracking-tight uppercase flex items-center gap-3 relative z-10">
              <div className="p-3 bg-yellow-500/20 rounded-2xl">
                <Lightbulb className="w-6 h-6 text-yellow-400" />
              </div>
              AI Performance Tips
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
              {[
                { icon: Clock, title: "Peak Learning", desc: "Your cognitive load capacity is highest at 10:00 AM. Study complex math then." },
                { icon: Flame, title: "Revision Streak", desc: "You are on a 5-day streak. Keep it up for 2 more days to earn 'Consistency' badge." },
                { icon: BookOpen, title: "Active Recall", desc: "You struggle with definitions. Try using Explain-it-Back for 5 minutes daily." },
                { icon: Zap, title: "Quick Gains", desc: "Mastering 'Cell Biology' will boost your overall mastery by 4.5%." }
              ].map((tip, i) => (
                <div key={i} className="flex gap-5 group">
                  <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center shrink-0 border border-slate-800 group-hover:border-yellow-500/50 transition-colors">
                    <tip.icon className="w-6 h-6 text-slate-400 group-hover:text-yellow-400 transition-colors" />
                  </div>
                  <div>
                    <p className="font-black text-white uppercase text-xs tracking-widest mb-1">{tip.title}</p>
                    <p className="text-slate-400 text-sm leading-relaxed">{tip.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===== REAL-LIFE MAPPER VIEW =====
  if (activeView === 'reallife') {
    return (
      <div className="min-h-screen bg-slate-900 text-white p-8 overflow-y-auto custom-scrollbar">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => setActiveView('dashboard')}
            className="mb-8 flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-bold uppercase tracking-widest text-[10px]"
          >
            ← Back to Hub
          </button>

          <div className="flex items-center gap-4 mb-10">
            <div className="p-4 bg-cyan-500/20 rounded-2xl">
              <Scroll className="w-10 h-10 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-4xl font-black tracking-tight">Real-Life Mapper</h2>
              <p className="text-slate-400 font-medium">Discover how abstract concepts apply to your daily world</p>
            </div>
          </div>

          {/* Input Section */}
          <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-[2.5rem] border border-slate-700 shadow-2xl mb-10 overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 blur-3xl rounded-full translate-x-10 -translate-y-10"></div>
            <label className="block text-[10px] font-black text-cyan-500 mb-4 uppercase tracking-[0.2em]">Which concept are you learning?</label>
            <div className="flex flex-col md:flex-row gap-4 relative z-10">
              <div className="relative flex-1">
                <BookOpen className="absolute left-5 top-5 text-slate-500 w-5 h-5" />
                <input
                  type="text"
                  value={conceptInput}
                  onChange={(e) => setConceptInput(e.target.value)}
                  placeholder="e.g. Gravity, Compound Interest, Capitalism"
                  className="w-full bg-slate-900/50 border-2 border-slate-700 focus:border-cyan-500 rounded-2xl pl-14 pr-6 py-4 outline-none transition-all text-white font-bold shadow-inner"
                />
              </div>
              <button
                onClick={() => mapToRealLife(conceptInput)}
                disabled={loading || !conceptInput.trim()}
                className="bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 disabled:from-slate-700 disabled:to-slate-800 rounded-2xl px-10 py-4 font-black transition-all active:scale-95 shadow-lg shadow-cyan-900/40 flex items-center justify-center gap-3"
              >
                {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : (
                  <>
                    <Zap className="w-5 h-5 text-cyan-200 fill-cyan-200" />
                    Map It!
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Results Area */}
          {realLifeMap ? (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 space-y-8 pb-12">
              <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-[3rem] overflow-hidden border border-slate-700 shadow-2xl">
                <div className="bg-gradient-to-r from-cyan-600 to-indigo-700 p-10 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 blur-3xl rounded-full translate-x-20 -translate-y-20"></div>
                  <h3 className="text-4xl font-black text-white mb-3 tracking-tighter relative z-10 uppercase">{realLifeMap.concept}</h3>
                  <p className="text-cyan-100 text-lg font-medium leading-relaxed relative z-10 max-w-2xl">{realLifeMap.simpleExplanation}</p>
                </div>

                <div className="p-10">
                  <div className="bg-slate-900/50 p-8 rounded-[2rem] border border-slate-700 mb-10 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                      <Lightbulb className="w-24 h-24 text-white" />
                    </div>
                    <p className="text-[10px] font-black text-cyan-400 uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
                      The Analogy
                    </p>
                    <p className="text-2xl font-black italic leading-tight text-white tracking-tight">"{realLifeMap.analogy}"</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
                    {realLifeMap.examples?.map((ex: any, i: number) => (
                      <div key={i} className="bg-slate-800/30 p-8 rounded-[2rem] border border-slate-700/50 hover:border-cyan-500/30 transition-all group">
                        <div className="w-10 h-10 bg-cyan-500/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                          <CheckCircle2 className="w-5 h-5 text-cyan-400" />
                        </div>
                        <h4 className="text-xl font-black text-white mb-3 tracking-tight">{ex.scenario}</h4>
                        <p className="text-slate-400 font-medium leading-relaxed mb-6">{ex.howItApplies}</p>
                        <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-700/50">
                          <p className="text-xs text-cyan-300 font-bold italic leading-relaxed">💡 {ex.engagement}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-gradient-to-br from-indigo-500/10 to-cyan-500/10 border-2 border-dashed border-cyan-500/20 p-10 rounded-[2.5rem] relative">
                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em] mb-4">Why This Matters</p>
                    <p className="text-xl text-white font-black leading-snug tracking-tight">{realLifeMap.lifeImpact}</p>
                  </div>
                </div>
              </div>
            </div>
          ) : !loading && (
            <div className="py-20 flex flex-col items-center justify-center text-center opacity-30 grayscale pointer-events-none">
              <Scroll className="w-20 h-20 mb-6 text-slate-500" />
              <h3 className="text-xl font-black text-slate-400">Map Ready</h3>
              <p className="text-sm font-medium text-slate-500">Enter a concept to get started</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activeView === 'code-assistant') {
    return (
      <div className="h-screen flex flex-col bg-slate-900 overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center gap-4 bg-slate-900/50 backdrop-blur-xl">
          <button
            onClick={() => setActiveView('dashboard')}
            className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-bold uppercase tracking-widest text-[10px]"
          >
            ← Back to Hub
          </button>
          <div className="h-4 w-px bg-slate-800"></div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-400 font-mono tracking-widest">Coding Intelligence Environment</p>
        </div>
        <div className="flex-1 overflow-hidden">
          <CodeAssistantContent />
        </div>
      </div>
    );
  }

  return null;
}

const Check = ({ className }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 20 20">
    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
  </svg>
);
