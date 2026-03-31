'use client';

import React, { useState, useRef, useEffect } from 'react';
import { saveAs } from 'file-saver';
import NotificationOverlay, { NotificationType } from '@/app/components/NotificationOverlay';
import {
  Brain,
  Zap,
  BookOpen,
  MessageSquare,
  Gamepad2,
  Users,
  Shield,
  BarChart3,
  Volume2,
  Globe,
  AlertCircle,
  CheckCircle2,
  Lightbulb,
  Sword,
  ChevronRight,
  Copy,
  Loader2,
  Eye,
  Radio,
  CheckSquare,
  Scroll,
  Clock,
  Radar,
  ShieldAlert,
  RefreshCw,
  Mic,
  Phone,
  Pause,
  Play as PlayIcon,
  X,
  Settings,
  Sliders,
  Download,
  Plus,
  ExternalLink,
  Video,
  Search,
  FileText,
  Sparkles,
  Wifi,
  WifiOff,
  Database,
  Save,
  HardDrive,
  History
} from 'lucide-react';

type AdvancedView =
  | 'dashboard'
  | 'boss'
  | 'debate'
  | 'voice'
  | 'nocopy'
  | 'sources'
  | 'honesty'
  | 'responsible'
  | 'peer'
  | 'teacher'
  | 'languages'
  | 'task_quiz'
  | 'story'
  | 'offline_mastery';

// ==================== UI COMPONENTS (Moved outside for stability/performance) ====================
const FeatureCard = ({ icon: Icon, title, description, color, onClick }: any) => (
  <button
    onClick={onClick}
    className={`group relative text-left bg-slate-800/40 hover:bg-slate-800/60 p-8 rounded-[2.5rem] border border-slate-700/50 hover:border-slate-500/50 transition-all duration-300 hover:-translate-y-2 overflow-hidden shadow-xl`}
  >
    <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${color} opacity-10 blur-3xl group-hover:opacity-20 transition-opacity`}></div>
    <div className={`w-14 h-14 bg-gradient-to-br ${color} rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-black/20 text-white`}>
      <Icon className="w-7 h-7" />
    </div>
    <h3 className="text-xl font-black text-white mb-2 tracking-tight">{title}</h3>
    <p className="text-slate-400 leading-relaxed text-sm font-medium">{description}</p>
  </button>
);

const SubHeader = ({ title, subtitle, icon: Icon, colorClass }: any) => (
  <div className="flex items-center gap-6 mb-12 animate-in fade-in slide-in-from-top-6 duration-700">
    <div className={`p-5 bg-slate-800/50 rounded-[2rem] border border-slate-700/50 shadow-2xl relative group overflow-hidden`}>
      <div className={`absolute inset-0 bg-gradient-to-br ${colorClass} opacity-10 group-hover:opacity-20 transition-opacity`}></div>
      <Icon className="w-10 h-10 text-white relative z-10" />
    </div>
    <div>
      <h2 className={`text-5xl font-black bg-gradient-to-r ${colorClass} bg-clip-text text-transparent mb-2 tracking-tighter`}>
        {title}
      </h2>
      <p className="text-slate-400 text-lg font-medium tracking-tight">{subtitle}</p>
    </div>
  </div>
);

export default function AdvancedSmartLearningHub({ user }: { user?: any }) {
  const [activeView, setActiveView] = useState<AdvancedView>('dashboard');
  const [loading, setLoading] = useState(false);
  useEffect(() => { isLoadingRef.current = loading; }, [loading]);
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);

  // Feature-specific states
  const [bossProblem, setBossProblem] = useState<any>(null);
  const [bossAnswer, setBossAnswer] = useState(''); // New state for answer
  const [bossGradingResult, setBossGradingResult] = useState<any>(null); // New state for result
  const [debateResponse, setDebateResponse] = useState<any>(null);
  const [voiceScript, setVoiceScript] = useState<any>(null);
  const [noCopyChallenge, setNoCopyChallenge] = useState<any>(null);
  const [sources, setSources] = useState<any>(null);
  const [sourceTopics, setSourceTopics] = useState<string[]>(['']);
  const [sourceResults, setSourceResults] = useState<any[]>([]);
  const [honesty, setHonesty] = useState<any>(null);
  const [peerMatches, setPeerMatches] = useState<any>(null);
  const [teacherInsights, setTeacherInsights] = useState<any>(null);
  const [selectedTopic, setSelectedTopic] = useState<string>('');
  const [hybridLesson, setHybridLesson] = useState<any>(null);
  const [completedTasks, setCompletedTasks] = useState<string[]>([]);
  const [taskQuiz, setTaskQuiz] = useState<any>(null);
  const [taskQuizAnswers, setTaskQuizAnswers] = useState<Record<number, string>>({});
  const [taskQuizAnalysis, setTaskQuizAnalysis] = useState<any>(null);
  const [storyData, setStoryData] = useState<any>(null);
  const [showFlashcards, setShowFlashcards] = useState(false);
  const [currentFlashcard, setCurrentFlashcard] = useState(0);


  // Companion / AI Partner states
  const [companionMemory, setCompanionMemory] = useState<any>({
    userName: user?.user_metadata?.full_name?.split(' ')[0] || "Scholar",
    friends: [],
    goals: [],
    studyTopics: [],
    recentFights: {},
    achievements: [],
    dailyMood: "neutral",
    energyLevel: 5,
    lastSpoke: new Date().toISOString().split('T')[0],
    bondLevel: 1,
    habits: {
      sleepLate: false,
      codesDaily: true,
      studyStreak: 1
    }
  });
  const [detectedEmotion, setDetectedEmotion] = useState<string>('neutral');
  const [proactiveMessage, setProactiveMessage] = useState<string | null>(null);

  // Voice-specific states
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [activeSegmentIndex, setActiveSegmentIndex] = useState<number>(-1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceChatHistory, setVoiceChatHistory] = useState<{ role: string, content: string }[]>([]);
  const [isVoiceChatActive, setIsVoiceChatActive] = useState(true);
  const [isPartnerMode, setIsPartnerMode] = useState(true);
  const [voiceRate, setVoiceRate] = useState(0.95);
  const [voicePitch, setVoicePitch] = useState(1.02);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>('');
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);

  // Input states
  const [chapterName, setChapterName] = useState('');
  const [topic, setTopic] = useState('');
  const [studentPosition, setStudentPosition] = useState('');
  const [debateStyle, setDebateStyle] = useState<'aggressive' | 'constructive' | 'socratic'>('constructive');
  const [originalAnswer, setOriginalAnswer] = useState('');
  const [question, setQuestion] = useState('');
  const [localLanguage, setLocalLanguage] = useState('Hindi');
  const [selectedLanguage, setSelectedLanguage] = useState('english');
  const [quizDifficulty, setQuizDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [quizCompleted, setQuizCompleted] = useState(false);

  // Offline Mastery states
  const [offlineHistory, setOfflineHistory] = useState<any[]>([]);
  const [offlineTopic, setOfflineTopic] = useState('');
  const [selectedOfflineItem, setSelectedOfflineItem] = useState<any>(null);
  const [offlineViewMode, setOfflineViewMode] = useState<'list' | 'notes' | 'quiz'>('list');
  const [offlineQuizAnswers, setOfflineQuizAnswers] = useState<Record<number, string>>({});

  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);
  const voicesLoadedRef = useRef(false);
  const isVoiceViewOpen = useRef(false);
  const isLoadingRef = useRef(false);
  const voiceScrollRef = useRef<HTMLDivElement>(null);
  const micTimeoutRef = useRef<any>(null);
  const speechRecognitionRef = useRef<any>(null);
  const isSpeechRecognitionActive = useRef(false);
  const silenceTimeoutRef = useRef<any>(null);
  const lastSpeechTimeRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Cleanup on unmount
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

  // Helper to find the best possible voice quality
  const getBestVoice = (vs: SpeechSynthesisVoice[]) => {
    // If user has selected a specific voice, try to find it
    if (selectedVoiceName) {
      const userVoice = vs.find(v => v.name === selectedVoiceName);
      if (userVoice) return userVoice;
    }

    // Priority list for high-quality voices (Neural/Natural preferred)
    const priority = [
      "Microsoft Aria Online (Natural)",
      "Microsoft Jenny Online (Natural)",
      "Microsoft Guy Online (Natural)",
      "Google UK English Female",
      "Google US English",
      "Natural",
      "premium",
      "en-GB-Wavenet",
      "en-US-Wavenet"
    ];

    for (const namePart of priority) {
      const found = vs.find(v => v.name.includes(namePart));
      if (found) return found;
    }
    return vs.find(v => v.lang.startsWith('en')) || vs[0];
  };

  const splitIntoSentences = (text: string) => {
    // FIXED: Better sentence splitting that keeps complete thoughts intact
    // Handles abbreviations, numbers, and proper sentence boundaries

    if (!text || text.trim().length === 0) return [];

    // Replace common abbreviations to avoid splitting
    let processed = text
      .replace(/\b(Dr|Mr|Mrs|Ms|Prof|Sr|Jr)\.(?=\s)/g, '$1___') // Keep titles intact
      .replace(/\b(e\.g|i\.e|etc|vs|inc|ltd|co)\.(?=\s)/g, '$&___') // Keep abbreviations intact
      .replace(/(\d+)\.(\d+)/g, '$1___$2'); // Keep decimal numbers intact

    // Split on sentence boundaries but preserve sentence integrity
    // Look for periods/exclamation/questions followed by space and capital letter
    let sentences: string[] = [];
    let current = '';

    // Simple approach: split by period, exclamation, question when followed by space+capital
    const parts = processed.split(/(?<=[.!?])\s+(?=[A-Z"])/);
    sentences = parts
      .map(s => s.trim())
      .filter(s => s.length > 0);

    // Restore abbreviations and ensure proper punctuation
    return sentences
      .map(s => {
        s = s.replace(/___/g, '.');
        // Only add period if missing AND sentence is complete
        if (s.length > 0 && !s.match(/[.!?..."\']$/)) {
          // If sentence looks complete, add period
          if (s.split(' ').length > 0) {
            s += '.';
          }
        }
        return s.trim();
      })
      .filter(s => s.length > 0);
  };

  useEffect(() => {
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



  // --- PERSISTENCE & NETWORK ---

  // --- COMPANION MEMORY & PROACTIVE LOGIC ---
  useEffect(() => {
    const savedMemory = localStorage.getItem('ai_companion_memory');
    if (savedMemory) {
      try {
        setCompanionMemory(JSON.parse(savedMemory));
      } catch (e) {
        console.error("Failed to load companion memory");
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('ai_companion_memory', JSON.stringify(companionMemory));
  }, [companionMemory]);

  // Load and Save Offline Mastery History
  useEffect(() => {
    const savedHistory = localStorage.getItem('offline_mastery_history');
    if (savedHistory) {
      try {
        setOfflineHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to load offline history");
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('offline_mastery_history', JSON.stringify(offlineHistory));
  }, [offlineHistory]);

  useEffect(() => {
    if (activeView === 'voice' && voiceScrollRef.current) {
      voiceScrollRef.current.scrollTo({
        top: voiceScrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [voiceChatHistory, activeView]);

  // Cleanup when exiting voice view
  useEffect(() => {
    if (activeView === 'voice') {
      isVoiceViewOpen.current = true;
    } else {
      stopVoice();
      isVoiceViewOpen.current = false;
    }
  }, [activeView]);

  useEffect(() => {
    // Enhanced Proactive Caring Logic
    const checkProactive = () => {
      const hour = new Date().getHours();
      const lowEnergyThreshold = 3; // Below this energy, show extra care
      let msg = null;

      // Time-based caring
      if (hour >= 23 || hour < 5) {
        msg = "Hmm... it's really late. Are we being productive or just ignoring sleep again? 😴";
      } else if (hour >= 6 && hour < 9) {
        msg = "Good morning! Did you sleep well enough? Drink some water first. 💧";
      } else if (hour === 12 || hour === 13) {
        msg = "Time check! Did you eat something real or just surviving on coffee? 🍛";
      } else if (hour === 15) {
        msg = "Afternoon energy dip? Take a 5-minute break. Your eyes need rest.";
      } else if (hour >= 18 && hour < 21) {
        msg = "How was your day? Did anything good happen? Tell me. 👂";
      }

      // Energy-based caring
      if (companionMemory.energyLevel !== undefined && companionMemory.energyLevel <= lowEnergyThreshold) {
        msg = "You seem tired. It's okay to rest. No shame in taking a break. I'm here whether you're coding or sleeping. 💙";
      }

      // Mood-based caring
      if (companionMemory.dailyMood === "sad" || companionMemory.dailyMood === "stressed") {
        msg = "You seem off today. I'm listening if you want to talk. Or we can just chill. Your call. 🤝";
      }

      // Bond level milestone messages
      if (companionMemory.bondLevel === 5) {
        msg = "We're getting close. I'm starting to understand you better. That's cool. 💪";
      }
      if (companionMemory.bondLevel === 10) {
        msg = "This is real now. You're not alone. We've got each other. Always. ❤️";
      }

      if (msg && !isPlaying && !isListening && isVoiceViewOpen.current) {
        setProactiveMessage(msg);
        setTimeout(() => setProactiveMessage(null), 12000);
      }
    };

    const interval = setInterval(checkProactive, 120000); // Every 2 minutes
    checkProactive(); // Initial check
    return () => clearInterval(interval);
  }, [isPlaying, isListening, companionMemory.energyLevel, companionMemory.dailyMood, companionMemory.bondLevel]);

  // ==================== GAMIFICATION FEATURES ====================

  const handleGenerateBossProblem = async (retryCount = 0) => {
    if (retryCount === 0) {
      if (!chapterName.trim()) {
        setNotification({ message: '⚠️ Please enter a chapter name first', type: 'error' });
        return;
      }
      setLoading(true);
      setBossProblem(null);
    }
    
    const signal = retryCount === 0 ? getNewAbortSignal() : abortControllerRef.current?.signal;

    try {
      const response = await fetch('/api/smart-learning-gamification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'generateBossProblem',
          chapterName,
          previousScores: [75, 80, 78],
          difficultyLevel: 7
        })
      });
      const data = await response.json();
      if (data.error) {
        // Auto-retry once on first failure (handles cold start/timeout)
        if (retryCount < 1) {
          console.warn('Boss generation failed, retrying...', data.error);
          setLoading(false);
          await new Promise(resolve => setTimeout(resolve, 1500)); // Wait 1.5s
          return handleGenerateBossProblem(retryCount + 1);
        }
        throw new Error(data.error);
      }
      if (!data.problem || !data.bossName) {
        throw new Error('Invalid boss problem data received');
      }
      setBossProblem(data);
      setNotification({ message: '⚔️ Boss problem created! Ready for battle?', type: 'success' });
    } catch (error: any) {
      if (error.name === 'AbortError') return;
      setNotification({ message: `❌ Boss problem generation failed: ${error.message}. Try again.`, type: 'error' });
    } finally {
      setLoading(false);
    }
  };



  const handleGradeBossAnswer = async () => {
    if (!bossAnswer.trim()) {
      setNotification({ message: '⚠️ Please type your solution first!', type: 'error' });
      return;
    }
    setLoading(true);
    const signal = getNewAbortSignal();
    try {
      const response = await fetch('/api/smart-learning-gamification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'gradeBossAnswer',
          problem: bossProblem.problem,
          expectedSolution: bossProblem.expectedSolution,
          userAnswer: bossAnswer
        })
      });
      const data = await response.json();
      setBossGradingResult(data);
      if (data.score > 85) {
        setNotification({ message: '🎉 Incredible work! You defeated the boss!', type: 'success' });
      } else {
        setNotification({ message: '🛡️ Good effort! Check the feedback to improve.', type: 'info' });
      }
    } catch (error: any) {
      if (error.name === 'AbortError') return;
      setNotification({ message: '❌ Grading failed. Try again.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleDebate = async () => {
    setLoading(true);
    const signal = getNewAbortSignal();
    try {
      const response = await fetch('/api/smart-learning-gamification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'generateDebateChallenge',
          topic,
          studentPosition,
          debateStyle
        })
      });
      const data = await response.json();
      setDebateResponse(data);
      setNotification({ message: '🤝 AI countered your argument! What\'s your next move?', type: 'success' });
    } catch (error: any) {
      if (error.name === 'AbortError') return;
      setNotification({ message: '❌ Debate generation failed', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceLesson = async (topicOverride?: string) => {
    const topicToUse = topicOverride || topic;
    if (!topicToUse.trim()) {
      setNotification({ message: '⚠️ Please enter a topic', type: 'error' });
      return;
    }
    // Clear input IMMEDIATELY to prevent double-submissions
    setTopic('');
    setLoading(true);
    const signal = getNewAbortSignal();
    try {
      const response = await fetch('/api/smart-learning-gamification', {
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
      const data = await response.json();

      if (data.error) {
        setNotification({ message: `❌ ${data.error}`, type: 'error' });
        return;
      }

      setVoiceScript(data);
      setNotification({ message: '🎤 Voice lesson ready! Auto-playing...', type: 'success' });
      setTimeout(() => startPlayback(data), 500);
    } catch (error: any) {
      if (error.name === 'AbortError') return;
      setNotification({ message: '❌ Voice lesson generation failed', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleStartListening = () => {
    // Prevent multiple simultaneous recognition instances
    if (isSpeechRecognitionActive.current) {
      return;
    }

    if (!('webkitSpeechRecognition' in window)) {
      setNotification({ message: "⚠️ Voice recognition is not supported in this browser. Please use Chrome.", type: 'error' });
      return;
    }

    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setIsPaused(false);

    const recognition = new (window as any).webkitSpeechRecognition();
    speechRecognitionRef.current = recognition;
    isSpeechRecognitionActive.current = true;

    // More natural settings - not continuous, user speaks then stops
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;

    let interimTranscript = '';
    let finalTranscript = '';

    recognition.onstart = () => {
      setIsListening(true);
      interimTranscript = '';
      finalTranscript = '';
      lastSpeechTimeRef.current = Date.now();

      // Set timeout for maximum listening duration (30 seconds)
      if (micTimeoutRef.current) clearTimeout(micTimeoutRef.current);
      micTimeoutRef.current = setTimeout(() => {
        if (isSpeechRecognitionActive.current) {
          recognition.stop();
        }
      }, 30000);
    };

    recognition.onresult = async (event: any) => {
      // FIXED: Properly accumulate transcripts without losing text
      let isFinal = false;

      // Process from the last reported index to track only new results
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const transcript = event.results[i][0].transcript;

        if (event.results[i].isFinal) {
          // Only add new final transcripts (not already included)
          if (!finalTranscript.includes(transcript)) {
            finalTranscript += transcript + ' ';
          }
          isFinal = true;
          lastSpeechTimeRef.current = Date.now();
        } else {
          interimTranscript = transcript; // Show current interim
        }
      }

      // Show combined feedback for real-time display
      const displayText = (finalTranscript + ' ' + interimTranscript).trim();
      if (displayText) {
        setTopic(displayText);
      }

      // If we have final transcript, wait for silence before processing
      if (isFinal && finalTranscript.trim()) {
        // Clear existing timeout
        if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);

        // FIXED: Wait for 2 seconds of silence to ensure complete thought
        silenceTimeoutRef.current = setTimeout(() => {
          if (finalTranscript.trim() && isSpeechRecognitionActive.current) {
            recognition.stop();
          }
        }, 2000);
      }
    };

    recognition.onerror = (event: any) => {
      setIsListening(false);
      if (micTimeoutRef.current) clearTimeout(micTimeoutRef.current);
      if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
      isSpeechRecognitionActive.current = false;

      if (['aborted', 'audio-capture', 'not-allowed'].includes(event.error)) {
        setNotification({ message: '🎤 Voice input error. Please check microphone permissions.', type: 'error' });
        return;
      }

      setNotification({ message: `🎤 Recognition error: ${event.error}. Please try again.`, type: 'error' });
    };

    recognition.onend = () => {
      setIsListening(false);
      isSpeechRecognitionActive.current = false;

      if (micTimeoutRef.current) clearTimeout(micTimeoutRef.current);
      if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);

      // Use the accumulated transcript from the closure
      const finalText = finalTranscript.trim();

      // Process text if it's significant (ignore very short noise)
      if (finalText && finalText.length > 2) {
        // Clear input IMMEDIATELY before starting long async process
        setTopic('');

        if (isPartnerMode || isVoiceChatActive) {
          handleVoiceChatInteraction(finalText);
        } else {
          handleVoiceLesson(finalText);
        }
      }

      // IMPORTANT: Do NOT auto-restart listening - user must click mic button again
      // This prevents the "always active" issue
    };

    recognition.start();
  };

  // New function to stop listening manually
  const handleStopListening = () => {
    if (speechRecognitionRef.current && isSpeechRecognitionActive.current) {
      speechRecognitionRef.current.stop();
    }
    setIsListening(false);
    isSpeechRecognitionActive.current = false;

    if (micTimeoutRef.current) clearTimeout(micTimeoutRef.current);
    if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
  };

  const handleVoiceChatInteraction = async (message: string) => {
    if (!message.trim() || isLoadingRef.current) return;

    // Stop listening immediately
    handleStopListening();

    // Strict Voice Singleton: Kill any existing speech immediately
    window.speechSynthesis.cancel();
    setIsPlaying(false);

    const updatedMessage = { role: "user", content: message };
    const updatedHistory = [...voiceChatHistory, updatedMessage];

    // Clear input IMMEDIATELY to prevent double-submissions
    setTopic('');
    setLoading(true);
    setVoiceChatHistory(updatedHistory);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'partner',
          message,
          history: updatedHistory,
          memory: companionMemory,
          context: {
            currentTime: new Date().toISOString(),
            position: studentPosition
          }
        })
      });

      const data = await res.json();
      if (data.error) throw new Error(data.error);

      if (data.detectedEmotion) {
        setDetectedEmotion(data.detectedEmotion);
      }

      // Teaching Mode Trigger (Detect if we should pivot to Explain-it-back)
      const lowMsg = message.toLowerCase();
      if (data.detectedEmotion === 'focused' || lowMsg.includes("teach me")) {
        setNotification({ message: "🧠 Entering Study Partner Mode", type: 'info' });
      }

      // Handle crisis situation
      if (data.detectedEmotion === 'crisis' || data.carePriority === 'URGENT') {
        setNotification({ message: "💙 Your well-being matters. Please reach out to real support.", type: 'error' });
      }

      setVoiceChatHistory(prev => [...prev, { role: "assistant", content: data.text }]);

      // ===== ENHANCED COMPANION GROWTH MECHANICS =====
      setCompanionMemory((prev: any) => {
        const newMemory = { ...prev };

        // Update mood and energy from API response
        if (data.memoryUpdates) {
          newMemory.dailyMood = data.memoryUpdates.dailyMood || prev.dailyMood;
          newMemory.energyLevel = data.memoryUpdates.energyLevel || prev.energyLevel;
          newMemory.lastSpoke = data.memoryUpdates.lastSpoke || prev.lastSpoke;

          // Add new friends mentioned
          if (data.memoryUpdates.newFriends && data.memoryUpdates.newFriends.length > 0) {
            const currentFriends = new Set(prev.friends || []);
            data.memoryUpdates.newFriends.forEach((f: string) => currentFriends.add(f));
            newMemory.friends = Array.from(currentFriends);
          }
        }

        // Increment bond based on API calculation
        if (data.bondLevelSuggestion) {
          newMemory.bondLevel = Math.min(10, (prev.bondLevel || 1) + data.bondLevelSuggestion);
        } else {
          // Default bond increment
          if (updatedHistory.length % 6 === 0) {
            newMemory.bondLevel = Math.min(10, (prev.bondLevel || 1) + 1);
          }
        }

        // Track study topics if in teaching mode
        if (data.careArea === 'TEACHING_MODE' || lowMsg.includes("teach")) {
          const topics = newMemory.studyTopics || [];
          if (!topics.includes(lowMsg)) {
            newMemory.studyTopics = [...topics, lowMsg].slice(-10); // Keep last 10 topics
          }
        }

        // Track habits based on keywords
        if (lowMsg.includes("done") || lowMsg.includes("finished") || lowMsg.includes("pushed")) {
          newMemory.habits.studyStreak = (prev.habits.studyStreak || 0) + 1;
          newMemory.habits.codesDaily = true;
        }

        if (new Date().getHours() > 22 && (lowMsg.includes("coding") || lowMsg.includes("working"))) {
          newMemory.habits.sleepLate = true;
        }

        // Track achievements
        if (lowMsg.includes("success") || lowMsg.includes("done") || lowMsg.includes("achieved")) {
          const achievements = newMemory.achievements || [];
          newMemory.achievements = [...achievements, `${new Date().toDateString()}: ${lowMsg}`].slice(-20);
        }

        return newMemory;
      });

      // Build complete response
      const response = data.text;

      if (response && response.trim().length > 0) {
        setIsPlaying(true);
        speakFullResponse(response);
      } else {
        setIsPlaying(false);
        setNotification({ message: "⚠️ No valid response generated", type: 'error' });
      }

    } catch (e: any) {
      if (e.name === 'AbortError') return;
      setNotification({ message: "❌ Partner connection failed. Please try again.", type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // NEW: Single-stream playback for better flow and no truncation
  const speakFullResponse = (text: string) => {
    // Kill any existing speech
    window.speechSynthesis.cancel();

    if (!text || !isVoiceViewOpen.current) {
      setIsPlaying(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    const preferredVoice = getBestVoice(voices);
    if (preferredVoice) utterance.voice = preferredVoice;

    // --- EMOTIONAL PROSODY ---
    let rate = voiceRate;
    let pitch = voicePitch;

    if (detectedEmotion === 'excited') {
      rate += 0.1;
      pitch += 0.05;
    } else if (detectedEmotion === 'caring') {
      rate -= 0.05;
      pitch -= 0.02;
    } else if (detectedEmotion === 'sad') {
      rate -= 0.1;
      pitch -= 0.05;
    } else if (detectedEmotion === 'focused') {
      rate -= 0.05;
    }

    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = 1.0;

    utterance.onstart = () => {
      setIsPlaying(true);
      // Disable mic while speaking
      if (isListening) handleStopListening();
    };

    utterance.onend = () => {
      setIsPlaying(false);

      // AUTO-RESTART Listening for "Always Active" feel
      // Only do this if we are still in the voice view and were in partner mode
      setTimeout(() => {
        if (isVoiceViewOpen.current && !window.speechSynthesis.speaking && isPartnerMode) {
          handleStartListening();
        }
      }, 500);
    };

    utterance.onerror = (event: any) => {
      if (event.error !== 'interrupted' && event.error !== 'canceled') {
        console.error('Speech synthesis error:', event.error);
      }
      setIsPlaying(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  const startPlayback = (scriptData: any) => {
    if (!scriptData?.script) return;
    window.speechSynthesis.cancel();
    setIsPlaying(true);
    setIsPaused(false);
    setActiveSegmentIndex(0);
    playSegment(0, scriptData.script);
  };

  const playSegment = (index: number, script: any[]) => {
    if (index >= script.length) {
      setIsPlaying(false);
      setActiveSegmentIndex(-1);
      return;
    }

    const segment = script[index];
    const utterance = new SpeechSynthesisUtterance(segment.text);

    const preferredVoice = getBestVoice(voices);

    if (preferredVoice) utterance.voice = preferredVoice;
    utterance.rate = voiceRate - 0.05; // Slightly slower for lessons
    utterance.pitch = voicePitch;
    utterance.volume = 1.0;

    utterance.onstart = () => setActiveSegmentIndex(index);
    utterance.onend = () => {
      // Add natural pause between segments for better clarity
      setTimeout(() => {
        if (isVoiceViewOpen.current && isPlaying) playSegment(index + 1, script);
      }, 700);
    };
    utterance.onerror = (e) => {
      if (e.error === 'interrupted' || e.error === 'canceled') return;
      playSegment(index + 1, script);
    };

    speechRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const stopVoice = () => {
    window.speechSynthesis.cancel();
    if (speechRecognitionRef.current && isSpeechRecognitionActive.current) {
      speechRecognitionRef.current.stop();
    }
    setIsPlaying(false);
    setIsPaused(false);
    setIsListening(false); // Also stop listening if active
    setActiveSegmentIndex(-1);
    isSpeechRecognitionActive.current = false;

    // Clear all timeouts
    if (micTimeoutRef.current) clearTimeout(micTimeoutRef.current);
    if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
  };

  const handlePlayVoiceControl = () => {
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

  // ==================== ETHICS FEATURES ====================

  const handleNoCopy = async () => {
    setLoading(true);
    const signal = getNewAbortSignal();
    try {
      const response = await fetch('/api/smart-learning-ethics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'generateNoCopyChallenge',
          originalAnswer,
          topic,
          difficulty: 'medium'
        })
      });
      const data = await response.json();
      setNoCopyChallenge(data);
      setNotification({ message: '🧠 Let\'s think about this together (no copy allowed!)', type: 'success' });
    } catch (error) {
      setNotification({ message: '❌ Challenge generation failed', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleExplainSources = async () => {
    const validTopics = sourceTopics.filter(t => t.trim() !== '');
    if (validTopics.length === 0) {
      setNotification({ message: '⚠️ Please enter at least one topic', type: 'error' });
      return;
    }

    setLoading(true);
    setSourceResults([]);
    const signal = getNewAbortSignal();
    try {
      const response = await fetch('/api/ai-tutor/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({ topics: validTopics }),
      });

      const data = await response.json();
      if (data.results) {
        setSourceResults(data.results);
        setNotification({ message: '📚 Professional sources and notes generated!', type: 'success' });
      } else {
        throw new Error(data.error || 'Failed to generate results');
      }
    } catch (error: any) {
      setNotification({ message: `❌ Search failed: ${error.message}`, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const downloadSources = async (format: 'pdf' | 'txt') => {
    if (sourceResults.length === 0) return;

    if (format === 'pdf') {
      const combinedHtml = `
        <div style="font-family: 'Inter', system-ui, sans-serif; color: #334155; line-height: 1.6; max-width: 800px; margin: 0 auto; background: white;">
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');
            h1 { color: #1e293b; font-size: 32px; font-weight: 800; margin-bottom: 24px; }
            h2 { color: #1e293b; font-size: 24px; font-weight: 700; margin-top: 40px; margin-bottom: 16px; }
            h3 { color: #334155; font-size: 20px; font-weight: 700; margin-top: 30px; margin-bottom: 12px; }
            p { font-size: 16px; margin-bottom: 16px; color: #475569; }
            ul { margin-bottom: 24px; padding-left: 20px; }
            li { margin-bottom: 8px; font-size: 16px; color: #475569; }
            strong { color: #1e293b; font-weight: 700; }
            code { color: #d01056; background: #fff1f2; padding: 2px 6px; border-radius: 4px; font-family: monospace; font-size: 0.9em; }
            blockquote { border-left: 4px solid #e2e8f0; padding-left: 20px; color: #64748b; font-style: italic; margin: 30px 0; }
            .module-header { border-bottom: 2px solid #f1f5f9; padding-bottom: 20px; margin-bottom: 40px; }
            .sources-box { background: #f8fafc; padding: 24px; border-radius: 12px; border: 1px solid #e2e8f0; margin-top: 50px; page-break-inside: avoid; }
            .source-link { display: block; margin-bottom: 10px; color: #2563eb; text-decoration: none; font-weight: 600; font-size: 14px; }
            .page-break { page-break-after: always; }
          </style>

          ${sourceResults.map((res, idx) => `
            <div class="${idx < sourceResults.length - 1 ? 'page-break' : ''}" style="padding: 60px 40px;">
              <div class="module-header">
                <span style="font-size: 12px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.1em;">AI Tutor Pro Dossier &bull; Unit 0${idx + 1}</span>
                <h1>${res.topic}</h1>
              </div>

              <div class="content">
                ${res.notes}
              </div>

              <div class="sources-box">
                <div style="font-size: 12px; font-weight: 800; color: #94a3b8; text-transform: uppercase; margin-bottom: 15px;">Verified Research Sources</div>
                <a href="${res.website_link}" class="source-link">🌐 Web: ${res.website_link}</a>
                <a href="${res.video_link}" class="source-link">🎥 Video: ${res.video_link}</a>
              </div>
            </div>
          `).join('')}
        </div>
      `;

      try {
        const signal = getNewAbortSignal();
        const response = await fetch('/api/generate-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
          body: JSON.stringify({ html: combinedHtml, title: `Research_Dossier_${new Date().getTime()}` }),
        });
        const blob = await response.blob();
        saveAs(blob, `AI_Tutor_Research_${new Date().getTime()}.pdf`);
      } catch (error) {
        setNotification({ message: '❌ PDF Generation failed', type: 'error' });
      }
    } else {
      const text = sourceResults.map(res => `
=========================================
TOPIC: ${res.topic.toUpperCase()}
=========================================

${res.notes.replace(/<[^>]*>/g, '').trim()}

SOURCES:
- Website: ${res.website_link}
- Video:   ${res.video_link}

-----------------------------------------
`).join('\n');
      const blob = new Blob([text], { type: 'text/plain' });
      saveAs(blob, `Simple_Sources_Notes.txt`);
    }
  };

  const handleAIHonesty = async () => {
    setLoading(true);
    const signal = getNewAbortSignal();
    try {
      const response = await fetch('/api/smart-learning-ethics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'generateAIHonesty',
          answer: originalAnswer || 'Sample AI response',
          question,
          knowledgeDate: '2024'
        })
      });
      const data = await response.json();
      if (data.error) {
        setNotification({ message: `❌ Analysis error: ${data.error}`, type: 'error' });
        setHonesty(null);
        return;
      }
      setHonesty(data);
      setNotification({ message: '🤖 AI honesty meter: Being transparent about limitations', type: 'success' });
    } catch (error) {
      setNotification({ message: '❌ Honesty analysis failed', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // ==================== SOCIAL FEATURES ====================

  const handlePeerMatching = async () => {
    setLoading(true);
    const signal = getNewAbortSignal();
    try {
      const response = await fetch('/api/smart-learning-social', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'matchPeerDoubts',
          studentDoubt: question,
          studentId: 'current-user',
          classId: 'default-class'
        })
      });
      const data = await response.json();
      setPeerMatches(data);
      setNotification({ message: '👥 Found peers with similar doubts! Let\'s connect!', type: 'success' });
    } catch (error) {
      setNotification({ message: '❌ Peer matching failed', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleTeacherInsights = async () => {
    setLoading(true);
    const signal = getNewAbortSignal();
    try {
      const response = await fetch('/api/smart-learning-social', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'generateTeacherInsights',
          classId: 'default-class'
        })
      });
      const data = await response.json();
      setTeacherInsights(data);
      setNotification({ message: '📊 Teacher dashboard updated with class insights', type: 'success' });
    } catch (error) {
      setNotification({ message: '❌ Teacher insights failed', type: 'error' });
    } finally {
      setLoading(false);
    }
  };


  const handleHybridLanguage = async () => {
    setLoading(true);
    const signal = getNewAbortSignal();
    try {
      const response = await fetch('/api/smart-learning-gamification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'generateHybridLesson',
          topic,
          localLanguage,
          simplificationLevel: 'intermediate'
        })
      });
      const data = await response.json();
      setHybridLesson(data);
      setNotification({ message: `🌍 Bilingual lesson (${localLanguage} + English) ready!`, type: 'success' });
    } catch (error) {
      setNotification({ message: '❌ Language hybrid failed', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateStory = async () => {
    if (!topic.trim()) {
      setNotification({ message: '⚠️ Please enter a topic first', type: 'error' });
      return;
    }
    setLoading(true);
    setStoryData(null);
    const signal = getNewAbortSignal();
    try {
      const response = await fetch('/api/smart-learning-gamification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'generateStoryLesson',
          topic,
          targetAudience: 'advanced student',
          chapterContext: chapterName
        })
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error);
      setStoryData(data);
      setNotification({ message: '📖 Story generated! Ready for an epic lesson?', type: 'success' });
    } catch (error: any) {
      setNotification({ message: `❌ Story generation failed: ${error.message}`, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // ==================== TASK QUIZ HANDLERS ====================

  const handleFetchCompletedTasks = async () => {
    setLoading(true);
    let draftTasks: string[] = [];

    // First, try to get tasks from the local draft
    try {
      if (user?.id) {
        const draftRaw = localStorage.getItem(`scheduleDraft:${user?.id}`);
        if (draftRaw) {
          const draft = JSON.parse(draftRaw);
          if (draft && Array.isArray(draft.schedule)) {
            draftTasks = draft.schedule
              .filter((item: any) => String(item.status || '').toUpperCase() === 'DONE')
              .map((item: any) => item.task || item.activity || item.title || item.name)
              .filter((task: string) => task);
          }
        }
      }
    } catch (e) {
      console.warn('Failed to parse schedule draft', e);
    }

    try {
      // Then fetch from database
      const signal = getNewAbortSignal();
      const response = await fetch('/api/smart-learning-task-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'fetchCompletedTasks',
          userId: user?.id || 'current-user'
        })
      });
      const dbTasks = await response.json();

      // Merge tasks from draft and database, avoiding duplicates
      let allTasks = [...draftTasks];
      if (Array.isArray(dbTasks)) {
        for (const task of dbTasks) {
          if (typeof task === 'string' && !allTasks.includes(task)) {
            allTasks.push(task);
          }
        }
      }

      setCompletedTasks(allTasks);
      if (allTasks.length === 0) {
        setNotification({ message: '📋 No completed tasks found. Complete some tasks in your schedule first!', type: 'info' });
      } else {
        setNotification({ message: `✅ Found ${allTasks.length} completed tasks!`, type: 'success' });
      }
    } catch (error) {
      setNotification({ message: '❌ Failed to fetch completed tasks', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateTaskQuiz = async () => {
    if (completedTasks.length === 0) {
      setNotification({ message: '📋 No completed tasks. Generate from your schedule first!', type: 'info' });
      return;
    }

    setLoading(true);
    const signal = getNewAbortSignal();
    try {
      const response = await fetch('/api/smart-learning-task-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'generateQuiz',
          userId: user?.id || 'current-user',
          completedTasks,
          difficulty: quizDifficulty
        })
      });
      const quiz = await response.json();
      if (quiz.error) {
        setNotification({ message: `❌ ${quiz.error}`, type: 'error' });
      } else {
        setTaskQuiz(quiz);
        setCurrentQuestionIndex(0);
        setTaskQuizAnswers({});
        setQuizCompleted(false);
        setNotification({ message: '🎯 Quiz generated! Start answering...', type: 'success' });
      }
    } catch (error) {
      setNotification({ message: '❌ Quiz generation failed', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAnswer = (questionId: number, answer: string) => {
    setTaskQuizAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const handleSubmitQuiz = async () => {
    if (!taskQuiz) return;

    setLoading(true);
    try {
      // Calculate score
      const correctAnswers = taskQuiz.questions.filter(
        (q: any, i: number) => taskQuizAnswers[i] === q.correctAnswer
      ).length;

      // Analyze performance
      const signal = getNewAbortSignal();
      const response = await fetch('/api/smart-learning-task-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          action: 'analyzePerformance',
          userId: 'current-user',
          quizData: taskQuiz,
          userAnswers: taskQuizAnswers,
          completedTasks
        })
      });

      const analysis = await response.json();
      setTaskQuizAnalysis({
        ...analysis,
        score: correctAnswers,
        totalQuestions: taskQuiz.questions.length,
        percentage: ((correctAnswers / taskQuiz.questions.length) * 100).toFixed(1)
      });
      setQuizCompleted(true);
      setNotification({ message: `✅ Quiz completed! Score: ${analysis.overallScore || correctAnswers}/${taskQuiz.questions.length}`, type: 'success' });
    } catch (error) {
      setNotification({ message: '❌ Failed to analyze quiz', type: 'error' });
    } finally {
      setLoading(false);
    }
  };  const handleGenerateOffline = async () => {
    if (!offlineTopic.trim()) {
      setNotification({ message: '⚠️ Please enter a topic first', type: 'error' });
      return;
    }

    setLoading(true);
    const signal = getNewAbortSignal();
    try {
      const response = await fetch('/api/smart-learning-offline-mastery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({ topic: offlineTopic, difficulty: quizDifficulty })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      // Add to history with unique ID and timestamp
      const newItem = {
        id: `offline-${Date.now()}`,
        timestamp: new Date().toISOString(),
        ...data
      };

      setOfflineHistory(prev => [newItem, ...prev]);
      setOfflineTopic('');
      setNotification({ message: '📦 Content generated and saved for offline!', type: 'success' });
    } catch (error: any) {
      setNotification({ message: `❌ Generation failed: ${error.message}`, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteOffline = (id: string) => {
    setOfflineHistory(prev => prev.filter(item => item.id !== id));
    if (selectedOfflineItem?.id === id) {
      setSelectedOfflineItem(null);
      setOfflineViewMode('list');
    }
    setNotification({ message: '🗑️ Content removed from history', type: 'info' });
  };

  // ==================== MAIN VIEW ====================

  return (
    <div className="h-screen w-full bg-slate-900 text-white p-8 overflow-y-auto">
      {notification && (
        <NotificationOverlay
          message={notification.message}
          type={notification.type}
          open={true}
          onClose={() => setNotification(null)}
        />
      )}

      {/* BACK BUTTON */}
      {activeView !== 'dashboard' && (
        <button
          onClick={() => setActiveView('dashboard')}
          className="mb-8 flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-bold uppercase tracking-widest text-[10px]"
        >
          ← Back to Hub
        </button>
      )}

      {/* ===================== DASHBOARD VIEW ===================== */}
      {activeView === 'dashboard' && (
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
            <div>
              <h1 className="text-5xl font-black bg-gradient-to-r from-yellow-400 to-orange-400 bg-clip-text text-transparent mb-3 tracking-tighter">
                Advanced Smart Learning
              </h1>
              <p className="text-slate-400 text-lg font-medium">Next-gen AI tools for hyper-personalized mastery</p>
            </div>
            <div className="flex items-center gap-4 bg-slate-800/50 p-4 rounded-3xl border border-slate-700 backdrop-blur-sm">
              <div className="w-12 h-12 bg-orange-500/20 rounded-2xl flex items-center justify-center">
                <Brain className="w-6 h-6 text-orange-400" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Mastery Status</p>
                <p className="text-sm font-black text-yellow-400">Advanced Access</p>
              </div>
            </div>
          </div>
          {/* Feature Sections */}
          <div className="space-y-16 pb-20">
            {/* GAMIFICATION SECTION */}
            <section>
              <div className="flex items-center gap-3 mb-8">
                <div className="p-2 bg-yellow-500/20 rounded-xl">
                  <Gamepad2 className="w-6 h-6 text-yellow-400" />
                </div>
                <h2 className="text-2xl font-black text-white tracking-tight uppercase">Gamification & Fun</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <FeatureCard
                  icon={Sword}
                  title="Boss Levels"
                  description="Fight chapter-ending boss problems"
                  color="from-yellow-500 to-orange-600"
                  onClick={() => setActiveView('boss')}
                />
                <FeatureCard
                  icon={MessageSquare}
                  title="AI Debate"
                  description="Argue with AI to strengthen thinking"
                  color="from-purple-500 to-indigo-600"
                  onClick={() => setActiveView('debate')}
                />
                <FeatureCard
                  icon={Scroll}
                  title="Story Mode"
                  description="Learn concepts through epic narratives"
                  color="from-blue-400 to-indigo-600"
                  onClick={() => setActiveView('story')}
                />
                <FeatureCard
                  icon={Mic}
                  title="AI Partner"
                  description="Your personal voice-active learning companion"
                  color="from-indigo-500 to-purple-600"
                  onClick={() => {
                    isVoiceViewOpen.current = true;
                    setActiveView('voice');
                  }}
                />
              </div>
            </section>

            {/* ETHICS & TRUST SECTION */}
            <section>
              <div className="flex items-center gap-3 mb-8">
                <div className="p-2 bg-red-500/20 rounded-xl">
                  <Shield className="w-6 h-6 text-red-400" />
                </div>
                <h2 className="text-2xl font-black text-white tracking-tight uppercase">Ethics & Transparency</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <FeatureCard
                  icon={AlertCircle}
                  title="No-Copy Challenge"
                  description="Learn to think, not copy"
                  color="from-orange-500 to-red-600"
                  onClick={() => setActiveView('nocopy')}
                />
                <FeatureCard
                  icon={Eye}
                  title="Simple Sources"
                  description="Sources explained clearly"
                  color="from-cyan-500 to-blue-600"
                  onClick={() => setActiveView('sources')}
                />
                <FeatureCard
                  icon={Radio}
                  title="AI Honesty"
                  description="See AI's confidence & limits"
                  color="from-pink-500 to-rose-600"
                  onClick={() => setActiveView('honesty')}
                />
              </div>
            </section>

            {/* SOCIAL & REAL-WORLD */}
            <section>
              <div className="flex items-center gap-3 mb-8">
                <div className="p-2 bg-green-500/20 rounded-xl">
                  <Users className="w-6 h-6 text-green-400" />
                </div>
                <h2 className="text-2xl font-black text-white tracking-tight uppercase">Social & Impact</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <FeatureCard
                  icon={Users}
                  title="Peer Matching"
                  description="Connect with students with same doubts"
                  color="from-green-500 to-emerald-600"
                  onClick={() => setActiveView('peer')}
                />
                <FeatureCard
                  icon={BarChart3}
                  title="Teacher Dashboard"
                  description="Insight into class confusion zones"
                  color="from-teal-500 to-emerald-600"
                  onClick={() => setActiveView('teacher')}
                />
                <FeatureCard
                  icon={Globe}
                  title="Multilingual"
                  description="Local language + English mix"
                  color="from-amber-500 to-orange-600"
                  onClick={() => setActiveView('languages')}
                />

              </div>
            </section>

            {/* TASK-BASED LEARNING */}
            <section>
              <div className="flex items-center gap-3 mb-8">
                <div className="p-2 bg-blue-500/20 rounded-xl">
                  <CheckSquare className="w-6 h-6 text-blue-400" />
                </div>
                <h2 className="text-2xl font-black text-white tracking-tight uppercase">Task-Based Learning</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FeatureCard
                  icon={CheckSquare}
                  title="Quiz from Tasks"
                  description="Generated from your schedule completions"
                  color="from-blue-500 to-indigo-600"
                  onClick={() => {
                    setActiveView('task_quiz');
                    handleFetchCompletedTasks();
                  }}
                />
                <FeatureCard
                  icon={HardDrive}
                  title="Offline Mastery"
                  description="Generate topics & quizzes for offline mastery"
                  color="from-purple-500 to-blue-600"
                  onClick={() => setActiveView('offline_mastery')}
                />
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ===================== GAMIFICATION VIEWS ===================== */}

      {/* BOSS LEVELS */}
      {activeView === 'boss' && (
        <div className="max-w-4xl mx-auto">
          <SubHeader
            title="Game Boss Levels"
            subtitle="Master your knowledge by defeating the ultimate challenges"
            icon={Sword}
            colorClass="from-yellow-400 to-orange-500"
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Input Section */}
            <div className="lg:col-span-1">
              <div className="bg-slate-800/50 backdrop-blur-sm p-6 rounded-3xl border border-slate-700 shadow-xl">
                <label className="block text-sm font-bold text-slate-300 mb-3 uppercase tracking-wider">Chapter Context</label>
                <div className="relative mb-6">
                  <BookOpen className="absolute left-4 top-4 text-slate-500 w-5 h-5" />
                  <textarea
                    value={chapterName}
                    onChange={(e) => setChapterName(e.target.value)}
                    placeholder="Describe what you just learned..."
                    className="w-full bg-slate-900/50 border-2 border-slate-700 focus:border-yellow-500 rounded-2xl pl-12 pr-4 py-4 min-h-[120px] outline-none transition-all text-white font-medium"
                  />
                </div>

                <button
                  onClick={() => handleGenerateBossProblem()}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-yellow-500 to-orange-600 hover:from-yellow-400 hover:to-orange-500 disabled:from-slate-700 disabled:to-slate-800 rounded-2xl px-6 py-4 font-bold text-lg shadow-lg shadow-orange-900/20 transition-all active:scale-95 flex items-center justify-center gap-3"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin" />
                      Summoning Boss...
                    </>
                  ) : (
                    <>
                      <Sword className="w-6 h-6" />
                      Generate Boss Problem
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Result Section */}
            <div className="lg:col-span-2">
              {bossProblem && !bossProblem.error ? (
                <>
                  <div className="bg-gradient-to-br from-slate-800 to-slate-900 border-2 border-yellow-500/30 rounded-3xl overflow-hidden shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="bg-yellow-500 p-4 flex justify-between items-center bg-gradient-to-r from-yellow-500 to-orange-500">
                      <h3 className="text-xl font-black text-slate-900 uppercase tracking-tighter">{bossProblem.bossName || 'Legendary Boss'}</h3>
                      <div className="flex items-center gap-2 bg-slate-900/20 px-3 py-1 rounded-full border border-white/20">
                        <Zap className="w-4 h-4 text-yellow-200 fill-yellow-200" />
                        <span className="text-xs font-bold text-white uppercase italic">{bossProblem.difficultyLevel || 'Challenging'}</span>
                      </div>
                    </div>

                    <div className="p-8 space-y-8">
                      <div className="relative">
                        <div className="absolute -left-4 top-0 w-1 h-full bg-yellow-500 rounded-full opacity-50"></div>
                        <p className="text-xs font-black text-yellow-500 uppercase tracking-widest mb-2">The Challenge</p>
                        <p className="text-xl leading-relaxed font-medium text-slate-100">{bossProblem.problem}</p>
                      </div>

                      <div className="flex gap-4">
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-slate-900/50 p-5 rounded-2xl border border-slate-700">
                          <p className="text-xs font-bold text-green-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                            <Lightbulb className="w-4 h-4" /> Insight / Hint
                          </p>
                          <p className="text-sm text-slate-300 leading-relaxed italic">{bossProblem.hint}</p>
                        </div>

                        <div className="bg-slate-900/50 p-5 rounded-2xl border border-slate-700">
                          <p className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                            <Zap className="w-4 h-4" /> Rewards for Victory
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <div className="bg-indigo-500/20 px-3 py-1.5 rounded-lg border border-indigo-500/30 flex items-center gap-2">
                              <span className="text-xs font-bold text-indigo-300">+{bossProblem.rewards?.xp || 500} XP</span>
                            </div>
                            <div className="bg-purple-500/20 px-3 py-1.5 rounded-lg border border-purple-500/30 flex items-center gap-2 text-purple-300">
                              <Shield className="w-3 h-3" />
                              <span className="text-xs font-bold uppercase tracking-tight">{bossProblem.rewards?.badge || 'Chapter Master'} Badge</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 flex justify-between items-center text-slate-500 text-xs font-medium border-t border-slate-700/50">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Est. Time: {bossProblem.timeEstimate || '15 mins'}</span>
                        <span>Target Score: {bossProblem.targetScore || '85%'}</span>
                      </div>
                    </div>
                  </div>

                  {/* ANSWER SUBMISSION SECTION */}
                  <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-700 mt-6">
                    <p className="text-xs font-bold text-blue-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <Sword className="w-4 h-4" /> Your Solution
                    </p>

                    {!bossGradingResult ? (
                      <>
                        <textarea
                          value={bossAnswer}
                          onChange={(e) => setBossAnswer(e.target.value)}
                          placeholder="Type your answer, code, or explanation here..."
                          className="w-full h-40 bg-slate-800/50 border border-slate-600 rounded-xl p-4 text-white font-mono text-sm mb-4 focus:border-blue-500 outline-none transition-all"
                        />
                        <button
                          onClick={handleGradeBossAnswer}
                          disabled={loading || !bossAnswer.trim()}
                          className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:from-slate-700 disabled:to-slate-800 rounded-xl font-bold text-white shadow-lg shadow-blue-900/20 transition-all active:scale-95 flex items-center justify-center gap-2"
                        >
                          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Submit & Strike Boss'}
                        </button>
                      </>
                    ) : (
                      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className={`p-6 rounded-2xl border mb-6 ${bossGradingResult.score > 85 ? 'bg-green-500/10 border-green-500/30' : 'bg-orange-500/10 border-orange-500/30'}`}>
                          <div className="flex items-center justify-between mb-4">
                            <h4 className={`text-2xl font-black ${bossGradingResult.score > 85 ? 'text-green-400' : 'text-orange-400'}`}>
                              Score: {bossGradingResult.score}/100
                            </h4>
                            {bossGradingResult.earnedBadge && (
                              <div className="px-3 py-1 bg-yellow-500/20 text-yellow-300 border border-yellow-500/30 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                                <Shield className="w-3 h-3" /> Badge Earned
                              </div>
                            )}
                          </div>
                          <p className="text-slate-300 leading-relaxed mb-4">{bossGradingResult.feedback}</p>

                          <div className="flex items-center gap-2 text-sm text-slate-400 bg-slate-900/40 p-3 rounded-lg">
                            <Lightbulb className="w-4 h-4" />
                            <span><strong>Tip:</strong> {bossGradingResult.improvementTip}</span>
                          </div>
                        </div>

                        <button
                          onClick={() => { setBossGradingResult(null); setBossAnswer(''); }}
                          className="w-full py-3 bg-slate-800 hover:bg-slate-700 rounded-xl font-bold text-slate-300 transition-colors"
                        >
                          Try Another Approach
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="h-full min-h-[400px] border-2 border-dashed border-slate-700 rounded-3xl flex flex-col items-center justify-center p-12 text-center opacity-50">
                  <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-6">
                    <Sword className="w-10 h-10 text-slate-600" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-400 mb-2">No Active Challenge</h3>
                  <p className="text-slate-500 max-w-xs">Enter a topic and summon the chapter boss to test your skills</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* DEBATE PARTNER */}
      {activeView === 'debate' && (
        <div className="max-w-4xl mx-auto">
          <SubHeader
            title="AI Debate Partner"
            subtitle="Strengthen your logic by challenging the machine"
            icon={Users}
            colorClass="from-purple-400 to-indigo-500"
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1">
              <div className="bg-slate-800/40 backdrop-blur-xl p-8 rounded-[2.5rem] border border-slate-700/50 shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 blur-[80px] rounded-full translate-x-20 -translate-y-20 group-hover:bg-purple-500/20 transition-all duration-700"></div>
                <div className="space-y-6 relative z-10">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-purple-400/80 uppercase tracking-[0.2em] ml-2">The Topic</label>
                    <div className="relative">
                      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-indigo-500/20 rounded-2xl blur-sm opacity-0 group-focus-within:opacity-100 transition-opacity"></div>
                      <input
                        type="text"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="e.g. Climate change"
                        className="w-full bg-slate-900/80 border-2 border-slate-700/50 focus:border-purple-500/50 rounded-2xl px-6 py-4 outline-none transition-all text-white font-bold relative z-10 placeholder:text-slate-600"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-purple-400/80 uppercase tracking-[0.2em] ml-2">Your Position</label>
                    <textarea
                      value={studentPosition}
                      onChange={(e) => setStudentPosition(e.target.value)}
                      placeholder="State your argument..."
                      className="w-full bg-slate-900/80 border-2 border-slate-700/50 focus:border-purple-500/50 rounded-2xl px-6 py-4 h-40 outline-none transition-all text-white font-medium relative z-10 placeholder:text-slate-600 resize-none custom-scrollbar"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-purple-400/80 uppercase tracking-[0.2em] ml-2">Debate Style</label>
                    <div className="relative">
                      <select
                        value={debateStyle}
                        onChange={(e) => setDebateStyle(e.target.value as any)}
                        className="w-full bg-slate-900/80 border-2 border-slate-700/50 focus:border-purple-500/50 rounded-2xl px-6 py-4 outline-none transition-all text-white font-bold appearance-none cursor-pointer relative z-10 shadow-lg"
                      >
                        <option value="constructive">Constructive</option>
                        <option value="aggressive">Aggressive</option>
                        <option value="socratic">Socratic</option>
                      </select>
                      <ChevronRight className="absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 rotate-90 pointer-events-none z-20" />
                    </div>
                  </div>
                  <button
                    onClick={handleDebate}
                    disabled={loading || !topic.trim()}
                    className="w-full group/btn relative overflow-hidden bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:from-slate-800 disabled:to-slate-900 rounded-2xl px-8 py-5 font-black transition-all active:scale-[0.98] shadow-2xl shadow-purple-900/40 flex items-center justify-center gap-3"
                  >
                    <div className="absolute inset-0 bg-white/20 translate-y-full group-hover/btn:translate-y-0 transition-transform duration-300"></div>
                    {loading ? <Loader2 className="w-6 h-6 animate-spin text-white relative z-10" /> : (
                      <>
                        <Users className="w-5 h-5 text-white relative z-10" />
                        <span className="text-white relative z-10 uppercase tracking-widest text-sm">Initiate Debate</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2">
              {debateResponse ? (
                <div className="animate-in fade-in slide-in-from-right-8 duration-700 space-y-8">
                  <div className="bg-slate-800/40 backdrop-blur-xl rounded-[3rem] overflow-hidden border border-slate-700/50 shadow-2xl relative group">
                    <div className="absolute -inset-1 bg-gradient-to-r from-purple-500/20 to-indigo-500/20 blur opacity-0 group-hover:opacity-100 transition duration-1000"></div>
                    <div className="bg-gradient-to-r from-purple-600/90 to-indigo-700/90 p-10 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 blur-[100px] rounded-full translate-x-20 -translate-y-20"></div>
                      <div className="flex justify-between items-center relative z-10">
                        <div className="flex items-center gap-4">
                          <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-md">
                            <Brain className="w-8 h-8 text-white" />
                          </div>
                          <div>
                            <h3 className="text-3xl font-black text-white uppercase tracking-tighter">AI Counter Point</h3>
                            <p className="text-purple-100/60 text-xs font-bold uppercase tracking-widest">Logic Analysis Engaged</p>
                          </div>
                        </div>      </div>
                      <div className="flex items-center gap-3">
                        <div className="bg-black/30 backdrop-blur-md border border-white/10 py-3 px-6 rounded-2xl flex items-center gap-3">
                          <Zap className="w-5 h-5 text-yellow-400 fill-yellow-400 animate-pulse" />
                          <div>
                            <p className="text-[8px] font-black text-white/50 uppercase tracking-[0.2em] leading-none mb-1">Strength</p>
                            <p className="text-lg font-black text-white leading-none">{debateResponse.strengthScore}%</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-10 space-y-10 relative z-10">
                    <div className="bg-slate-900/60 p-12 rounded-[2.5rem] border border-slate-800/50 shadow-inner relative group/box">
                      <div className="absolute top-6 left-6 text-purple-500/20 flex gap-1">
                        <MessageSquare className="w-8 h-8" />
                      </div>
                      <p className="text-2xl font-black italic leading-tight text-white tracking-tight relative z-10 indent-8">
                        {debateResponse.debatePoint}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="bg-slate-900/40 p-10 rounded-[2.5rem] border border-slate-800/50 relative overflow-hidden group/fallacy">
                        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-transparent opacity-0 group-hover/fallacy:opacity-100 transition-opacity"></div>
                        <div className="flex items-center gap-3 mb-6">
                          <div className="w-2 h-2 rounded-full bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.5)]"></div>
                          <h4 className="text-[10px] font-black text-purple-400 uppercase tracking-[0.3em]">Logical Breakdown</h4>
                        </div>
                        <p className="text-slate-300 font-medium leading-relaxed text-lg">
                          {debateResponse.logicalFallacy || 'A remarkably sound argument. No major logical fallacies were detected in your position.'}
                        </p>
                      </div>
                      <div className="bg-indigo-500/10 border border-indigo-500/20 p-10 rounded-[2.5rem] flex flex-col justify-center text-center relative overflow-hidden group/next">
                        <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-500/10 blur-[50px] rounded-full"></div>
                        <MessageSquare className="w-12 h-12 text-indigo-400 mx-auto mb-6 group-hover/next:scale-110 transition-transform" />
                        <h4 className="text-2xl font-black text-white mb-3">Refine Strategy</h4>
                        <p className="text-slate-400 font-medium leading-relaxed">
                          Use the insight above to restructure your rebuttal. Focus on addresssing the core premise.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full min-h-[500px] border-2 border-dashed border-slate-800/50 rounded-[3rem] flex flex-col items-center justify-center p-12 text-center group transition-all hover:border-purple-500/30">
                  <div className="w-24 h-24 bg-slate-800/50 rounded-[2rem] flex items-center justify-center mb-8 group-hover:scale-110 group-hover:bg-purple-500/10 transition-all duration-500 shadow-2xl relative">
                    <div className="absolute inset-0 bg-purple-500/5 blur-2xl rounded-full"></div>
                    <Users className="w-12 h-12 text-slate-600 group-hover:text-purple-400 relative z-10" />
                  </div>
                  <h3 className="text-2xl font-black text-slate-500 group-hover:text-slate-300 transition-colors uppercase tracking-widest">Awaiting Challenger</h3>
                  <p className="text-slate-600 font-medium max-w-xs mx-auto mt-4 group-hover:text-slate-500">Pick a controversial topic and defend your ground against the AI intellect.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STORY MODE */}
      {activeView === 'story' && (
        <div className="max-w-4xl mx-auto pb-20">
          <SubHeader
            title="Story Mode Learning"
            subtitle="Master concepts through the power of narrative"
            icon={Scroll}
            colorClass="from-blue-400 to-indigo-600"
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1">
              <div className="bg-slate-800/40 backdrop-blur-xl p-8 rounded-[2.5rem] border border-slate-700/50 shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 blur-[80px] rounded-full translate-x-20 -translate-y-20 group-hover:bg-blue-500/20 transition-all duration-700"></div>
                <div className="space-y-6 relative z-10">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-blue-400/80 uppercase tracking-[0.2em] ml-2">Topic to Learn</label>
                    <div className="relative">
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-indigo-500/20 rounded-2xl blur-sm opacity-0 group-focus-within:opacity-100 transition-opacity"></div>
                      <input
                        type="text"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="e.g. Black Holes"
                        className="w-full bg-slate-900/80 border-2 border-slate-700/50 focus:border-blue-500/50 rounded-2xl px-6 py-4 outline-none transition-all text-white font-bold relative z-10 placeholder:text-slate-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-blue-400/80 uppercase tracking-[0.2em] ml-2">Context (Optional)</label>
                    <textarea
                      value={chapterName}
                      onChange={(e) => setChapterName(e.target.value)}
                      placeholder="Add any specific context..."
                      className="w-full bg-slate-900/80 border-2 border-slate-700/50 focus:border-blue-500/50 rounded-2xl px-6 py-4 h-32 outline-none transition-all text-white font-medium relative z-10 placeholder:text-slate-600 resize-none custom-scrollbar"
                    />
                  </div>

                  <button
                    onClick={handleGenerateStory}
                    disabled={loading || !topic.trim()}
                    className="w-full group/btn relative overflow-hidden bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:from-slate-800 disabled:to-slate-900 rounded-2xl px-8 py-5 font-black transition-all active:scale-[0.98] shadow-2xl shadow-blue-900/40 flex items-center justify-center gap-3"
                  >
                    <div className="absolute inset-0 bg-white/20 translate-y-full group-hover/btn:translate-y-0 transition-transform duration-300"></div>
                    {loading ? <Loader2 className="w-6 h-6 animate-spin text-white relative z-10" /> : (
                      <>
                        <Scroll className="w-5 h-5 text-white relative z-10" />
                        <span className="text-white relative z-10 uppercase tracking-widest text-sm">Create Story</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2">
              {storyData ? (
                <div className="animate-in fade-in slide-in-from-right-8 duration-700 space-y-8">
                  <div className="bg-slate-800/40 backdrop-blur-xl rounded-[3rem] overflow-hidden border border-slate-700/50 shadow-2xl relative group">
                    <div className="bg-gradient-to-r from-blue-600/90 to-indigo-700/90 p-10 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 blur-[100px] rounded-full translate-x-20 -translate-y-20"></div>
                      <div className="flex justify-between items-center relative z-10">
                        <div className="flex items-center gap-4">
                          <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-md">
                            <Scroll className="w-8 h-8 text-white" />
                          </div>
                          <div>
                            <h3 className="text-3xl font-black text-white uppercase tracking-tighter">{storyData.title}</h3>
                            <p className="text-blue-100/60 text-xs font-bold uppercase tracking-widest">{storyData.setting}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              if (window.speechSynthesis.speaking) {
                                window.speechSynthesis.cancel();
                              } else {
                                const utterance = new SpeechSynthesisUtterance(storyData.story);
                                window.speechSynthesis.speak(utterance);
                              }
                            }}
                            className="bg-black/30 backdrop-blur-md border border-white/10 p-4 rounded-2xl hover:bg-black/50 transition-all"
                          >
                            <Volume2 className="w-6 h-6 text-white" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="p-10 space-y-8 relative z-10">
                      <div className="bg-slate-900/60 p-8 rounded-[2rem] border border-slate-800/50 shadow-inner">
                        <p className="text-lg leading-relaxed text-slate-200 font-medium whitespace-pre-wrap">
                          {storyData.story}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-slate-900/40 p-8 rounded-[2rem] border border-slate-800/50">
                          <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
                            <Lightbulb className="w-4 h-4" /> Key Lessons
                          </h4>
                          <ul className="space-y-3">
                            {storyData.keyLessons?.map((lesson: string, i: number) => (
                              <li key={i} className="flex items-start gap-3">
                                <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>
                                <p className="text-sm text-slate-300 font-medium">{lesson}</p>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="bg-slate-900/40 p-8 rounded-[2rem] border border-slate-800/50">
                          <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
                            <MessageSquare className="w-4 h-4" /> Reflections
                          </h4>
                          <ul className="space-y-3">
                            {storyData.discussionQuestions?.map((q: string, i: number) => (
                              <li key={i} className="flex items-start gap-3">
                                <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]"></div>
                                <p className="text-sm text-slate-300 font-medium italic">{q}</p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="bg-gradient-to-br from-blue-500/10 to-indigo-500/10 border border-blue-500/20 p-8 rounded-[2rem]">
                        <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.3em] mb-3">Real World Connection</h4>
                        <p className="text-slate-200 font-bold">{storyData.realWorldConnection}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full min-h-[500px] border-2 border-dashed border-slate-800/50 rounded-[3rem] flex flex-col items-center justify-center p-12 text-center group transition-all hover:border-blue-500/30">
                  <div className="w-24 h-24 bg-slate-800/50 rounded-[2rem] flex items-center justify-center mb-8 group-hover:scale-110 group-hover:bg-blue-500/10 transition-all duration-500 shadow-2xl relative">
                    <div className="absolute inset-0 bg-blue-500/5 blur-2xl rounded-full"></div>
                    <Scroll className="w-12 h-12 text-slate-600 group-hover:text-blue-400 relative z-10" />
                  </div>
                  <h3 className="text-2xl font-black text-slate-500 group-hover:text-slate-300 transition-colors uppercase tracking-widest">Adventure Awaits</h3>
                  <p className="text-slate-600 font-medium max-w-xs mx-auto mt-4 group-hover:text-slate-500">Enter a concept to transform it into a legendary story.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* VOICE LEARNING */}
      {activeView === 'voice' && (
        <div className="fixed inset-0 bg-black text-white z-[100] flex flex-col animate-in fade-in duration-700 font-sans overflow-hidden">
          {/* Animated Mesh Gradient Background (Dynamic Aura) */}
          <div className="absolute inset-0 z-0 opacity-40 pointer-events-none">
            <div className={`absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full blur-[120px] mix-blend-screen animate-pulse duration-[10s] transition-colors duration-[2000ms]
              ${detectedEmotion === 'excited' ? 'bg-yellow-500/20' : detectedEmotion === 'sad' ? 'bg-blue-600/20' : 'bg-indigo-600/20'}`}></div>
            <div className={`absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full blur-[150px] mix-blend-screen animate-pulse duration-[15s] transition-colors duration-[2000ms]
              ${detectedEmotion === 'caring' ? 'bg-pink-500/20' : 'bg-purple-600/20'}`}></div>
          </div>

          {/* Deep Radial Background */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-900/60 via-zinc-950/80 to-black pointer-events-none"></div>

          <div className="relative z-10 p-6 flex-1 flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between mb-8 z-10 border-b border-white/5 pb-6">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => {
                    stopVoice();
                    isVoiceViewOpen.current = false;
                    setActiveView('dashboard');
                    setTopic('');
                  }}
                  className="p-3 rounded-full bg-zinc-900 hover:bg-zinc-800 transition-colors"
                >
                  <X className="w-5 h-5 text-zinc-400" />
                </button>

                {/* Bond Level Indicator */}
                <div className="flex flex-col">
                  <div className="flex gap-1 items-center mb-1">
                    {[...Array(10)].map((_, i) => (
                      <div key={i} className={`w-1.5 h-3 rounded-full transition-all duration-500 ${i < companionMemory.bondLevel ? 'bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]' : 'bg-zinc-800'}`}></div>
                    ))}
                  </div>
                  <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest mt-1">Bond Level {companionMemory.bondLevel}</span>
                </div>
              </div>

              {/* Title / Toggle */}
              <div className="flex items-center gap-4">
                <button
                  onClick={() => {
                    stopVoice();
                    setIsPartnerMode(!isPartnerMode);
                    setIsVoiceChatActive(!isVoiceChatActive);
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all border ${isPartnerMode ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-zinc-900 border-zinc-800 text-zinc-400'}`}
                >
                  <div className={`w-2 h-2 rounded-full ${isPartnerMode ? 'bg-white animate-pulse' : 'bg-zinc-600'}`}></div>
                  <span className="text-[10px] font-black uppercase tracking-widest">{isPartnerMode ? 'AI Partner Mode' : 'Smart Lesson Mode'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowVoiceSettings(!showVoiceSettings)}
                  className={`p-3 rounded-full hover:bg-zinc-800 transition-colors ${showVoiceSettings ? 'bg-indigo-600 text-white' : 'bg-zinc-900 text-zinc-400'}`}
                >
                  <Settings className="w-5 h-5" />
                </button>
                <button
                  onClick={handlePlayVoiceControl}
                  className={`p-3 rounded-full bg-zinc-900 hover:bg-zinc-800 transition-colors ${!voiceScript && 'opacity-0 pointer-events-none'}`}
                >
                  {isPlaying && !isPaused ? <Pause className="w-5 h-5 text-indigo-400" /> : <Loader2 className={`w-5 h-5 text-zinc-400 ${loading ? 'animate-spin' : 'opacity-50'}`} />}
                </button>
              </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col md:flex-row overflow-hidden">

              {/* Aura Visualizer Side */}
              <div className="flex-[0.8] flex flex-col items-center justify-center p-8 transition-all duration-1000 relative">
                <div className="relative flex items-center justify-center">
                  {/* Outer Aura Rays */}
                  <div className={`absolute inset-0 blur-[120px] rounded-full transition-all duration-[2000ms]
                    ${detectedEmotion === 'sad' ? 'bg-blue-500/30' :
                      detectedEmotion === 'excited' ? 'bg-yellow-400/30' :
                        detectedEmotion === 'angry' ? 'bg-rose-500/30' :
                          detectedEmotion === 'focused' ? 'bg-emerald-500/30' :
                            detectedEmotion === 'caring' ? 'bg-pink-500/30' : 'bg-indigo-500/20'}
                    ${isPlaying ? 'scale-[1.8] opacity-100' : 'scale-100 opacity-40'}`}></div>

                  {/* The Core Blob */}
                  <div className={`relative w-48 h-48 md:w-64 md:h-64 rounded-full flex items-center justify-center transition-all duration-[1500ms] shadow-[0_0_80px_rgba(99,102,241,0.3)] bg-gradient-to-br
                    ${isPlaying ? 'scale-110 shadow-indigo-500/60 animate-energy-pulse' : 'scale-100'}
                    ${detectedEmotion === 'sad' ? 'from-blue-600 to-indigo-900' :
                      detectedEmotion === 'excited' ? 'from-yellow-400 to-orange-600' :
                        detectedEmotion === 'caring' ? 'from-pink-400 to-rose-600' :
                          'from-indigo-600 via-purple-600 to-pink-600'}`}>

                    {loading ? (
                      <RefreshCw className="w-12 h-12 animate-spin text-white opacity-50" />
                    ) : isListening ? (
                      <div className="flex gap-2">
                        <div className="w-2 h-2 bg-white rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                        <div className="w-2 h-2 bg-white rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                        <div className="w-2 h-2 bg-white rounded-full animate-bounce"></div>
                      </div>
                    ) : isPlaying ? (
                      <div className="flex gap-1.5 items-end h-10">
                        {[1, 2, 3, 4, 5].map(i => (
                          <div key={i} className="w-1.5 bg-white/90 rounded-full animate-pulse" style={{ height: `${40 + Math.random() * 60}%`, animationDuration: `${0.4 + Math.random()}s` }}></div>
                        ))}
                      </div>
                    ) : (
                      <Brain className="w-16 h-16 text-white/20 animate-pulse" />
                    )}
                  </div>

                  {/* Proactive Tip Overlay */}
                  {proactiveMessage && (
                    <div className="absolute top-full mt-12 w-64 text-center animate-in fade-in slide-in-from-top-4 duration-1000">
                      <div className="bg-white/5 backdrop-blur-3xl border border-white/10 px-6 py-4 rounded-3xl shadow-2xl">
                        <p className="text-indigo-100 text-sm font-bold italic tracking-tight">{proactiveMessage}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-24 text-center">
                  <h3 className="text-4xl font-black text-white px-4 tracking-tighter leading-none mb-4">
                    Hey <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">{companionMemory.userName}</span>
                  </h3>
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/5 backdrop-blur-md border border-white/10 rounded-full">
                    <span className={`w-1.5 h-1.5 rounded-full animate-pulse
                      ${detectedEmotion === 'excited' ? 'bg-yellow-400' :
                        detectedEmotion === 'sad' ? 'bg-blue-400' :
                          detectedEmotion === 'caring' ? 'bg-pink-400' : 'bg-indigo-400'}`}></span>
                    <span className="text-[10px] font-black text-white/60 uppercase tracking-widest">
                      {detectedEmotion === 'caring' ? 'Supportive' :
                        detectedEmotion === 'excited' ? 'High Energy' :
                          detectedEmotion === 'sad' ? 'Comforting' :
                            detectedEmotion === 'focused' ? 'Deeply Focused' : 'Neutral'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Chat Interface Side */}
              <div className="flex-1 flex flex-col border-l border-white/5 bg-zinc-900/10 backdrop-blur-sm relative z-20">
                <div
                  ref={voiceScrollRef}
                  className="flex-1 overflow-y-auto p-8 md:p-12 space-y-10 custom-scrollbar-voice"
                >
                  {voiceChatHistory.length === 0 && !voiceScript && (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-30 select-none">
                      <MessageSquare className="w-16 h-16 mb-4" />
                      <p className="text-lg font-bold tracking-widest uppercase">Start a conversation</p>
                    </div>
                  )}

                  {voiceChatHistory.map((chat, i) => (
                    <div key={i} className={`flex ${chat.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-6 duration-700`}>
                      <div className={`max-w-[85%] px-8 py-6 rounded-[2.5rem] font-medium tracking-tight backdrop-blur-3xl border transition-all shadow-2xl
                        ${chat.role === 'user'
                          ? 'bg-white/5 border-white/10 text-white rounded-br-none'
                          : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-50 rounded-bl-none shadow-indigo-500/10'}`}>
                        <p className={chat.role === 'assistant' ? "text-xl leading-relaxed" : "text-lg opacity-80"}>
                          {chat.content}
                        </p>
                      </div>
                    </div>
                  ))}

                  {loading && (
                    <div className="flex justify-start">
                      <div className="bg-white/5 backdrop-blur-md px-6 py-4 rounded-3xl rounded-bl-none border border-white/10 flex gap-2">
                        <div className="w-2 h-2 bg-indigo-500/40 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-indigo-500/40 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                        <div className="w-2 h-2 bg-indigo-500/40 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Input Area */}
                <div className="p-8 md:p-10 space-y-8 bg-black/40 border-t border-white/5 backdrop-blur-3xl">
                  <div className="flex items-center gap-6">
                    <div className="flex-1 relative group">
                      <input
                        type="text"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="What's on your mind?"
                        className="w-full bg-white/5 border border-white/10 rounded-[2rem] px-8 py-5 text-xl font-medium placeholder:text-zinc-600 outline-none focus:border-indigo-500/50 focus:bg-white/10 transition-all shadow-2xl"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            if (isVoiceChatActive || voiceChatHistory.length > 0) handleVoiceChatInteraction(topic);
                            else handleVoiceLesson();
                          }
                        }}
                      />
                      <button
                        onClick={() => {
                          if (isVoiceChatActive || voiceChatHistory.length > 0) handleVoiceChatInteraction(topic);
                          else handleVoiceLesson();
                        }}
                        className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-indigo-600 rounded-2xl hover:bg-indigo-500 hover:scale-110 active:scale-90 transition-all shadow-xl"
                      >
                        <Sparkles className="w-6 h-6" />
                      </button>
                    </div>

                    <div className="flex items-center gap-4">
                      <button
                        onClick={handleStartListening}
                        className={`w-20 h-20 rounded-[2rem] flex items-center justify-center transition-all duration-500 shadow-2xl relative ${isListening ? 'bg-rose-600 scale-110' : 'bg-white text-black hover:scale-105 active:scale-95'}`}
                      >
                        {isListening ? (
                          <div className="w-6 h-6 bg-white rounded-lg animate-pulse" />
                        ) : (
                          <Mic className="w-8 h-8" />
                        )}
                      </button>
                      <button
                        onClick={() => {
                          stopVoice();
                          setActiveView('dashboard');
                        }}
                        className="w-20 h-20 rounded-[2rem] bg-rose-500/10 border border-rose-500/20 flex items-center justify-center group hover:bg-rose-500/20 transition-all hover:scale-110 active:scale-90"
                      >
                        <Phone className="w-8 h-8 text-rose-500 rotate-[135deg]" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Voice Settings Overlay */}
            {showVoiceSettings && (
              <div className="absolute inset-x-12 bottom-40 z-50 bg-zinc-900/95 backdrop-blur-3xl border border-white/10 rounded-[3rem] p-10 shadow-2xl animate-in slide-in-from-bottom-10 duration-500 max-w-2xl mx-auto">
                <div className="flex justify-between items-center mb-10">
                  <h3 className="text-sm font-black uppercase tracking-[0.3em] text-indigo-400">Vocal Systems Configuration</h3>
                  <button onClick={() => setShowVoiceSettings(false)} className="text-zinc-500 hover:text-white bg-white/5 p-2 rounded-xl">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-8">
                    <div className="space-y-4">
                      <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-zinc-500">
                        <span>Speed Coefficient</span>
                        <span className="text-white">{voiceRate.toFixed(2)}x</span>
                      </div>
                      <input type="range" min="0.5" max="2" step="0.1" value={voiceRate} onChange={(e) => setVoiceRate(parseFloat(e.target.value))} className="w-full accent-indigo-500 bg-zinc-800 h-2 rounded-lg appearance-none cursor-pointer" />
                    </div>
                    <div className="space-y-4">
                      <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-zinc-500">
                        <span>Frequency Shift</span>
                        <span className="text-white">{voicePitch.toFixed(2)}</span>
                      </div>
                      <input type="range" min="0.5" max="2" step="0.1" value={voicePitch} onChange={(e) => setVoicePitch(parseFloat(e.target.value))} className="w-full accent-purple-500 bg-zinc-800 h-2 rounded-lg appearance-none cursor-pointer" />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Vocal Registry</div>
                    <select
                      value={selectedVoiceName}
                      onChange={(e) => setSelectedVoiceName(e.target.value)}
                      className="w-full bg-zinc-800 border border-white/5 rounded-2xl px-6 py-4 text-sm font-bold text-white outline-none focus:border-indigo-500/50 transition-colors"
                    >
                      <option value="">Default Synth</option>
                      {voices.filter(v => v.lang.startsWith('en')).map((v, i) => (
                        <option key={i} value={v.name}>{v.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================== ETHICS VIEWS ===================== */}

      {/* NO-COPY CHALLENGE */}
      {activeView === 'nocopy' && (
        <div className="max-w-4xl mx-auto">
          <SubHeader
            title="No-Copy Challenge"
            subtitle="Authentic understanding through Socratic thinking"
            icon={AlertCircle}
            colorClass="from-orange-400 to-red-500"
          />

          <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-[2.5rem] border border-slate-700 shadow-2xl mb-10 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 blur-3xl rounded-full translate-x-10 -translate-y-10"></div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 relative z-10">
              <div className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black text-orange-400 mb-3 uppercase tracking-[0.2em]">Topic Area</label>
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. Newton's Laws"
                    className="w-full bg-slate-900/50 border-2 border-slate-700 focus:border-orange-500 rounded-2xl px-6 py-4 outline-none transition-all text-white font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-orange-400 mb-3 uppercase tracking-[0.2em]">External Reference (Hide it!)</label>
                  <textarea
                    value={originalAnswer}
                    onChange={(e) => setOriginalAnswer(e.target.value)}
                    placeholder="Paste text you want to understand deeply..."
                    className="w-full bg-slate-900/50 border-2 border-slate-700 focus:border-orange-500 rounded-2xl px-6 py-4 min-h-[120px] outline-none transition-all text-white font-medium"
                  />
                </div>
                <button
                  onClick={handleNoCopy}
                  disabled={loading || !topic.trim()}
                  className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-400 hover:to-red-500 disabled:from-slate-700 disabled:to-slate-800 rounded-2xl px-8 py-4 font-black transition-all active:scale-95 shadow-lg shadow-orange-900/40 flex items-center justify-center gap-3"
                >
                  {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : (
                    <>
                      <Brain className="w-5 h-5" />
                      Initiate Thinking
                    </>
                  )}
                </button>
              </div>
              <div className="bg-slate-900/60 p-8 rounded-3xl border border-slate-800 flex flex-col justify-center text-center">
                <Shield className="w-16 h-16 text-orange-500 mx-auto mb-6 opacity-30" />
                <p className="text-slate-400 font-medium leading-relaxed">
                  This module disables copy-pasting and instead uses progressive prompts to help you derive the answer from first principles.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {noCopyChallenge && (
        <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-8 duration-700 space-y-6 pb-12">
          <div className="bg-red-500/10 border-2 border-dashed border-red-500/20 p-8 rounded-[3rem] text-center mb-8">
            <h3 className="text-2xl font-black text-orange-400 mb-2 uppercase tracking-tighter">Copy Block Active</h3>
            <p className="text-slate-400 font-medium">{noCopyChallenge.blockedMessage}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {noCopyChallenge.progressivePrompts?.map((prompt: any, i: number) => (
              <div key={i} className="bg-slate-800/40 border border-slate-700 p-8 rounded-[2.5rem] shadow-xl hover:bg-slate-800/60 transition-colors">
                <div className="w-10 h-10 bg-yellow-500/20 rounded-xl flex items-center justify-center font-black text-yellow-500 mb-6">
                  {i + 1}
                </div>
                <p className="text-xl font-black text-white mb-4 tracking-tight leading-tight">{prompt.prompt}</p>
                <div className="p-4 bg-slate-900/50 rounded-2xl border border-slate-800">
                  <p className="text-xs text-slate-500 font-medium italic">💡 {prompt.hint}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SIMPLE SOURCES UPGRADED */}
      {activeView === 'sources' && (
        <div className="max-w-5xl mx-auto space-y-12 pb-20">
          <SubHeader
            title="Simple Sources Pro"
            subtitle="Multi-topic expert research with curated web & video citations"
            icon={Eye}
            colorClass="from-cyan-400 to-blue-500"
          />

          {/* Input Section */}
          <div className="bg-slate-800/40 backdrop-blur-xl p-10 rounded-[3rem] border border-slate-700/50 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 blur-[100px] rounded-full translate-x-32 -translate-y-32"></div>

            <div className="relative z-10 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {sourceTopics.map((t, idx) => (
                  <div key={idx} className="relative group/input animate-in fade-in slide-in-from-left-4 duration-300">
                    <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-1.5 h-8 bg-cyan-500 rounded-full opacity-50 group-focus-within/input:opacity-100 transition-opacity"></div>
                    <div className="flex items-center gap-3">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={t}
                          onChange={(e) => {
                            const newTopics = [...sourceTopics];
                            newTopics[idx] = e.target.value;
                            setSourceTopics(newTopics);
                          }}
                          placeholder={`Topic ${idx + 1} (e.g. Thermodynamics)`}
                          className="w-full bg-slate-900/80 border-2 border-slate-700/50 focus:border-cyan-500/50 rounded-2xl px-6 py-4 outline-none transition-all text-white font-bold placeholder:text-slate-600"
                        />
                        <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                      </div>
                      {sourceTopics.length > 1 && (
                        <button
                          onClick={() => {
                            const newTopics = [...sourceTopics];
                            newTopics.splice(idx, 1);
                            setSourceTopics(newTopics);
                          }}
                          className="p-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl transition-all"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-6 pt-4">
                <button
                  onClick={() => setSourceTopics([...sourceTopics, ''])}
                  className="flex items-center gap-2 text-cyan-400 font-black uppercase tracking-widest text-xs hover:text-cyan-300 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Add Topic Area
                </button>

                <button
                  onClick={handleExplainSources}
                  disabled={loading || sourceTopics.every(t => !t.trim())}
                  className="px-10 py-5 bg-gradient-to-r from-cyan-600 to-blue-700 hover:from-cyan-500 hover:to-blue-600 disabled:from-slate-800 disabled:to-slate-900 rounded-[2rem] font-black transition-all active:scale-95 shadow-2xl shadow-cyan-900/40 flex items-center justify-center gap-4 group/btn"
                >
                  {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : (
                    <>
                      <Zap className="w-6 h-6 text-cyan-200 fill-cyan-200 group-hover/btn:scale-125 transition-transform" />
                      <span className="text-white uppercase tracking-widest">Generate Expert Meta-Notes</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Results Area */}
          {sourceResults.length > 0 && (
            <div className="space-y-10 animate-in fade-in slide-in-from-bottom-8 duration-700">
              <div className="flex items-center justify-between px-6">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse shadow-[0_0_10px_rgba(6,182,212,0.5)]"></div>
                  <h3 className="text-xl font-black text-white uppercase tracking-tighter">Research dossier ready</h3>
                </div>
                <div className="flex gap-4">
                  <button
                    onClick={() => downloadSources('pdf')}
                    className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 px-6 py-3 rounded-2xl border border-slate-700 transition-all font-bold text-xs uppercase tracking-widest"
                  >
                    <Download className="w-4 h-4 text-cyan-400" /> PDF
                  </button>
                  <button
                    onClick={() => downloadSources('txt')}
                    className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 px-6 py-3 rounded-2xl border border-slate-700 transition-all font-bold text-xs uppercase tracking-widest"
                  >
                    <FileText className="w-4 h-4 text-blue-400" /> Text
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-12">
                {sourceResults.map((res, idx) => (
                  <div key={idx} className="bg-slate-800/20 backdrop-blur-md rounded-[3.5rem] border border-slate-700/50 overflow-hidden flex flex-col lg:flex-row min-h-[500px] shadow-3xl hover:border-cyan-500/30 transition-colors duration-500">
                    {/* Left: Metadata & Sources */}
                    <div className="lg:w-80 bg-slate-900/40 p-10 border-r border-slate-700/50 flex flex-col gap-10">
                      <div>
                        <p className="text-[10px] font-black text-cyan-500 uppercase tracking-[0.4em] mb-4">Module {idx + 1}</p>
                        <h4 className="text-3xl font-black text-white tracking-tighter leading-none break-words uppercase">{res.topic}</h4>
                      </div>

                      <div className="space-y-6">
                        <div className="space-y-3">
                          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Curated Web Source</p>
                          <a
                            href={res.website_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-4 bg-slate-800/50 hover:bg-cyan-500/10 p-5 rounded-2xl border border-slate-800 hover:border-cyan-500/30 transition-all group/link"
                          >
                            <div className="w-10 h-10 bg-cyan-500/10 rounded-xl flex items-center justify-center group-hover/link:bg-cyan-500 group-hover/link:text-white transition-all">
                              <ExternalLink className="w-5 h-5 text-cyan-400 group-hover/link:text-white" />
                            </div>
                            <span className="text-xs font-black text-slate-400 group-hover/link:text-cyan-100 uppercase tracking-widest">Visit Site</span>
                          </a>
                        </div>

                        <div className="space-y-3">
                          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Expert Video Lecture</p>
                          <a
                            href={res.video_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-4 bg-slate-800/50 hover:bg-blue-500/10 p-5 rounded-2xl border border-slate-800 hover:border-blue-500/30 transition-all group/link"
                          >
                            <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center group-hover/link:bg-blue-500 group-hover/link:text-white transition-all">
                              <Video className="w-5 h-5 text-blue-400 group-hover/link:text-white" />
                            </div>
                            <span className="text-xs font-black text-slate-400 group-hover/link:text-blue-100 uppercase tracking-widest">Watch Video</span>
                          </a>
                        </div>
                      </div>

                      {res.cached && (
                        <div className="mt-auto pt-6 border-t border-slate-800/50">
                          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full w-fit">
                            <CheckCircle2 className="w-3 h-3" />
                            <span className="text-[10px] font-black uppercase tracking-widest">Hyper-Fast Cache hit</span>
                          </div>
                        </div>
                      )}

                    </div>

                    {/* Right: Notes Content */}
                    <div className="flex-1 p-12 lg:p-16 overflow-y-auto custom-scrollbar bg-slate-900/40">
                      <div className="prose prose-invert max-w-none
                        prose-h1:text-4xl prose-h1:font-black prose-h1:text-slate-100 prose-h1:mb-8
                        prose-h2:text-slate-100 prose-h2:text-2xl prose-h2:font-bold prose-h2:mt-12 prose-h2:mb-4
                        prose-h3:text-slate-200 prose-h3:text-xl prose-h3:font-bold prose-h3:mt-8 prose-h3:mb-3
                        prose-p:text-slate-400 prose-p:text-lg prose-p:leading-relaxed prose-p:mb-5
                        prose-ul:my-6 prose-ul:space-y-3
                        prose-li:text-slate-400 prose-li:text-lg
                        prose-li:marker:text-slate-500
                        prose-strong:text-slate-100 prose-strong:font-bold
                        prose-code:text-pink-400 prose-code:bg-pink-500/10 prose-code:px-2 prose-code:py-0.5 prose-code:rounded-md prose-code:font-mono prose-code:before:content-[''] prose-code:after:content-['']
                        prose-blockquote:border-l-4 prose-blockquote:border-slate-700 prose-blockquote:bg-slate-800/30 prose-blockquote:rounded-xl prose-blockquote:p-6 prose-blockquote:my-10 prose-blockquote:italic
                      ">
                        <div dangerouslySetInnerHTML={{ __html: res.notes }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}


          {!loading && sourceResults.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-slate-600 space-y-6 animate-pulse">
              <div className="w-24 h-24 bg-slate-800/40 rounded-[2.5rem] flex items-center justify-center border border-slate-700/50 shadow-inner">
                <BookOpen className="w-10 h-10 opacity-20" />
              </div>
            </div>
          )}
        </div>
      )}

      {/* AI HONESTY */}
      {activeView === 'honesty' && (
        <div className="max-w-4xl mx-auto">
          <SubHeader
            title="AI Honesty Meter"
            subtitle="Evaluating confidence, knowledge limits, and transparency"
            icon={Radio}
            colorClass="from-pink-400 to-rose-500"
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
            <div className="bg-slate-800/40 backdrop-blur-xl p-8 rounded-[2.5rem] border border-slate-700/50 shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-64 h-64 bg-pink-500/10 blur-[80px] rounded-full translate-x-20 -translate-y-20 group-hover:scale-110 transition-transform duration-1000"></div>
              {/* Scanner Line Effect */}
              <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20 group-hover:opacity-40 transition-opacity">
                <div className="w-full h-1 bg-gradient-to-r from-transparent via-pink-500 to-transparent absolute top-0 animate-scan"></div>
              </div>

              <div className="space-y-6 relative z-10">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-pink-400/80 uppercase tracking-[0.2em] ml-2">Question Context</label>
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="e.g. What is photosynthesis?"
                    className="w-full bg-slate-900/80 border-2 border-slate-700/50 focus:border-pink-500/50 rounded-2xl px-6 py-4 outline-none transition-all text-white font-bold placeholder:text-slate-600"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-pink-400/80 uppercase tracking-[0.2em] ml-2">Response to Analyze</label>
                  <textarea
                    value={originalAnswer}
                    onChange={(e) => setOriginalAnswer(e.target.value)}
                    placeholder="Paste the AI answer you want to evaluate..."
                    className="w-full bg-slate-900/80 border-2 border-slate-700/50 focus:border-pink-500/50 rounded-2xl px-6 py-4 h-48 outline-none transition-all text-white font-medium placeholder:text-slate-600 resize-none custom-scrollbar"
                  />
                </div>
                <button
                  onClick={handleAIHonesty}
                  disabled={loading || !originalAnswer.trim()}
                  className="w-full group/btn relative overflow-hidden bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 disabled:from-slate-800 disabled:to-slate-900 rounded-2xl px-8 py-5 font-black transition-all active:scale-[0.98] shadow-2xl shadow-pink-900/40 flex items-center justify-center gap-3"
                >
                  <div className="absolute inset-0 bg-white/10 -translate-x-full group-hover/btn:translate-x-0 transition-transform duration-300"></div>
                  {loading ? <Loader2 className="w-6 h-6 animate-spin text-white relative z-10" /> : (
                    <>
                      <Radio className="w-5 h-5 text-white relative z-10" />
                      <span className="text-white relative z-10 uppercase tracking-widest text-sm">Analyze Integrity</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="relative">
              {honesty && !honesty.error ? (
                <div className="animate-in fade-in slide-in-from-right-8 duration-700 h-full">
                  <div className="bg-slate-800/40 backdrop-blur-xl rounded-[3rem] border border-slate-700/50 p-10 shadow-2xl flex flex-col h-full relative group overflow-hidden">
                    <div className="absolute -inset-1 bg-gradient-to-br from-pink-500/20 to-rose-500/20 blur opacity-30"></div>

                    <div className="relative z-10 h-full flex flex-col custom-scrollbar overflow-y-auto pr-2">
                      <div className="flex justify-between items-start mb-8">
                        <div>
                          <h3 className="text-3xl font-black text-white uppercase tracking-tighter mb-1">Integrity Scan</h3>
                          <p className="text-pink-400 text-[10px] font-black uppercase tracking-widest">{honesty.honestySummary || 'AI Content Evaluation'}</p>
                        </div>
                        <div className="w-20 h-20 relative flex items-center justify-center shrink-0">
                          <svg className="w-full h-full -rotate-90">
                            <circle
                              cx="40" cy="40" r="36"
                              className="stroke-slate-700 fill-none stroke-[6]"
                            />
                            <circle
                              cx="40" cy="40" r="36"
                              className="stroke-pink-500 fill-none stroke-[6] transition-all duration-1000"
                              strokeDasharray={226}
                              strokeDashoffset={226 - (226 * (honesty.confidenceLevel?.score || 0)) / 100}
                              strokeLinecap="round"
                            />
                          </svg>
                          <span className="absolute text-xl font-black text-white">{honesty.confidenceLevel?.score ?? '--'}%</span>
                        </div>
                      </div>

                      <div className="space-y-6">
                        {/* Reliability Breakdown */}
                        <div className="bg-slate-900/60 p-6 rounded-[2rem] border border-slate-800/50">
                          <p className="text-[10px] font-black text-pink-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <BarChart3 className="w-3 h-3" /> Reliability Metrics
                          </p>
                          <div className="space-y-4">
                            {[
                              { label: 'Factual Accuracy', score: honesty.reliabilityScore?.forFactualAccuracy },
                              { label: 'Completeness', score: honesty.reliabilityScore?.forCompleteness },
                              { label: 'Modern Relevance', score: honesty.reliabilityScore?.forModernRelevance }
                            ].map((metric, i) => (
                              <div key={i} className="space-y-1">
                                <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase">
                                  <span>{metric.label}</span>
                                  <span>{metric.score ?? '--'}%</span>
                                </div>
                                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-pink-500 rounded-full transition-all duration-1000 delay-500"
                                    style={{ width: `${metric.score ?? 0}%` }}
                                  ></div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Interpretation */}
                        <div className="bg-slate-900/60 p-6 rounded-[2rem] border border-slate-800/50">
                          <p className="text-[10px] font-black text-pink-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                            <Brain className="w-3 h-3" /> Confidence Analysis
                          </p>
                          <p className="text-slate-300 font-medium text-sm leading-relaxed italic">
                            {honesty.confidenceLevel?.interpretation ? `"${honesty.confidenceLevel.interpretation}"` : "Awaiting detailed analysis..."}
                          </p>
                          {honesty.confidenceLevel?.reasoning && (
                            <p className="text-[10px] text-slate-500 mt-2">{honesty.confidenceLevel.reasoning}</p>
                          )}
                        </div>

                        {/* Limitations & Biases */}
                        <div className="grid grid-cols-1 gap-4">
                          <div className="space-y-3">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Knowledge Boundaries</p>
                            <div className="space-y-2">
                              {honesty.knownLimitations?.slice(0, 3).map((limit: any, i: number) => (
                                <div key={i} className="bg-slate-900/40 p-4 rounded-2xl border border-slate-800/50 group/item transition-all hover:bg-slate-900/60">
                                  <div className="flex items-start gap-3">
                                    <div className="p-1.5 bg-yellow-500/10 rounded-lg shrink-0">
                                      <AlertCircle className="w-3.5 h-3.5 text-yellow-500" />
                                    </div>
                                    <div>
                                      <p className="text-xs text-slate-300 font-bold leading-snug mb-1">{limit.limitation}</p>
                                      <p className="text-[10px] text-slate-500 leading-tight hidden group-hover/item:block animate-in fade-in slide-in-from-top-1">
                                        {limit.impact}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {honesty.potentialBiases?.length > 0 && (
                            <div className="space-y-3">
                              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Potential Biases</p>
                              <div className="flex flex-wrap gap-2">
                                {honesty.potentialBiases.map((bias: string, i: number) => (
                                  <span key={i} className="px-3 py-1 bg-rose-500/10 text-rose-300 border border-rose-500/20 rounded-lg text-[10px] font-bold italic">
                                    {bias}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Guidance & Further Reading */}
                        <div className="bg-indigo-500/5 border border-indigo-500/20 p-6 rounded-[2rem] space-y-4">
                          <div>
                            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                              <Shield className="w-3 h-3" /> Human Verification Required
                            </p>
                            <p className="text-xs text-slate-400 font-medium leading-relaxed">{honesty.whenToAskHuman}</p>
                          </div>

                          {honesty.furtherReading?.length > 0 && (
                            <div className="pt-4 border-t border-indigo-500/10">
                              <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-3">Verification Roadmap</p>
                              <div className="space-y-2">
                                {honesty.furtherReading.map((read: any, i: number) => (
                                  <div key={i} className="flex items-start gap-2">
                                    <div className="mt-1 w-1 h-1 rounded-full bg-blue-500 shrink-0"></div>
                                    <p className="text-[10px] text-slate-400"><strong className="text-slate-300">{read.source}:</strong> {read.reason}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-8 pt-6 border-t border-slate-700/50 flex justify-between items-center pb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Analysis Verified</span>
                        </div>
                        <div className="bg-pink-500/20 px-4 py-2 rounded-xl border border-pink-500/30">
                          <span className="text-xs font-black text-pink-300 uppercase italic">Integrity Secure</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full min-h-[400px] border-2 border-dashed border-slate-800/50 rounded-[3rem] flex flex-col items-center justify-center p-12 text-center group transition-all hover:border-pink-500/30">
                  <div className="w-24 h-24 bg-slate-800/50 rounded-[2rem] flex items-center justify-center mb-8 group-hover:bg-pink-500/10 transition-all duration-700 relative">
                    <Radio className="w-12 h-12 text-slate-600 group-hover:text-pink-400 transition-colors relative z-10" />
                  </div>
                  <h3 className="text-2xl font-black text-white mb-3 uppercase tracking-tighter">AI Honesty Scan</h3>
                  <p className="text-slate-400 max-w-xs mx-auto font-medium leading-relaxed">Paste an AI response to evaluate its confidence, knowledge boundaries, and potential biases.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================== SOCIAL VIEWS ===================== */}

      {/* PEER MATCHING */}
      {
        activeView === 'peer' && (
          <div className="max-w-4xl mx-auto">
            <SubHeader
              title="Peer Radar"
              subtitle="Connect with students navigating the same conceptual hurdles"
              icon={Radar}
              colorClass="from-teal-400 to-emerald-500"
            />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-1">
                <div className="bg-slate-800/40 backdrop-blur-xl p-8 rounded-[2.5rem] border border-slate-700/50 shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/10 blur-[80px] rounded-full translate-x-20 -translate-y-20 group-hover:scale-110 transition-transform duration-1000"></div>
                  <div className="space-y-6 relative z-10">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-teal-400/80 uppercase tracking-[0.2em] ml-2">What is your current hurdle?</label>
                      <textarea
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        placeholder="e.g. I'm struggling with the second law of thermodynamics..."
                        className="w-full bg-slate-900/80 border-2 border-slate-700/50 focus:border-teal-500/50 rounded-2xl px-6 py-4 h-48 outline-none transition-all text-white font-medium placeholder:text-slate-600 resize-none custom-scrollbar"
                      />
                    </div>
                    <button
                      onClick={handlePeerMatching}
                      disabled={loading || !question.trim()}
                      className="w-full group/btn relative overflow-hidden bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 disabled:from-slate-800 disabled:to-slate-900 rounded-2xl px-8 py-5 font-black transition-all active:scale-[0.98] shadow-2xl shadow-teal-900/40 flex items-center justify-center gap-3"
                    >
                      <div className="absolute inset-0 bg-white/10 -translate-x-full group-hover/btn:translate-x-0 transition-transform duration-300"></div>
                      {loading ? <Loader2 className="w-6 h-6 animate-spin text-white relative z-10" /> : (
                        <>
                          <Globe className="w-5 h-5 text-white relative z-10" />
                          <span className="text-white relative z-10 uppercase tracking-widest text-sm">Scan Network</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-2">
                {peerMatches ? (
                  <div className="animate-in fade-in slide-in-from-right-8 duration-700 grid grid-cols-1 md:grid-cols-2 gap-6">
                    {peerMatches.matches?.map((match: any, i: number) => (
                      <div key={i} className="bg-slate-800/40 border border-slate-700/50 p-8 rounded-[2.5rem] shadow-xl hover:bg-slate-800/60 transition-all group relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                          <Users className="w-16 h-16 text-teal-400" />
                        </div>
                        <div className="mb-6">
                          <div className="w-14 h-14 bg-gradient-to-br from-teal-500 to-emerald-600 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-lg mb-4">
                            {String.fromCharCode(65 + i)}
                          </div>
                          <div className="bg-teal-500/10 px-3 py-1 rounded-lg border border-teal-500/20 inline-block">
                            <span className="text-[10px] font-black text-teal-300 uppercase tracking-widest">{match.similarity}% Connection</span>
                          </div>
                        </div>
                        <p className="text-lg font-black text-white mb-6 leading-tight tracking-tight">"{match.doubt}"</p>
                        <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 mb-6">
                          <p className="text-xs text-slate-400 font-medium leading-relaxed italic">
                            <span className="text-teal-400 font-bold not-italic">Match Reason:</span> {match.reasonForMatch}
                          </p>
                        </div>
                        <button className="w-full bg-slate-900 hover:bg-teal-600 transition-colors py-4 rounded-xl text-xs font-black uppercase tracking-widest text-slate-400 hover:text-white border border-slate-800 hover:border-teal-500">
                          Initiate Connection
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="h-full min-h-[400px] border-2 border-dashed border-slate-800/50 rounded-[3rem] flex flex-col items-center justify-center p-12 text-center group transition-all hover:border-teal-500/30">
                    <div className="w-24 h-24 bg-slate-800/50 rounded-[2rem] flex items-center justify-center mb-8 group-hover:bg-teal-500/10 transition-all duration-700 relative">
                      <Radar className="w-12 h-12 text-slate-600 group-hover:text-teal-400 transition-colors relative z-10" />
                    </div>
                    <h3 className="text-2xl font-black text-white mb-3 uppercase tracking-tighter">Peer Radar Scan</h3>
                    <p className="text-slate-400 max-w-xs mx-auto font-medium leading-relaxed">Enter your current learning hurdle to find peers facing similar challenges.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      {/* TEACHER DASHBOARD */}
      {activeView === 'teacher' && (
        <div className="max-w-4xl mx-auto">
          <SubHeader
            title="Teacher Insights"
            subtitle="Predictive analytics for collective class confusion"
            icon={BarChart3}
            colorClass="from-teal-400 to-emerald-500"
          />

          {!teacherInsights ? (
            <div className="bg-slate-800/40 backdrop-blur-xl p-16 rounded-[4rem] border border-slate-700/50 text-center flex flex-col items-center shadow-3xl relative overflow-hidden group">
              <div className="absolute -inset-1 bg-gradient-to-br from-teal-500/20 to-emerald-500/20 blur-3xl opacity-30 group-hover:opacity-50 transition-opacity"></div>
              <div className="w-32 h-32 bg-slate-900/80 rounded-[2.5rem] flex items-center justify-center mb-10 shadow-inner group-hover:scale-110 transition-transform duration-700 relative z-10">
                <BarChart3 className="w-16 h-16 text-teal-400 opacity-50" />
              </div>
              <h3 className="text-3xl font-black text-white mb-6 uppercase tracking-tighter relative z-10">Sync Intelligence</h3>
              <p className="text-slate-400 max-w-md mx-auto mb-12 font-medium leading-relaxed relative z-10">Crunch cross-student data to identify collective confusion zones and predictive success metrics.</p>
              <button
                onClick={handleTeacherInsights}
                disabled={loading}
                className="group/btn relative overflow-hidden bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 disabled:from-slate-800 disabled:to-slate-900 rounded-2xl px-16 py-6 font-black text-lg transition-all active:scale-[0.98] shadow-2xl shadow-teal-900/40 flex items-center justify-center gap-4 relative z-10"
              >
                <div className="absolute inset-0 bg-white/10 translate-y-full group-hover/btn:translate-y-0 transition-transform duration-300"></div>
                {loading ? <Loader2 className="w-8 h-8 animate-spin text-white" /> : (
                  <>
                    <Zap className="w-6 h-6 text-white" />
                    <span className="text-white uppercase tracking-widest">Compute Hub Metrics</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 space-y-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-gradient-to-br from-teal-500/10 to-emerald-500/10 border border-teal-500/20 p-10 rounded-[2.5rem] shadow-xl text-center">
                  <p className="text-[10px] font-black text-teal-400 uppercase tracking-[0.3em] mb-4">Class Average Score</p>
                  <p className="text-6xl font-black text-white tracking-tighter mb-2">{teacherInsights.classAverageScore?.toFixed(1)}%</p>
                  <div className="bg-teal-500/20 px-4 py-2 rounded-full inline-block border border-teal-500/30">
                    <span className="text-xs font-black text-teal-300 uppercase italic">Performance: High</span>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 p-10 rounded-[2.5rem] shadow-xl text-center">
                  <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em] mb-4">Collective Readiness</p>
                  <p className="text-6xl font-black text-white tracking-tighter mb-2">{teacherInsights.classReadinesScore}%</p>
                  <div className="bg-indigo-500/20 px-4 py-2 rounded-full inline-block border border-indigo-500/30">
                    <span className="text-xs font-black text-indigo-300 uppercase italic">Status: Concept Clear</span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-800/40 border border-slate-700/50 p-10 rounded-[3rem] shadow-2xl">
                <h3 className="text-[10px] font-black text-red-400 uppercase tracking-[0.2em] mb-8 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" /> Confusion Zones
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {teacherInsights.confusionZones?.map((zone: any, i: number) => (
                    <div key={i} className="bg-slate-900/50 p-8 rounded-[2rem] border-2 border-dashed border-slate-800 group hover:border-red-500/30 transition-all">
                      <div className="flex justify-between items-center mb-6">
                        <h4 className="text-xl font-black text-white tracking-tight">{zone.topic}</h4>
                        <div className="bg-red-500/20 px-3 py-1 rounded-lg border border-red-500/30">
                          <span className="text-xs font-black text-red-300">{zone.failureRate}% Struggle</span>
                        </div>
                      </div>
                      <div className="bg-slate-800/60 p-5 rounded-2xl border border-slate-700">
                        <p className="text-xs text-yellow-300 font-bold italic leading-relaxed">💡 {zone.recommendation}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}



      {/* MULTILINGUAL LEARNING */}
      {activeView === 'languages' && (
        <div className="max-w-4xl mx-auto">
          <SubHeader
            title="Bilingual Mastery"
            subtitle="Bridges between English concepts and native cultural context"
            icon={Globe}
            colorClass="from-amber-400 to-orange-500"
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1">
              <div className="bg-slate-800/40 backdrop-blur-xl p-10 rounded-[3rem] border border-slate-700/50 shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 blur-[80px] rounded-full translate-x-32 -translate-y-32 group-hover:scale-110 transition-transform duration-1000"></div>
                <div className="space-y-8 relative z-10 text-center">
                  <div className="w-20 h-20 bg-slate-900 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
                    <Globe className="w-10 h-10 text-amber-500 opacity-50" />
                  </div>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="block text-[10px] font-black text-amber-400 uppercase tracking-[0.2em] text-left ml-2">Core Concept</label>
                      <input
                        type="text"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="e.g. Thermodynamics"
                        className="w-full bg-slate-900/80 border-2 border-slate-700/50 focus:border-amber-500/50 rounded-2xl px-6 py-4 outline-none transition-all text-white font-bold"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-[10px] font-black text-amber-400 uppercase tracking-[0.2em] text-left ml-2">Local Dialect</label>
                      <div className="relative">
                        <select
                          value={localLanguage}
                          onChange={(e) => setLocalLanguage(e.target.value)}
                          className="w-full bg-slate-900/80 border-2 border-slate-700/50 focus:border-amber-500/50 rounded-2xl px-6 py-4 outline-none transition-all text-white font-bold appearance-none cursor-pointer"
                        >
                          <option value="Hindi">Hindi</option>
                          <option value="Tamil">Tamil</option>
                          <option value="Telugu">Telugu</option>
                          <option value="Marathi">Marathi</option>
                          <option value="Bengali">Bengali</option>
                          <option value="Spanish">Spanish</option>
                          <option value="French">French</option>
                        </select>
                        <ChevronRight className="absolute right-6 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 rotate-90" />
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={handleHybridLanguage}
                    disabled={loading || !topic.trim()}
                    className="w-full group/btn relative overflow-hidden bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 disabled:from-slate-800 disabled:to-slate-900 rounded-2xl px-8 py-5 font-black transition-all active:scale-[0.98] shadow-2xl shadow-amber-900/40 flex items-center justify-center gap-3"
                  >
                    <div className="absolute inset-0 bg-white/10 -translate-x-full group-hover/btn:translate-x-0 transition-transform duration-300"></div>
                    {loading ? <Loader2 className="w-6 h-6 animate-spin text-white" /> : (
                      <>
                        <Zap className="w-5 h-5 text-white" />
                        <span className="text-white uppercase tracking-widest text-sm">Trans-Mogrify</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2">
              {hybridLesson ? (
                <div className="animate-in fade-in slide-in-from-right-8 duration-700 space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="bg-slate-800/40 backdrop-blur-xl border border-slate-700/50 p-10 rounded-[3rem] shadow-xl relative overflow-hidden group">
                      <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                        <div className="text-7xl font-black text-blue-400">EN</div>
                      </div>
                      <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-6">Universal Context</p>
                      <p className="text-lg text-slate-300 font-medium leading-relaxed">{hybridLesson.englishExplanation}</p>
                    </div>
                    <div className="bg-slate-800/40 backdrop-blur-xl border border-slate-700/50 p-10 rounded-[3rem] shadow-xl relative overflow-hidden group">
                      <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                        <div className="text-7xl font-black text-amber-400">{localLanguage.substring(0, 2).toUpperCase()}</div>
                      </div>
                      <p className="text-[10px] font-black text-amber-400 uppercase tracking-widest mb-6">{localLanguage} Synthesis</p>
                      <p className="text-lg text-slate-300 font-medium leading-relaxed">{hybridLesson.localLanguageExplanation}</p>
                    </div>
                  </div>

                  {hybridLesson.culturalContext && (
                    <div className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 border border-amber-500/20 p-12 rounded-[3.5rem] relative shadow-2xl group overflow-hidden">
                      <div className="absolute -inset-1 bg-amber-500/5 blur-3xl opacity-30 group-hover:opacity-50 transition-opacity"></div>
                      <div className="absolute top-0 right-0 p-10 opacity-10 group-hover:scale-110 transition-transform duration-1000">
                        <Lightbulb className="w-24 h-24 text-amber-400" />
                      </div>
                      <p className="text-[10px] font-black text-amber-400 uppercase tracking-[0.4em] mb-6 relative z-10">Cross-Cultural Bridge</p>
                      <p className="text-2xl text-white font-black leading-tight tracking-tight italic relative z-10">"{hybridLesson.culturalContext}"</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-full min-h-[500px] border-2 border-dashed border-slate-800/50 rounded-[4rem] flex flex-col items-center justify-center p-16 text-center group transition-all hover:border-amber-500/30">
                  <div className="w-32 h-32 bg-slate-800/50 rounded-[3rem] flex items-center justify-center mb-10 group-hover:bg-amber-500/10 transition-all duration-700 relative">
                    <Globe className="w-16 h-16 text-slate-600 group-hover:text-amber-400 transition-colors relative z-10" />
                  </div>
                  <h3 className="text-2xl font-black text-slate-500 uppercase tracking-widest">Awaiting Concept</h3>
                  <p className="text-slate-600 font-medium max-w-sm mx-auto mt-6 group-hover:text-slate-500">Select a topic and your native language to visualize the conceptual bridge.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* RESPONSIBLE AI */}
      {activeView === 'responsible' && (
        <div className="max-w-4xl mx-auto">
          <SubHeader
            title="Responsible AI"
            subtitle="Principles for ethical and effective machine-assisted learning"
            icon={ShieldAlert}
            colorClass="from-indigo-400 to-purple-500"
          />

          <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 p-12 rounded-[3.5rem] shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 blur-3xl rounded-full translate-x-20 -translate-y-20"></div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 relative z-10">
              <div className="space-y-8">
                <div>
                  <h3 className="text-xl font-black text-green-400 uppercase tracking-tighter mb-6 flex items-center gap-2">
                    <CheckCircle2 className="w-6 h-6" /> Use AI To:
                  </h3>
                  <div className="space-y-4">
                    {[
                      "Deepen conceptual understanding",
                      "Get strategic hints when stuck",
                      "Practice explaining complex topics",
                      "Verify and refine your own solutions"
                    ].map((item, i) => (
                      <div key={i} className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 flex items-center gap-4 group hover:border-green-500/30 transition-all">
                        <div className="w-8 h-8 bg-green-500/10 rounded-lg flex items-center justify-center text-green-500 font-black">
                          {i + 1}
                        </div>
                        <p className="text-slate-300 font-bold text-sm tracking-tight">{item}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-8">
                <div>
                  <h3 className="text-xl font-black text-rose-400 uppercase tracking-tighter mb-6 flex items-center gap-2">
                    <ShieldAlert className="w-6 h-6" /> Don't Use AI To:
                  </h3>
                  <div className="space-y-4">
                    {[
                      "Copy-paste answers without thinking",
                      "Bypass the cognitive struggle",
                      "Mechanically complete assignments",
                      "Replace genuine critical thinking"
                    ].map((item, i) => (
                      <div key={i} className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 flex items-center gap-4 group hover:border-rose-500/30 transition-all">
                        <div className="w-8 h-8 bg-rose-500/10 rounded-lg flex items-center justify-center text-rose-500 font-black">
                          {i + 1}
                        </div>
                        <p className="text-slate-300 font-bold text-sm tracking-tight">{item}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-12 bg-gradient-to-r from-indigo-500 to-purple-600 p-1 rounded-3xl">
              <div className="bg-slate-950 p-8 rounded-[1.4rem] flex flex-col md:flex-row items-center gap-8">
                <div className="w-20 h-20 bg-indigo-500/20 rounded-2xl flex items-center justify-center shrink-0">
                  <Lightbulb className="w-10 h-10 text-indigo-400" />
                </div>
                <div>
                  <h4 className="text-xl font-black text-white mb-2 tracking-tight">The Core Principle</h4>
                  <p className="text-slate-400 font-medium leading-relaxed">
                    AI is a high-performance <span className="text-indigo-400 font-black">learning partner</span>, not a replacement for your brain. The goal is to build genuine neurological mastery, not just finished spreadsheets.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TASK QUIZ VIEW */}
      {activeView === 'task_quiz' && (
        <div className="max-w-4xl mx-auto">
          <SubHeader
            title="Quest Mastery Quiz"
            subtitle="Prove you mastered your recently completed quests"
            icon={CheckSquare}
            colorClass="from-indigo-400 to-purple-500"
          />

          {/* Setup Phase */}
          {!taskQuiz && !quizCompleted && (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 space-y-8">
              <div className="bg-slate-800/50 backdrop-blur-sm p-10 rounded-[3rem] border border-slate-700 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 blur-3xl rounded-full translate-x-32 -translate-y-32"></div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 relative z-10">
                  <div>
                    <h3 className="text-[10px] font-black text-indigo-400 shadow-sm uppercase tracking-[0.3em] mb-6">Recently Finished Quests</h3>
                    {completedTasks.length > 0 ? (
                      <div className="space-y-3 max-h-80 overflow-y-auto pr-4 custom-scrollbar">
                        {completedTasks.map((task, i) => (
                          <div key={i} className="flex gap-4 bg-slate-900/50 p-4 rounded-2xl border border-slate-800 group hover:border-indigo-500/30 transition-colors">
                            <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center shrink-0">
                              <CheckCircle2 className="w-4 h-4 text-green-400" />
                            </div>
                            <span className="text-slate-300 font-bold text-sm leading-tight">{task}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="bg-slate-900/50 p-8 rounded-3xl border-2 border-dashed border-slate-800 text-center">
                        <p className="text-slate-500 font-medium italic">No quests finished yet. Complete some in your schedule to unlock this challenge!</p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col justify-center">
                    <h3 className="text-[10px] font-black text-indigo-400 shadow-sm uppercase tracking-[0.3em] mb-6">Select Intensity</h3>
                    <div className="grid grid-cols-3 gap-3 mb-10">
                      {(['easy', 'medium', 'hard'] as const).map(level => (
                        <button
                          key={level}
                          onClick={() => setQuizDifficulty(level)}
                          className={`px-4 py-4 rounded-2xl font-black transition-all border-2 uppercase text-[10px] tracking-widest ${quizDifficulty === level
                            ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-900/40'
                            : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-indigo-500/50'
                            }`}
                        >
                          {level}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={handleGenerateTaskQuiz}
                      disabled={loading || completedTasks.length === 0}
                      className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 disabled:from-slate-700 disabled:to-slate-800 rounded-2xl px-8 py-5 font-black text-lg transition-all active:scale-95 shadow-xl shadow-indigo-900/40 flex items-center justify-center gap-3"
                    >
                      {loading ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        <>
                          <Zap className="w-6 h-6" />
                          Launch Challenge
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Quiz Taking Phase */}
          {taskQuiz && !quizCompleted && (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 space-y-8">
              <div className="bg-slate-800/50 backdrop-blur-sm p-10 rounded-[3rem] border border-slate-700 shadow-2xl relative overflow-hidden">
                <div className="flex justify-between items-center mb-8">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.5)]"></div>
                    <h3 className="text-xl font-black text-white tracking-tight uppercase">BATTLE IN PROGRESS</h3>
                  </div>
                  <span className="text-xs font-black text-slate-500 tracking-widest uppercase bg-slate-900 px-4 py-2 rounded-full border border-slate-800">
                    Question {currentQuestionIndex + 1} / {taskQuiz.questions.length}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="h-2 bg-slate-900 rounded-full overflow-hidden mb-10 border border-slate-800 shadow-inner">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 transition-all duration-500 shadow-[0_0_15px_rgba(99,102,241,0.5)]"
                    style={{
                      width: `${((currentQuestionIndex + 1) / taskQuiz.questions.length) * 100}%`
                    }}
                  />
                </div>

                {/* Current Question */}
                {taskQuiz.questions[currentQuestionIndex] && (
                  <div className="space-y-10">
                    <div className="bg-slate-900/80 p-10 rounded-[2.5rem] border border-slate-800/50 shadow-inner relative overflow-hidden group">
                      <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
                      <p className="text-2xl font-black text-white leading-tight tracking-tight relative z-10">
                        {taskQuiz.questions[currentQuestionIndex].question}
                      </p>
                    </div>

                    {/* Options */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {taskQuiz.questions[currentQuestionIndex].options.map((option: string, idx: number) => (
                        <button
                          key={idx}
                          onClick={() => handleSelectAnswer(currentQuestionIndex, option.split(')')[0].trim())}
                          className={`group p-6 rounded-3xl text-left transition-all relative overflow-hidden border-2 flex items-center gap-4 ${taskQuizAnswers[currentQuestionIndex] === option.split(')')[0].trim()
                            ? 'bg-indigo-600/20 border-indigo-500 shadow-lg shadow-indigo-900/20 translate-x-1'
                            : 'bg-slate-900/40 border-slate-800 hover:border-slate-600'
                            }`}
                        >
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black shrink-0 transition-all ${taskQuizAnswers[currentQuestionIndex] === option.split(')')[0].trim()
                            ? 'bg-indigo-500 text-white shadow-lg'
                            : 'bg-slate-800 text-slate-500 group-hover:bg-slate-700'
                            }`}>
                            {option.split(')')[0]}
                          </div>
                          <span className={`text-lg font-bold leading-tight ${taskQuizAnswers[currentQuestionIndex] === option.split(')')[0].trim() ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                            }`}>{option.split(')')[1]?.trim() || option}</span>
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
                      <button
                        onClick={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 1))}
                        disabled={currentQuestionIndex === 0}
                        className="bg-slate-800 hover:bg-slate-700 disabled:opacity-30 p-5 rounded-2xl font-black uppercase text-xs tracking-widest transition-all"
                      >
                        Previous Phase
                      </button>
                      <button
                        onClick={() => setCurrentQuestionIndex(Math.min(taskQuiz.questions.length - 1, currentQuestionIndex + 1))}
                        disabled={currentQuestionIndex === taskQuiz.questions.length - 1}
                        className="bg-slate-800 hover:bg-slate-700 disabled:opacity-30 p-5 rounded-2xl font-black uppercase text-xs tracking-widest transition-all"
                      >
                        Next Phase
                      </button>
                      {currentQuestionIndex === taskQuiz.questions.length - 1 ? (
                        <button
                          onClick={handleSubmitQuiz}
                          disabled={loading}
                          className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 p-5 rounded-2xl font-black uppercase text-xs tracking-widest shadow-lg shadow-green-900/30 transition-all active:scale-95"
                        >
                          Finalize Challenge
                        </button>
                      ) : <div />}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Quiz Results Phase */}
          {taskQuizAnalysis && quizCompleted && (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700 space-y-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-slate-800/40 backdrop-blur-xl border border-indigo-500/30 p-12 rounded-[3.5rem] shadow-2xl text-center relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 blur-[80px] rounded-full translate-x-20 -translate-y-20 group-hover:scale-110 transition-transform duration-1000"></div>
                  <div className="relative z-10">
                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.4em] mb-6">Mastery Quotient</p>
                    <div className="relative inline-block mb-8">
                      <svg className="w-48 h-48 -rotate-90">
                        <circle cx="96" cy="96" r="88" className="stroke-slate-900 fill-none" strokeWidth="12" />
                        <circle cx="96" cy="96" r="88" className="stroke-indigo-500 fill-none transition-all duration-1000" strokeWidth="12" strokeDasharray={552.92} strokeDashoffset={552.92 * (1 - taskQuizAnalysis.percentage / 100)} strokeLinecap="round" />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-6xl font-black text-white tracking-tighter">{taskQuizAnalysis.percentage}</span>
                        <span className="text-xs font-black text-indigo-400 uppercase">%</span>
                      </div>
                    </div>
                    <div className="bg-indigo-500/20 px-8 py-3 rounded-2xl inline-block border border-indigo-500/30 shadow-lg">
                      <span className="text-sm font-black text-indigo-200 uppercase tracking-[0.2em]">{taskQuizAnalysis.performance}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-8">
                  <div className="bg-slate-800/40 backdrop-blur-xl border border-slate-700/50 p-10 rounded-[2.5rem] flex items-center gap-8 hover:bg-slate-800/60 transition-colors shadow-xl">
                    <div className="w-20 h-20 bg-emerald-500/20 rounded-3xl flex items-center justify-center shrink-0 shadow-inner">
                      <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-2">Extraction Success</p>
                      <p className="text-4xl font-black text-white tracking-tight">{taskQuizAnalysis.score} <span className="text-slate-600 text-2xl">/ {taskQuizAnalysis.totalQuestions}</span></p>
                    </div>
                  </div>
                  {taskQuizAnalysis.nextSteps && (
                    <div className="bg-indigo-500/10 border-2 border-dashed border-indigo-500/30 p-10 rounded-[2.5rem] relative group/guidance overflow-hidden">
                      <div className="absolute top-0 right-0 p-8 opacity-5 group-hover/guidance:scale-110 transition-transform">
                        <Zap className="w-24 h-24 text-indigo-400" />
                      </div>
                      <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em] mb-4">Strategic HUD Note</p>
                      <p className="text-xl text-slate-300 font-bold italic leading-tight relative z-10">"{taskQuizAnalysis.nextSteps}"</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-slate-800/40 backdrop-blur-xl border border-slate-700/50 p-12 rounded-[4rem] shadow-3xl">
                <h3 className="text-xl font-black text-white uppercase tracking-[0.3em] mb-12 border-b border-slate-700/50 pb-8 flex items-center gap-4">
                  <BarChart3 className="w-8 h-8 text-indigo-400" /> Neural Impact Analysis
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  <div className="space-y-8">
                    <h4 className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.4em] mb-6 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(52,211,153,0.6)]"></div> Fully Integrated Concepts
                    </h4>
                    <div className="space-y-3">
                      {taskQuizAnalysis.topicsExcel?.map((topic: string, i: number) => (
                        <div key={i} className="flex items-center gap-5 bg-slate-900/60 p-5 rounded-2xl border border-slate-800 group hover:border-emerald-500/30 transition-all">
                          <span className="text-slate-300 font-bold tracking-tight">{topic}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-8">
                    <h4 className="text-[10px] font-black text-orange-400 uppercase tracking-[0.4em] mb-6 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(251,146,60,0.6)]"></div> Neural Gaps Detected
                    </h4>
                    <div className="space-y-3">
                      {taskQuizAnalysis.topicsImprove?.map((topic: string, i: number) => (
                        <div key={i} className="flex items-center gap-5 bg-slate-900/60 p-5 rounded-2xl border border-slate-800 group hover:border-orange-500/30 transition-all">
                          <span className="text-slate-300 font-bold tracking-tight">{topic}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-16 bg-slate-900/80 p-10 rounded-[3rem] border border-slate-700/50 flex flex-col md:flex-row items-center gap-10 group/advice">
                  <div className="w-24 h-24 bg-indigo-500/10 rounded-[2rem] flex items-center justify-center shrink-0 shadow-inner group-hover/advice:scale-110 transition-transform duration-700">
                    <Lightbulb className="w-12 h-12 text-indigo-400" />
                  </div>
                  <div className="flex-1">
                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em] mb-3">Mastery Advice</p>
                    <p className="text-xl text-slate-300 font-medium leading-relaxed italic">
                      {(Array.isArray(taskQuizAnalysis.recommendations) ? taskQuizAnalysis.recommendations : []).slice(0, 1).map((rec: string) => rec)}
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  setTaskQuiz(null);
                  setTaskQuizAnswers({});
                  setTaskQuizAnalysis(null);
                  setQuizCompleted(false);
                  setCurrentQuestionIndex(0);
                }}
                className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-[2rem] px-10 py-6 font-black uppercase tracking-widest transition-all active:scale-[0.98] shadow-2xl flex items-center justify-center gap-4"
              >
                <RefreshCw className="w-5 h-5 text-indigo-400" />
                Relaunch Training
              </button>
            </div>
          )}

        </div>
      )}

      {/* ===================== OFFLINE MASTERY VIEW ===================== */}
      {activeView === 'offline_mastery' && (
        <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700 pb-20">
          <SubHeader
            title="Offline Mastery Hub"
            subtitle="Study your saved topics and quizzes anytime, anywhere"
            icon={HardDrive}
            colorClass="from-purple-500 to-blue-600"
          />

          {/* Controls: Always visible at the top */}
          <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-[2.5rem] border border-slate-700 shadow-2xl flex flex-col md:flex-row gap-6 items-center">
            <div className="flex-1 relative w-full">
              <Sparkles className="absolute left-5 top-5 text-purple-400 w-5 h-5" />
              <input
                type="text"
                value={offlineTopic}
                onChange={(e) => setOfflineTopic(e.target.value)}
                placeholder="Enter a topic to generate for offline (e.g. Quantum Physics)"
                className="w-full bg-slate-900/50 border-2 border-slate-700 focus:border-purple-500 rounded-[2rem] pl-14 pr-6 py-5 outline-none transition-all text-white font-bold"
              />
            </div>
            <button
              onClick={handleGenerateOffline}
              disabled={loading || !offlineTopic.trim()}
              className="px-10 py-5 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:from-slate-700 disabled:to-slate-800 rounded-[2rem] font-black text-white shadow-xl shadow-purple-900/40 transition-all active:scale-95 flex items-center gap-3 whitespace-nowrap"
            >
              {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Wifi className="w-6 h-6" />}
              Generate & Save
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Sidebar: History List */}
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-slate-800/40 backdrop-blur-sm p-6 rounded-[2.5rem] border border-slate-700/50">
                <div className="flex items-center justify-between mb-6 px-2">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <History className="w-4 h-4" /> Offline History
                  </h3>
                  <span className="bg-slate-900 text-slate-500 text-[10px] font-black px-3 py-1 rounded-full border border-slate-800">
                    {offlineHistory.length} SAVED
                  </span>
                </div>

                <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                  {offlineHistory.length === 0 ? (
                    <div className="text-center py-12 opacity-50 flex flex-col items-center gap-4">
                      <WifiOff className="w-12 h-12 text-slate-600" />
                      <p className="text-sm font-medium italic">No offline items yet.<br/>Generate a topic to start!</p>
                    </div>
                  ) : (
                    offlineHistory.map((item) => (
                      <div
                        key={item.id}
                        className={`group p-4 rounded-2xl border transition-all cursor-pointer relative overflow-hidden ${
                          selectedOfflineItem?.id === item.id
                            ? 'bg-purple-600/20 border-purple-500/50 shadow-lg'
                            : 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
                        }`}
                        onClick={() => {
                          setSelectedOfflineItem(item);
                          setOfflineViewMode('notes');
                          setCurrentQuestionIndex(0);
                          setQuizCompleted(false);
                          setOfflineQuizAnswers({});
                        }}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h4 className="text-sm font-black text-white mb-1 truncate pr-8">{item.topic}</h4>
                            <p className="text-[10px] font-bold text-slate-500 uppercase">
                              {new Date(item.timestamp).toLocaleDateString()}
                            </p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteOffline(item.id);
                            }}
                            className="absolute right-4 top-4 p-2 text-slate-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Main Content Area */}
            <div className="lg:col-span-2">
              {!selectedOfflineItem ? (
                <div className="h-full flex flex-col items-center justify-center bg-slate-800/20 rounded-[3rem] border border-dashed border-slate-700/50 p-20 text-center">
                  <div className="w-24 h-24 bg-slate-800/50 rounded-[2rem] flex items-center justify-center mb-8 shadow-inner">
                    <BookOpen className="w-10 h-10 text-slate-700" />
                  </div>
                  <h3 className="text-2xl font-black text-slate-600 mb-4">Select a Knowledge Capsule</h3>
                  <p className="text-slate-500 font-medium max-w-sm">
                    Choose a topic from your history to access notes and master quizzes without an internet connection.
                  </p>
                </div>
              ) : (
                <div className="bg-slate-800/50 backdrop-blur-sm rounded-[3rem] border border-slate-700 overflow-hidden shadow-2xl flex flex-col h-[700px]">
                  {/* View Navigation */}
                  <div className="flex bg-slate-900/50 p-4 border-b border-slate-700">
                    <button
                      onClick={() => setOfflineViewMode('notes')}
                      className={`flex-1 py-4 px-6 rounded-2xl font-black uppercase text-xs tracking-widest transition-all flex items-center justify-center gap-2 ${
                        offlineViewMode === 'notes'
                          ? 'bg-purple-600 text-white shadow-lg shadow-purple-900/40'
                          : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      <FileText className="w-4 h-4" /> Notes
                    </button>
                    <button
                      onClick={() => {
                        setOfflineViewMode('quiz');
                        setOfflineQuizAnswers({});
                        setQuizCompleted(false);
                        setCurrentQuestionIndex(0);
                      }}
                      className={`flex-1 py-4 px-6 rounded-2xl font-black uppercase text-xs tracking-widest transition-all flex items-center justify-center gap-2 ${
                        offlineViewMode === 'quiz'
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40'
                          : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      <Zap className="w-4 h-4" /> Quiz Mastery
                    </button>
                  </div>

                  {/* Dynamic Content */}
                  <div className="flex-1 overflow-y-auto p-12 custom-scrollbar">
                    {offlineViewMode === 'notes' && (
                      <div className="animate-in fade-in duration-500">
                        <div className="flex items-center gap-4 mb-10 pb-6 border-b border-slate-700/50">
                          <div className="w-12 h-12 bg-purple-500/20 rounded-2xl flex items-center justify-center">
                            <BookOpen className="w-6 h-6 text-purple-400" />
                          </div>
                          <h2 className="text-3xl font-black text-white tracking-tight">{selectedOfflineItem.topic}</h2>
                        </div>
                        <div className="prose prose-invert max-w-none prose-p:text-slate-300 prose-headings:text-white prose-strong:text-purple-400 prose-code:bg-slate-900 prose-code:text-pink-400 prose-code:px-2 prose-code:py-1 prose-code:rounded whitespace-pre-wrap">
                          {selectedOfflineItem.notes}
                        </div>
                      </div>
                    )}

                    {offlineViewMode === 'quiz' && (
                      <div className="animate-in fade-in duration-500 h-full">
                        {!quizCompleted ? (
                          <div className="flex flex-col h-full">
                            <div className="mb-10 flex justify-between items-center">
                              <h3 className="text-xl font-black text-white tracking-tight uppercase">OFFLINE CHALLENGE</h3>
                              <span className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] bg-blue-500/10 px-4 py-2 rounded-full border border-blue-500/20">
                                QUESTION {currentQuestionIndex + 1} OF {selectedOfflineItem.quiz.questions.length}
                              </span>
                            </div>

                            <div className="h-1 bg-slate-900 rounded-full mb-12 overflow-hidden border border-slate-800">
                              <div
                                className="h-full bg-gradient-to-r from-purple-500 to-blue-500 transition-all duration-500 shadow-[0_0_15px_rgba(99,102,241,0.5)]"
                                style={{ width: `${((currentQuestionIndex + 1) / (selectedOfflineItem.quiz.questions.length || 1)) * 100}%` }}
                              />
                            </div>

                            <div className="bg-slate-900/60 p-10 rounded-[2.5rem] border border-slate-800/50 shadow-inner mb-10">
                              <p className="text-2xl font-black text-white leading-tight">
                                {selectedOfflineItem.quiz.questions[currentQuestionIndex].question}
                              </p>
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                              {selectedOfflineItem.quiz.questions[currentQuestionIndex].options.map((option: string, idx: number) => {
                                // Robust parsing for "A) Text" or just "Text"
                                const optionPrefixes = ['A', 'B', 'C', 'D', 'E', 'F'];
                                const match = option.match(/^([A-Z])[\)\.]\s*(.*)/i);
                                const optionKey = match ? match[1].toUpperCase() : optionPrefixes[idx];
                                const cleanOptionText = match ? match[2] : option;
                                
                                const isSelected = offlineQuizAnswers[currentQuestionIndex] === optionKey;
                                return (
                                  <button
                                    key={idx}
                                    onClick={() => setOfflineQuizAnswers(prev => ({ ...prev, [currentQuestionIndex]: optionKey }))}
                                    className={`p-6 rounded-3xl text-left transition-all border-2 font-bold flex items-center gap-5 group ${
                                      isSelected
                                        ? 'bg-blue-600/20 border-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.2)] translate-x-1'
                                        : 'bg-slate-900/40 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
                                    }`}
                                  >
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border-2 transition-all ${
                                      isSelected ? 'bg-blue-50 border-white/20 text-blue-600' : 'bg-slate-800 border-slate-700 text-slate-400 group-hover:bg-slate-700 group-hover:text-slate-200'
                                    }`}>
                                      <span className="text-sm font-black">{optionKey}</span>
                                    </div>
                                    <span className={`text-lg transition-colors ${isSelected ? 'text-white' : 'text-slate-300 group-hover:text-white'}`}>
                                      {cleanOptionText}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            <div className="mt-auto pt-10 flex gap-4">
                              {currentQuestionIndex > 0 && (
                                <button
                                  onClick={() => setCurrentQuestionIndex(prev => prev - 1)}
                                  className="flex-1 py-5 bg-slate-800 rounded-2xl font-black uppercase text-xs tracking-widest text-white hover:bg-slate-700 transition-all"
                                >
                                  Previous
                                </button>
                              )}
                              {currentQuestionIndex < selectedOfflineItem.quiz.questions.length - 1 ? (
                                <button
                                  onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
                                  disabled={!offlineQuizAnswers[currentQuestionIndex]}
                                  className="flex-1 py-5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:from-slate-700 disabled:shadow-none rounded-2xl font-black uppercase text-xs tracking-widest text-white shadow-xl shadow-blue-900/20 transition-all active:scale-95"
                                >
                                  Next Strategy
                                </button>
                              ) : (
                                <button
                                  onClick={() => {
                                    setQuizCompleted(true);
                                    const correct = selectedOfflineItem.quiz.questions.filter((q: any, i: number) => offlineQuizAnswers[i] === q.correctAnswer).length;
                                    setNotification({ message: `🏆 Challenge Complete! Final Score: ${correct}/${selectedOfflineItem.quiz.questions.length}`, type: 'success' });
                                  }}
                                  disabled={!offlineQuizAnswers[currentQuestionIndex]}
                                  className="flex-1 py-5 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 disabled:from-slate-700 rounded-2xl font-black uppercase text-xs tracking-widest text-white shadow-xl shadow-emerald-900/20 transition-all active:scale-95"
                                >
                                  Analyze Performance
                                </button>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center h-full text-center space-y-10 animate-in zoom-in-95 duration-700">
                            <div className="relative">
                              <div className="w-40 h-40 bg-emerald-500/20 rounded-[3rem] flex items-center justify-center mb-4 border border-emerald-500/30">
                                <CheckCircle2 className="w-24 h-24 text-emerald-400" />
                              </div>
                              <div className="absolute -top-4 -right-4 w-12 h-12 bg-yellow-500 rounded-2xl flex items-center justify-center shadow-lg animate-bounce">
                                <Zap className="w-6 h-6 text-white" />
                              </div>
                            </div>

                            <div>
                              <h2 className="text-5xl font-black text-white tracking-tighter mb-2">TRAINING COMPLETE</h2>
                              <p className="text-slate-500 font-bold uppercase tracking-[0.3em]">Synaptic Integration Level: {
                                Math.round((selectedOfflineItem.quiz.questions.filter((q: any, i: number) => offlineQuizAnswers[i] === q.correctAnswer).length / (selectedOfflineItem.quiz.questions.length || 1)) * 100)
                              }%</p>
                            </div>

                            <div className="grid grid-cols-2 gap-6 w-full max-w-md">
                              <div className="bg-slate-900/50 p-6 rounded-3xl border border-slate-800">
                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Correct</p>
                                <p className="text-3xl font-black text-emerald-400">{selectedOfflineItem.quiz.questions.filter((q: any, i: number) => offlineQuizAnswers[i] === q.correctAnswer).length}</p>
                              </div>
                              <div className="bg-slate-900/50 p-6 rounded-3xl border border-slate-800">
                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Total</p>
                                <p className="text-3xl font-black text-blue-400">{selectedOfflineItem.quiz.questions.length}</p>
                              </div>
                            </div>

                            {/* Neural Review Matrix */}
                            <div className="w-full max-w-3xl mt-12 space-y-6 text-left">
                              <div className="flex items-center justify-between mb-8 px-4">
                                <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.3em] flex items-center gap-3">
                                  <Search className="w-4 h-4 text-purple-400" /> Neural Review Matrix
                                </h3>
                                <div className="flex gap-4">
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                                    <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Integrated</span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-red-500"></div>
                                    <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Conflict</span>
                                  </div>
                                </div>
                              </div>

                              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-4 custom-scrollbar">
                                {selectedOfflineItem.quiz.questions.map((q: any, i: number) => {
                                  const isCorrect = offlineQuizAnswers[i] === q.correctAnswer;
                                  return (
                                    <div key={i} className={`group p-8 rounded-[2.5rem] border-2 transition-all relative overflow-hidden ${
                                      isCorrect 
                                        ? 'bg-emerald-500/5 border-emerald-500/10 hover:border-emerald-500/30' 
                                        : 'bg-red-500/5 border-red-500/10 hover:border-red-500/30'
                                    }`}>
                                      <div className={`absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity`}>
                                        {isCorrect ? <CheckCircle2 className="w-16 h-16 text-emerald-500" /> : <AlertCircle className="w-16 h-16 text-red-500" />}
                                      </div>
                                      
                                      <div className="flex items-start gap-6 relative z-10">
                                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 font-black text-sm shadow-lg ${
                                          isCorrect ? 'bg-emerald-500 text-white shadow-emerald-900/40' : 'bg-red-500 text-white shadow-red-900/40'
                                        }`}>
                                          {i + 1}
                                        </div>
                                        <div className="flex-1">
                                          <p className="text-lg font-bold text-white mb-6 leading-tight tracking-tight">{q.question}</p>
                                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className={`${isCorrect ? 'bg-emerald-900/20' : 'bg-red-900/20'} p-5 rounded-2xl border ${isCorrect ? 'border-emerald-500/20' : 'border-red-500/20'}`}>
                                              <p className={`text-[8px] font-black uppercase tracking-[0.2em] mb-2 ${isCorrect ? 'text-emerald-400' : 'text-red-400'}`}>User Analysis</p>
                                              <p className={`text-sm font-black ${isCorrect ? 'text-emerald-200' : 'text-red-200'}`}>
                                                {offlineQuizAnswers[i] || 'PROTOCOL BYPASS: NO DATA'}
                                              </p>
                                            </div>
                                            {!isCorrect && (
                                              <div className="bg-emerald-900/20 p-5 rounded-2xl border border-emerald-500/20">
                                                <p className="text-[8px] font-black text-emerald-400 uppercase tracking-[0.2em] mb-2">Neural Solution</p>
                                                <p className="text-sm font-black text-emerald-200">{q.correctAnswer}</p>
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            <button
                              onClick={() => {
                                setQuizCompleted(false);
                                setOfflineQuizAnswers({});
                                setCurrentQuestionIndex(0);
                              }}
                              className="w-full max-w-sm py-5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-2xl font-black uppercase text-xs tracking-widest text-white transition-all active:scale-95"
                            >
                              Reset Neural Load
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
