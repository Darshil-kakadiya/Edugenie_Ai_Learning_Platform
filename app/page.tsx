"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { Loader2 } from 'lucide-react';

import dynamic from 'next/dynamic';

// Layer 3: Safe Dynamic Imports
const Sidebar = dynamic(() => import('./components/Sidebar'), { ssr: false });
const DashboardContent = dynamic(() => import('./components/DashboardContent'), { 
  loading: () => <div className="h-full w-full flex items-center justify-center"><Loader2 className="animate-spin text-indigo-500" /></div> 
});
const AITutorContent = dynamic(() => import('@/src/features/ai-chat/AITutorContent'), { 
  loading: () => <div className="h-full w-full flex items-center justify-center p-8 text-slate-400">Loading AI Tutor...</div> 
});
const CourseContent = dynamic(() => import('@/src/features/management/CourseContent'));
const ScheduleContent = dynamic(() => import('@/src/features/management/ScheduleContent'));
const PomodoroContent = dynamic(() => import('@/src/features/management/PomodoroContent'));
const PdfTutorContent = dynamic(() => import('@/src/features/quiz/pdf_tutorContent'));
const QuizContent = dynamic(() => import('@/src/features/quiz/QuizContent'));
const SkillsContent = dynamic(() => import('@/src/features/management/SkillsContent'));
const NotesLLM = dynamic(() => import('@/src/features/ai-chat/notesllm'));
const MathQuizFromPDFContent = dynamic(() => import('@/src/features/quiz/MathQuizFromPDFContent'));
const SmartLearningHub = dynamic(() => import('@/src/features/learning-hub/SmartLearningHub'));
const AdvancedSmartLearningHub = dynamic(() => import('@/src/features/learning-hub/AdvancedSmartLearningHub'));
const NotesAgentContent = dynamic(() => import('@/src/features/learning-hub/NotesAgentContent'), {
  loading: () => <div className="h-full w-full flex items-center justify-center p-8 text-slate-400">Initializing Notes Agent...</div>
});

type ViewType = 'dashboard' | 'tutor' | 'courses' | 'schedule' | 'pomodoro' | 'quiz' | 'pdf_tutor' | 'skills' | 'notes_llm' | 'math_quiz_pdf' | 'smart_learning' | 'advanced_smart_learning' | 'notes_agent';

export default function DashboardPage() {
  const router = useRouter();

  // --- STATE ---
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<ViewType>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true); // Default open

  // --- AUTH CHECK ---
  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();

        if (!session) {
          // No session? Redirect to login
          router.replace('/login');
        } else {
          // Session exists? Load user
          setUser(session.user);

          // Check if returning from Google OAuth
          const params = new URLSearchParams(window.location.search);
          const viewParam = params.get('view') as ViewType;
          const googleStatus = params.get('google');

          // Only change view if OAuth was successful
          if (googleStatus === 'connected' && viewParam && ['dashboard', 'tutor', 'courses', 'schedule', 'pomodoro', 'quiz', 'pdf_tutor', 'skills', 'notes_llm', 'math_quiz_pdf', 'smart_learning', 'advanced_smart_learning', 'notes_agent'].includes(viewParam)) {
            setView(viewParam);
            // Clean up URL
            window.history.replaceState({}, '', '/');
          } else {
            const storedView = localStorage.getItem('dashboardView') as ViewType | null;
            if (storedView && ['dashboard', 'tutor', 'courses', 'schedule', 'pomodoro', 'quiz', 'pdf_tutor', 'skills', 'notes_llm', 'math_quiz_pdf', 'smart_learning', 'advanced_smart_learning', 'notes_agent'].includes(storedView)) {
              setView(storedView);
            }
          }

          // Optional: Check cookie fallback if you rely on it
          if (typeof document !== 'undefined') {
            const cookieCheck = document.cookie.includes('ai_user_email');
            if (!cookieCheck) {
              // Set cookies if missing (for middleware parity)
              document.cookie = `ai_user_email=${session.user.email}; path=/; max-age=86400`;
            }
          }
        }
      } catch (error) {
        console.error("Auth Error:", error);
        router.replace('/login');
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, [router]);

  useEffect(() => {
    localStorage.setItem('dashboardView', view);
  }, [view]);

  // --- LOGOUT HANDLER ---
  const handleLogout = async () => {
    await supabase.auth.signOut();
    // Clear cookies
    document.cookie = 'ai_user_name=; path=/; max-age=0';
    document.cookie = 'ai_user_email=; path=/; max-age=0';
    router.push('/login');
  };

  // --- RENDER LOADING ---
  if (loading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-50">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-600 mb-4" />
        <p className="text-slate-500 font-medium">Verifying access...</p>
      </div>
    );
  }

  // --- RENDER MAIN UI ---
  if (!user) return null; // Prevent flash before redirect

  return (
    // ROOT: Flex row, fixed height
    <div className="flex h-screen w-full bg-slate-50 text-slate-900 overflow-hidden">

      {/* 1. SIDEBAR (Flex Item) */}
      {/* It will resize, pushing the main content */}
      <Sidebar
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
        view={view}
        setView={setView}
        user={user}
        handleLogout={handleLogout}
      />

      {/* 2. CONTENT AREA (Flex Grow) */}
      {/* Uses flex-1 to fill remaining space */}
      <main className="flex-1 h-full relative overflow-y-auto lg:overflow-hidden flex flex-col transition-all duration-300">

        {/* VIEW RENDERER */}
        <div className="flex-1 h-full w-full relative">
          {view === 'dashboard' && (
            <div className="h-full w-full overflow-y-auto p-4 md:p-8 custom-scrollbar">
              <DashboardContent user={user} onViewSchedule={() => setView('schedule')} />
            </div>
          )}

          {view === 'tutor' && (
            <div className="h-full w-full overflow-y-auto custom-scrollbar">
              <AITutorContent user={user} />
            </div>
          )}

          {view === 'courses' && (
            <div className="h-full w-full overflow-y-auto custom-scrollbar">
              <CourseContent />
            </div>
          )}

          {view === 'schedule' && (
            <div className="h-full w-full overflow-y-auto custom-scrollbar">
              <ScheduleContent />
            </div>
          )}
          
          {view === 'pomodoro' && (
            <div className="h-full w-full overflow-y-auto custom-scrollbar">
              <PomodoroContent />
            </div>
          )}
          
          {view === 'pdf_tutor' && (
            <div className="h-full w-full overflow-y-auto custom-scrollbar">
              <PdfTutorContent />
            </div>
          )}
          
          {view === 'quiz' && (
            <div className="h-full w-full overflow-y-auto custom-scrollbar">
              <QuizContent />
            </div>
          )}
          
          {view === 'skills' && (
            <div className="h-full w-full overflow-y-auto custom-scrollbar">
              <SkillsContent user={user} />
            </div>
          )}
          
          {view === 'notes_llm' && (
            <div className="h-full w-full overflow-y-auto custom-scrollbar">
              <NotesLLM />
            </div>
          )}
          
          {view === 'math_quiz_pdf' && (
            <div className="h-full w-full overflow-y-auto custom-scrollbar">
              <MathQuizFromPDFContent />
            </div>
          )}
          
          {view === 'smart_learning' && (
            <div className="h-full w-full overflow-y-auto custom-scrollbar">
              <SmartLearningHub />
            </div>
          )}
          
          {view === 'advanced_smart_learning' && (
            <div className="h-full w-full overflow-y-auto custom-scrollbar">
              <AdvancedSmartLearningHub user={user} />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}