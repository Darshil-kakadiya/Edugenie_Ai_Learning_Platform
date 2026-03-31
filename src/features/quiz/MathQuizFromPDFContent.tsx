"use client";
import React, { useState, useRef, useEffect } from 'react';
import {
  Upload, FileText, X, Send, Loader2, CheckCircle2,
  XCircle, RefreshCcw, Target, Lightbulb, AlertCircle, ArrowLeft,
  Download, Brain, TrendingUp, Zap, Check
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import NotificationOverlay, { NotificationType } from "@/app/components/NotificationOverlay";

interface UploadedFile {
  id: string;
  name: string;
  content?: string;
  uploadedAt: Date;
  file_size?: number;
  isScanned?: boolean;
  pageImages?: string[];
}

interface Question {
  id: number;
  type: 'mcq' | 'true_false' | 'short_answer' | 'fill_blank';
  question: string;
  options?: Record<string, string>; // Only for mcq/true_false
  correctAnswer: string;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  source_context?: string;
}

interface Quiz {
  title: string;
  pdfTopic: string;
  concepts: string[];
  questions: Question[];
  analysis?: any;
  isFromPDF: boolean;
}

interface Report {
  summary: string;
  conceptsMastered: string[];
  conceptsToImprove: string[];
  strengths: string[];
  weaknesses: string[];
  focusRecommendations: string[];
  overallGrade: string;
  nextSteps: string[];
  progressNote: string;
  score?: number;
}

export default function MathQuizFromPDFContent() {
  // --- STATE ---
  const [user, setUser] = useState<any>(null);
  const [view, setView] = useState<'upload' | 'quiz' | 'report'>('upload');

  // PDF Upload State
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<UploadedFile | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Quiz Generation State
  const [difficulty, setDifficulty] = useState('medium');
  const [numQuestions, setNumQuestions] = useState(5);
  const [quizType, setQuizType] = useState('mixed');
  const [topic, setTopic] = useState('');
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [report, setReport] = useState<Report | null>(null);

  // Behavioral Tracking
  const [startTime, setStartTime] = useState<number | null>(null);
  const [mistakeTimestamps, setMistakeTimestamps] = useState<number[]>([]);

  // UI State
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [loadingFileId, setLoadingFileId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const showNotification = (message: string, type: NotificationType = 'info') => {
    setNotification({ message, type });
  };

  // --- INITIAL LOAD ---
  useEffect(() => {
    const init = async () => {
      setLoadingFiles(true);
      setLoadError(null);
      try {
        const userPromise = supabase.auth.getUser();
        const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500));
        const userResult = await Promise.race([userPromise, timeoutPromise]);

        if (userResult && 'data' in userResult && userResult.data?.user) {
          setUser(userResult.data.user);
          await loadPDFsFromDatabase(userResult.data.user.id);
        } else {
          setLoadingFiles(false);
          setUploadedFiles([]);
        }
      } catch (error) {
        console.warn('Auth init failed:', error);
        setLoadingFiles(false);
        setUploadedFiles([]);
        setLoadError('Could not load account session.');
      }
    };
    init();
  }, []);

  const loadPDFsFromDatabase = async (uid: string) => {
    try {
      setLoadingFiles(true);
      setLoadError(null);

      if (!uid || !uid.includes('-')) {
        setUploadedFiles([]);
        return;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const { data, error } = await supabase
        .from('pdfs')
        .select('id, file_name, uploaded_at, file_size, is_scanned')
        .eq('user_id', uid)
        .abortSignal(controller.signal)
        .order('uploaded_at', { ascending: false });

      clearTimeout(timeout);

      if (error) {
        // Handle migration transition: if is_scanned doesn't exist yet, try basic select
        if (error.code === '42703' || error.message?.includes('is_scanned')) {
          console.warn('Migration not applied yet, falling back to basic select');
          const { data: fallbackData, error: fallbackError } = await supabase
            .from('pdfs')
            .select('id, file_name, uploaded_at, file_size')
            .eq('user_id', uid)
            .order('uploaded_at', { ascending: false });
          
          if (fallbackError) {
             setLoadError('Could not load PDFs right now.');
             return;
          }
          
          if (fallbackData) {
            setUploadedFiles(fallbackData.map(pdf => ({
              id: pdf.id,
              name: pdf.file_name,
              uploadedAt: new Date(pdf.uploaded_at),
              file_size: pdf.file_size,
              isScanned: false
            })));
            return;
          }
        }
        
        console.warn('Database query failed:', error);
        setUploadedFiles([]);
        setLoadError('Could not load PDFs right now.');
        return;
      }

      if (data && data.length > 0) {
        const files: UploadedFile[] = data.map(pdf => ({
          id: pdf.id,
          name: pdf.file_name,
          uploadedAt: new Date(pdf.uploaded_at),
          file_size: pdf.file_size,
          isScanned: pdf.is_scanned
        }));
        setUploadedFiles(files);
      } else {
        setUploadedFiles([]);
      }
    } catch (error) {
      console.warn('Error loading PDFs:', error);
      setUploadedFiles([]);
      setLoadError('Loading timed out. Please retry.');
    } finally {
      setLoadingFiles(false);
    }
  };

  const fetchFileContent = async (fileId: string): Promise<string | null> => {
    if (!user?.id) return null;

    let { data, error }: any = await supabase
      .from('pdfs')
      .select('content, page_images')
      .eq('id', fileId)
      .eq('user_id', user.id)
      .single();

    if (error && (error.code === '42703' || error.message?.includes('page_images'))) {
      const fallbackResult = await supabase
        .from('pdfs')
        .select('content')
        .eq('id', fileId)
        .eq('user_id', user.id)
        .single();
      data = fallbackResult.data;
      error = fallbackResult.error;
    }

    if (error) throw error;

    // Update the local file object with images if they exist
    if (data?.page_images && Array.isArray(data.page_images)) {
      setUploadedFiles(prev => prev.map(f => 
        (f.id === fileId ? { ...f, pageImages: data.page_images } : f)
      ));
      if (selectedFile?.id === fileId) {
        setSelectedFile(prev => prev ? { ...prev, pageImages: data.page_images } : null);
      }
    }

    return data?.content || null;
  };

  const selectPDFFile = async (file: UploadedFile) => {
    if (file.content) {
      setSelectedFile(file);
      return;
    }

    try {
      setLoadingFileId(file.id);
      const content = await fetchFileContent(file.id);
      if (!content) {
        showNotification('Could not open PDF content', 'error');
        return;
      }

      const hydrated = { ...file, content };
      setUploadedFiles(prev => prev.map(f => (f.id === file.id ? hydrated : f)));
      setSelectedFile(hydrated);
    } catch (error) {
      console.error('Error loading PDF content:', error);
      showNotification('Failed to load PDF content', 'error');
    } finally {
      setLoadingFileId(null);
    }
  };

  const ensureSelectedFileHasContent = async (): Promise<UploadedFile | null> => {
    if (!selectedFile) return null;

    if (selectedFile.content && selectedFile.content.trim().length > 0) {
      return selectedFile;
    }

    try {
      setLoadingFileId(selectedFile.id);
      const content = await fetchFileContent(selectedFile.id);
      if (!content || content.trim().length === 0) {
        showNotification('Could not open PDF content', 'error');
        return null;
      }

      const hydrated = { ...selectedFile, content };
      setSelectedFile(hydrated);
      setUploadedFiles(prev => prev.map(f => (f.id === hydrated.id ? hydrated : f)));
      return hydrated;
    } catch (error) {
      console.error('Error loading PDF content:', error);
      showNotification('Failed to load PDF content', 'error');
      return null;
    } finally {
      setLoadingFileId(null);
    }
  };

  const renderPagesToImages = async (file: File, maxPages: number = 10): Promise<string[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const typedarray = new Uint8Array(e.target?.result as ArrayBuffer);
          const pdfjsLib = await import('pdfjs-dist');
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

          const pdf = await pdfjsLib.getDocument(typedarray).promise;
          const images: string[] = [];
          const numPages = Math.min(pdf.numPages, maxPages);

          for (let i = 1; i <= numPages; i++) {
            const page = await pdf.getPage(i);
            const viewport = page.getViewport({ scale: 1.2 });
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.height = viewport.height;
            canvas.width = viewport.width;

            if (context) {
              await page.render({ canvasContext: context, viewport, canvas }).promise;
              images.push(canvas.toDataURL('image/jpeg', 0.8));
            }
          }
          resolve(images);
        } catch (error) {
          console.error('PDF rendering error:', error);
          reject(error);
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  };

  const extractTextFromPDF = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const typedarray = new Uint8Array(e.target?.result as ArrayBuffer);
          const pdfjsLib = await import('pdfjs-dist');
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

          const pdf = await pdfjsLib.getDocument(typedarray).promise;
          let fullText = '';
          let actualTextLength = 0;
          
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            
            // Smarter text reconstruction
            let pageText = '';
            let lastItem: any = null;
            
            for (const item of textContent.items as any[]) {
              if (lastItem) {
                // Check if on a different line (vertical distance > 2 units)
                const isNewResponseLine = Math.abs(item.transform[5] - lastItem.transform[5]) > 2;
                
                if (isNewResponseLine) {
                  pageText += '\n';
                } else {
                  // Check horizontal gap to add spaces between words
                  const horizontalGap = item.transform[4] - (lastItem.transform[4] + lastItem.width);
                  if (horizontalGap > 1) {
                    pageText += ' ';
                  }
                }
              }
              pageText += item.str;
              lastItem = item;
            }
            
            actualTextLength += pageText.trim().length;
            fullText += `[Page ${i}]\n${pageText}\n\n`;
          }

          if (actualTextLength < 25) {
            resolve('__EMPTY_OR_SCANNED_PDF__');
          } else {
            const sanitizedText = fullText.trim().replace(/\u0000/g, '');
            resolve(sanitizedText);
          }
        } catch (error) {
          console.error('PDF parsing error:', error);
          reject(error);
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  };

  const isScannedPDF = (content: string | undefined): boolean => {
    if (!content) return true;
    if (content === '__EMPTY_OR_SCANNED_PDF__') return true;
    // Robust check: Remove [Page X] markers and check if actual content is substantial
    const cleaned = content.replace(/\[Page \d+\]/g, '').trim();
    return cleaned.length < 50; // Threshold for "garbage" or empty text
  };

  const handleFileUpload = async (file: File) => {
    if (file.type !== 'application/pdf') {
      showNotification('Please upload only PDF files', 'error');
      return;
    }

    try {
      setLoading(true);
      const text = await extractTextFromPDF(file);
      const isScanned = isScannedPDF(text);
      let pageImages: string[] = [];
      
      if (isScanned) {
        showNotification('Scanned PDF detected. Processing for visual analysis...', 'info');
        pageImages = await renderPagesToImages(file);
      }

      let newFile: UploadedFile;

      // Handle guest uploads in memory to avoid Supabase UUID type errors
      if (!user || !user.id || !user.id.includes('-')) {
        newFile = {
          id: `guest_${Math.random().toString(36).substring(2, 9)}`,
          name: file.name,
          content: text,
          isScanned,
          pageImages,
          uploadedAt: new Date(),
          file_size: file.size
        };
      } else {
        let { data, error }: any = await supabase
          .from('pdfs')
          .insert([
            {
              user_id: user.id,
              file_name: file.name,
              content: text,
              file_size: file.size,
              is_scanned: isScanned,
              page_images: pageImages
            }
          ])
          .select()
          .single();

        if (error && (error.code === '42703' || error.message?.includes('is_scanned'))) {
           console.warn('Migration not applied, retrying basic insert');
           const fallbackResult = await supabase
            .from('pdfs')
            .insert([
              {
                user_id: user.id,
                file_name: file.name,
                content: text,
                file_size: file.size
              }
            ])
            .select()
            .single();
           data = fallbackResult.data;
           error = fallbackResult.error;
        }

        if (error) throw error;

        newFile = {
          id: data.id,
          name: data.file_name,
          content: data.content,
          isScanned: isScanned, // Use local variable
          pageImages: pageImages, // Use local variable
          uploadedAt: new Date(data.uploaded_at),
          file_size: data.file_size
        };
      }

      setUploadedFiles(prev => [newFile, ...prev]);
      setSelectedFile(newFile);
      showNotification(isScanned ? 'PDF uploaded (Visual OCR active)' : 'PDF uploaded successfully!', 'success');
    } catch (error: any) {
      console.error('Error uploading file:', error?.message || error);
      showNotification('Failed to upload PDF', 'error');
    } finally {
      setLoading(false);
    }
  };

  const generateMathQuiz = async () => {
    if (!selectedFile) {
      showNotification('Please select a PDF file', 'error');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const fileForQuiz = await ensureSelectedFileHasContent();
      if (!fileForQuiz) {
        setLoading(false);
        return;
      }

      // Handle scanned PDF using robust detector
      const isScanned = fileForQuiz.isScanned || isScannedPDF(fileForQuiz.content);
      
      if (isScanned) {
        // Validation: Do we have images for the scanned file?
        if (!fileForQuiz.pageImages || fileForQuiz.pageImages.length === 0) {
          showNotification('This is a scanned PDF from a previous session. Please re-upload it to generate a quiz!', 'error');
          setLoading(false);
          return;
        }

        const response = await fetch('/api/chat-pdf-multimodal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: `Generate ${numQuestions} ${quizType} quiz questions from this scanned document. Return ONLY a valid JSON object with a "questions" array. Each question must have: id, type ("mcq", "true_false", "short_answer", or "fill_blank"), question, options (A,B,C,D), correctAnswer (A,B,C or D), explanation, and difficulty.`,
            fileNames: fileForQuiz.name,
            images: (fileForQuiz.pageImages || []).slice(0, 5),
            conversationHistory: []
          })
        });

        const data = await response.json();
        if (!data.response) {
          if (data.error) throw new Error(data.error);
          throw new Error('No response received from Visual Intelligence engine.');
        }

        // Since Gemini might return a conversational response, we try to extract JSON from it
        if (data.response) {
          try {
            // Find JSON in response
            const jsonMatch = data.response.match(/\{[\s\S]*\}/);
            const quizJSON = JSON.parse(jsonMatch ? jsonMatch[0] : data.response);
            
            if (quizJSON.questions) {
              setQuiz({
                title: `${fileForQuiz.name} (Visual Quiz)`,
                pdfTopic: topic || "Educational Content",
                concepts: ["Visual Analysis"],
                questions: quizJSON.questions,
                isFromPDF: true
              });
              setUserAnswers({});
              setCurrentQIndex(0);
              setStartTime(Date.now());
              setView('quiz');
              return;
            }
          } catch (e) {
            console.error('Failed to parse Gemini quiz JSON:', e);
          }
          
          // Fallback if JSON parsing fails
          setQuiz({
            title: "Scanned PDF Analysis",
            pdfTopic: "Educational Content",
            concepts: ["Visual Analysis"],
            questions: [
               { id: 1, type: "mcq", question: "The AI has analyzed the scanned document visually. Here is its assessment of the content. Click 'Submit' to review the full explanation.", options: {A: "Continue to Analysis", B: "Try Text PDF", C: "More Info", D: "Back"}, correctAnswer: "A", explanation: data.response, difficulty: "medium" }
            ],
            isFromPDF: true
          });
          setUserAnswers({ 0: "A" });
          setView('quiz');
        }
        return;
      }

      const response = await fetch('/api/generate-math-quiz-from-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          pdfId: fileForQuiz.id,
          pdfContent: fileForQuiz.content,
          difficulty,
          numQuestions: parseInt(numQuestions.toString()),
          quizType,
          userId: user?.id
        })
      });

      if (!response.ok) {
        throw new Error('Failed to generate quiz from PDF');
      }

      const data = await response.json();
      if (data.questions && data.questions.length > 0) {
        setQuiz(data);
        setUserAnswers({});
        setCurrentQIndex(0);
        setStartTime(Date.now());
        setMistakeTimestamps([]);
        setView('quiz');
      } else if (data.error) {
        throw new Error(data.error);
      } else {
        throw new Error('No questions generated');
      }
    } catch (e: any) {
      const errorMessage = e?.message || 'Failed to generate math quiz. Try a different PDF.';
      setError(errorMessage);
      showNotification(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  const submitQuiz = async () => {
    if (!quiz) return;

    setAnalyzing(true);
    const score = quiz.questions.filter((q, i) => {
      const userAns = (userAnswers[i] || "").trim().toLowerCase();
      const correctAns = (q.correctAnswer || "").trim().toLowerCase();
      return userAns === correctAns;
    }).length;

    // Calculate Behavioral Metrics
    const now = Date.now();
    const sessionDuration = startTime ? Math.floor((now - startTime) / 1000) : 0;

    // Rapid wrong answers: > 5 in last 3 minutes
    const threeMinutesAgo = now - (3 * 60 * 1000);
    const recentMistakes = mistakeTimestamps.filter(t => t > threeMinutesAgo).length;
    const rapidWrongAnswers = recentMistakes >= 5;

    try {
      const response = await fetch('/api/generate-math-quiz-from-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'analyze',
          pdfId: selectedFile?.id,
          quizData: quiz,
          userAnswers,
          userId: user?.id,
          behaviorMetrics: {
            sessionDuration,
            mistakeCount: mistakeTimestamps.length,
            rapidWrongAnswers,
            recentMistakeCount: recentMistakes
          }
        })
      });

      if (!response.ok) {
        throw new Error('Failed to analyze quiz results');
      }

      const analysisData = await response.json();
      setReport({ ...analysisData, score });

      // Save to database
      if (user) {
        await supabase.from('quiz_results').insert({
          user_id: user.id,
          topic: `Smart Quiz from PDF: ${selectedFile?.name || 'Unknown'}`,
          score,
          total_questions: quiz.questions.length,
          quiz_data: quiz,
          user_answers: userAnswers,
          ai_analysis: analysisData
        });
      }

      setView('report');
      showNotification('Quiz completed! Check your analysis below.', 'success');
    } catch (e: any) {
      const errorMessage = e?.message || 'Failed to analyze quiz';
      setError(errorMessage);
      showNotification(errorMessage, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const resetQuiz = () => {
    setQuiz(null);
    setUserAnswers({});
    setReport(null);
    setCurrentQIndex(0);
    setView('upload');
  };

  // --- RENDER: UPLOAD VIEW ---
  if (view === 'upload') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-6">
        <div className="max-w-4xl mx-auto">
          {/* Notification */}
          {notification && (
            <NotificationOverlay
              open={true}
              message={notification.message}
              type={notification.type}
              onClose={() => setNotification(null)}
            />
          )}

          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg">
                <Brain className="text-white w-6 h-6" />
              </div>
              <h1 className="text-4xl font-bold text-white">Smart PDF Quiz Generator</h1>
            </div>
            <p className="text-slate-300">Advanced AI analyzes your PDF to create targeted quizzes with multiple question formats</p>
          </div>

          {/* Main Content */}
          <div className="grid md:grid-cols-3 gap-6">
            {/* Upload Section */}
            <div className="md:col-span-2 space-y-6">
              {/* File Upload Area */}
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${isDragging
                  ? 'border-purple-500 bg-purple-500/10'
                  : 'border-slate-600 hover:border-purple-500 bg-slate-800/50'
                  }`}
                onDragOver={() => setIsDragging(true)}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const files = e.dataTransfer.files;
                  if (files.length > 0) handleFileUpload(files[0]);
                }}
              >
                <Upload className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                <p className="text-white font-semibold mb-2">Drop your PDF here</p>
                <p className="text-slate-400 text-sm mb-4">or</p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-6 py-2 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-lg hover:from-purple-600 hover:to-blue-600 transition-all font-medium"
                >
                  Choose File
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
                  }}
                  className="hidden"
                />
              </div>

              {/* Selected File */}
              {selectedFile && (
                <div className="bg-slate-800 border border-purple-500/30 rounded-lg p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText className="text-purple-400 w-5 h-5" />
                    <div>
                      <p className="text-white font-medium">{selectedFile.name}</p>
                      <p className="text-xs text-slate-400">{(selectedFile.file_size || 0) / 1024 / 1024 < 0.01 ? '< 0.01' : ((selectedFile.file_size || 0) / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedFile(null)}
                    className="p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-400"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              )}

              {/* Quiz Configuration */}
              {selectedFile && (
                <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 space-y-4">
                  <h3 className="text-white font-semibold flex items-center gap-2">
                    <Target className="w-5 h-5 text-purple-400" />
                    Quiz Configuration
                  </h3>

                  <div className="grid md:grid-cols-2 gap-4">
                    {/* Quiz Type */}
                    <div className="md:col-span-2">
                      <label className="text-slate-300 text-sm font-medium block mb-2">Quiz Type</label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'theory', label: 'Theory', value: 'theoretical' },
                          { id: 'numerical', label: 'Numerical', value: 'numerical' },
                          { id: 'mixed', label: 'Mixed', value: 'mixed' }
                        ].map((type) => (
                          <button
                            key={type.id}
                            onClick={() => setQuizType(type.value)}
                            className={`py-2 px-3 rounded-lg border text-sm font-bold transition-all ${quizType === type.value
                              ? 'bg-purple-500 border-purple-400 text-white shadow-lg shadow-purple-900/40'
                              : 'bg-slate-700 border-slate-600 text-slate-400 hover:border-slate-500'
                              }`}
                          >
                            {type.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Difficulty */}
                    <div>
                      <label className="text-slate-300 text-sm font-medium block mb-2">Difficulty Level</label>
                      <select
                        value={difficulty}
                        onChange={(e) => setDifficulty(e.target.value)}
                        className="w-full bg-slate-700 text-white border border-slate-600 rounded-lg px-3 py-2 focus:outline-none focus:border-purple-500 transition-colors"
                      >
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                      </select>
                    </div>

                    {/* Number of Questions */}
                    <div>
                      <label className="text-slate-300 text-sm font-medium block mb-2">Number of Questions</label>
                      <select
                        value={numQuestions}
                        onChange={(e) => setNumQuestions(parseInt(e.target.value))}
                        className="w-full bg-slate-700 text-white border border-slate-600 rounded-lg px-3 py-2 focus:outline-none focus:border-purple-500 transition-colors"
                      >
                        <option value={3}>3 Questions</option>
                        <option value={5}>5 Questions</option>
                        <option value={10}>10 Questions</option>
                        <option value={15}>15 Questions</option>
                      </select>
                    </div>

                    {/* Specific Topic */}
                    <div className="md:col-span-2">
                      <label className="text-slate-300 text-sm font-medium block mb-2">Specific Topic Focus (Optional)</label>
                      <input
                        type="text"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="e.g. Newton's Laws, Cellular Respiration"
                        className="w-full bg-slate-700 text-white border border-slate-600 rounded-lg px-3 py-2 focus:outline-none focus:border-purple-500 transition-colors placeholder:text-slate-500"
                      />
                    </div>
                  </div>

                  <button
                    onClick={generateMathQuiz}
                    disabled={loading}
                    className="w-full py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white font-semibold rounded-lg hover:from-purple-600 hover:to-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Generating Quiz...
                      </>
                    ) : (
                      <>
                        <Zap className="w-5 h-5" />
                        Generate AI Smart Quiz
                      </>
                    )}
                  </button>

                  {error && (
                    <div className="flex items-start gap-3 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                      <AlertCircle className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" />
                      <p className="text-red-200 text-sm">{error}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Recent PDFs Sidebar */}
            <div className="md:col-span-1">
              <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-400" />
                  Your PDFs
                </h3>

                {loadingFiles ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                  </div>
                ) : loadError ? (
                  <div className="space-y-3 text-center py-4">
                    <p className="text-amber-300 text-sm">{loadError}</p>
                    <button
                      onClick={() => user?.id && loadPDFsFromDatabase(user.id)}
                      className="px-3 py-1.5 text-xs font-semibold rounded bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                    >
                      Retry
                    </button>
                  </div>
                ) : uploadedFiles.length === 0 ? (
                  <p className="text-slate-400 text-sm">No PDFs uploaded yet</p>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {uploadedFiles.map(file => (
                      <button
                        key={file.id}
                        onClick={() => selectPDFFile(file)}
                        className={`w-full text-left p-3 rounded-lg transition-colors truncate ${selectedFile?.id === file.id
                          ? 'bg-purple-500/20 border border-purple-500 text-white'
                          : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                          }`}
                        title={file.name}
                      >
                        <div className="flex items-center gap-2">
                          {loadingFileId === file.id ? (
                            <Loader2 className="w-4 h-4 flex-shrink-0 animate-spin" />
                          ) : (
                            <FileText className="w-4 h-4 flex-shrink-0" />
                          )}
                          <span className="text-sm truncate">{file.name}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- RENDER: QUIZ VIEW ---
  if (view === 'quiz' && quiz) {
    const currentQuestion = quiz.questions[currentQIndex];
    const progress = ((currentQIndex + 1) / quiz.questions.length) * 100;
    const answeredCount = Object.keys(userAnswers).length;

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-6">
        <div className="max-w-3xl mx-auto">
          {/* Header with Back Button */}
          <div className="flex items-center justify-between mb-8">
            <button
              onClick={resetQuiz}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <div>
              <h1 className="text-2xl font-bold text-white">{quiz.pdfTopic}</h1>
              <p className="text-slate-400 text-sm">Smart Quiz from PDF</p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <span className="text-slate-300 text-sm">Progress</span>
              <span className="text-white font-semibold">
                {currentQIndex + 1} of {quiz.questions.length}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-purple-500 to-blue-500 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Question Card */}
          <div className="bg-slate-800 border border-slate-700 rounded-lg p-8 mb-8">
            {/* Question Header */}
            <div className="mb-6">
              <div className="flex items-start justify-between mb-4">
                <h2 className="text-xl font-semibold text-white flex-1">{currentQuestion.question}</h2>
                <span className="px-3 py-1 bg-slate-700 text-slate-300 rounded-lg text-xs font-medium whitespace-nowrap">
                  {currentQuestion.difficulty}
                </span>
              </div>
            </div>

            {/* Dynamic Question Handler */}
            <div className="space-y-4">
              {currentQuestion.type === 'mcq' && currentQuestion.options && (
                <div className="grid gap-3">
                  {Object.entries(currentQuestion.options).map(([key, value]) => (
                    <button
                      key={key}
                      onClick={() => {
                        const isCorrect = key === currentQuestion.correctAnswer;
                        if (!isCorrect) setMistakeTimestamps(prev => [...prev, Date.now()]);
                        setUserAnswers({ ...userAnswers, [currentQIndex]: key });
                      }}
                      className={`w-full p-4 text-left border-2 rounded-xl transition-all flex items-center gap-3 ${userAnswers[currentQIndex] === key
                        ? 'border-purple-500 bg-purple-500/10 text-white shadow-lg shadow-purple-500/20'
                        : 'border-slate-700 bg-slate-800/40 text-slate-300 hover:border-slate-500'
                        }`}
                    >
                      <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 ${userAnswers[currentQIndex] === key ? 'border-purple-500 bg-purple-500' : 'border-slate-600'}`}>
                        {userAnswers[currentQIndex] === key && <Check className="w-4 h-4 text-white" />}
                      </div>
                      <span className="font-bold text-slate-400 mr-1">{key}.</span>
                      <span className="font-medium">{value}</span>
                    </button>
                  ))}
                </div>
              )}

              {currentQuestion.type === 'true_false' && (
                <div className="grid grid-cols-2 gap-4">
                  {['True', 'False'].map((option) => (
                    <button
                      key={option}
                      onClick={() => {
                        const isCorrect = option === currentQuestion.correctAnswer;
                        if (!isCorrect) setMistakeTimestamps(prev => [...prev, Date.now()]);
                        setUserAnswers({ ...userAnswers, [currentQIndex]: option });
                      }}
                      className={`p-6 text-center border-2 rounded-2xl transition-all font-bold text-lg ${userAnswers[currentQIndex] === option
                        ? 'border-blue-500 bg-blue-500/10 text-white shadow-lg'
                        : 'border-slate-700 bg-slate-800/40 text-slate-400 hover:border-slate-500'
                        }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}

              {(currentQuestion.type === 'short_answer' || currentQuestion.type === 'fill_blank') && (
                <div className="space-y-4">
                  <textarea
                    value={userAnswers[currentQIndex] || ''}
                    onChange={(e) => setUserAnswers({ ...userAnswers, [currentQIndex]: e.target.value })}
                    placeholder={currentQuestion.type === 'short_answer' ? "Type your answer here..." : "Fill in the missing phrase..."}
                    className="w-full bg-slate-900 border-2 border-slate-700 rounded-2xl p-4 text-white focus:border-purple-500 focus:outline-none min-h-[120px] transition-all"
                  />
                  <p className="text-xs text-slate-500 italic">Note: AI will evaluate your response based on core concepts.</p>
                </div>
              )}
            </div>
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setCurrentQIndex(Math.max(0, currentQIndex - 1))}
              disabled={currentQIndex === 0}
              className="px-6 py-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              Previous
            </button>

            <div className="flex items-center gap-2">
              <span className="text-slate-400">
                {answeredCount} of {quiz.questions.length} answered
              </span>
            </div>

            <div className="flex gap-2">
              {currentQIndex < quiz.questions.length - 1 ? (
                <button
                  onClick={() => setCurrentQIndex(currentQIndex + 1)}
                  className="px-6 py-2 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white rounded-lg transition-all"
                >
                  Next
                </button>
              ) : (
                <button
                  onClick={submitQuiz}
                  disabled={analyzing || answeredCount < quiz.questions.length}
                  className="px-6 py-2 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-all flex items-center gap-2 font-semibold"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Submit Quiz
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Concepts Reference */}
          <div className="mt-8 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
            <p className="text-blue-200 text-sm">
              <Lightbulb className="w-4 h-4 inline mr-2" />
              Concepts being tested: {quiz.concepts.join(', ')}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // --- RENDER: REPORT VIEW ---
  if (view === 'report' && report && quiz) {
    const passPercentage = (report.score! / quiz.questions.length) * 100;
    const gradeColors: Record<string, string> = {
      'A+': 'text-green-400', 'A': 'text-green-400', 'A-': 'text-green-300',
      'B+': 'text-blue-400', 'B': 'text-blue-400', 'B-': 'text-blue-300',
      'C+': 'text-yellow-400', 'C': 'text-yellow-400', 'C-': 'text-yellow-300',
      'D': 'text-orange-400', 'F': 'text-red-400'
    };

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-6">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-3xl font-bold text-white">Quiz Results</h1>
            <button
              onClick={resetQuiz}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white rounded-lg transition-all"
            >
              <RefreshCcw className="w-4 h-4" />
              New Quiz
            </button>
          </div>

          {/* Score Card */}
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            {/* Overall Score */}
            <div className="bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg p-6 text-white text-center">
              <p className="text-slate-200 text-sm mb-2">Overall Score</p>
              <div className="text-5xl font-bold mb-2">
                {report.score}/{quiz.questions.length}
              </div>
              <div className="w-full h-2 bg-black/30 rounded-full overflow-hidden mb-3">
                <div
                  className="h-full bg-white transition-all"
                  style={{ width: `${passPercentage}%` }}
                />
              </div>
              <p className="text-lg font-semibold">{passPercentage.toFixed(0)}%</p>
            </div>

            {/* Grade */}
            <div className="bg-slate-800 border border-slate-700 rounded-lg p-6 flex flex-col items-center justify-center">
              <p className="text-slate-400 text-sm mb-2">Grade</p>
              <p className={`text-5xl font-bold ${gradeColors[report.overallGrade] || 'text-white'}`}>
                {report.overallGrade}
              </p>
              <p className="text-slate-400 text-xs mt-2">Performance Level</p>
            </div>

            {/* Summary */}
            <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
              <p className="text-slate-400 text-sm mb-2 font-semibold">Summary</p>
              <p className="text-white text-sm leading-relaxed">{report.summary}</p>
            </div>
          </div>

          {/* Detailed Analysis */}
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            {/* Strengths */}
            <div className="bg-slate-800 border border-green-500/30 rounded-lg p-6">
              <h3 className="text-green-400 font-semibold flex items-center gap-2 mb-4">
                <CheckCircle2 className="w-5 h-5" />
                Strengths
              </h3>
              <ul className="space-y-2">
                {report.strengths.map((strength, i) => (
                  <li key={i} className="flex items-start gap-2 text-slate-300">
                    <span className="text-green-400 mt-1">✓</span>
                    <span>{strength}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Areas for Improvement */}
            <div className="bg-slate-800 border border-red-500/30 rounded-lg p-6">
              <h3 className="text-red-400 font-semibold flex items-center gap-2 mb-4">
                <AlertCircle className="w-5 h-5" />
                Areas for Improvement
              </h3>
              <ul className="space-y-2">
                {report.weaknesses.map((weakness, i) => (
                  <li key={i} className="flex items-start gap-2 text-slate-300">
                    <span className="text-red-400">•</span>
                    <span>{weakness}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Concepts Mastered */}
            <div className="bg-slate-800 border border-blue-500/30 rounded-lg p-6">
              <h3 className="text-blue-400 font-semibold flex items-center gap-2 mb-4">
                <Brain className="w-5 h-5" />
                Concepts Mastered
              </h3>
              <div className="flex flex-wrap gap-2">
                {report.conceptsMastered.map((concept, i) => (
                  <span key={i} className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-sm">
                    {concept}
                  </span>
                ))}
              </div>
            </div>

            {/* Concepts to Improve */}
            <div className="bg-slate-800 border border-yellow-500/30 rounded-lg p-6">
              <h3 className="text-yellow-400 font-semibold flex items-center gap-2 mb-4">
                <TrendingUp className="w-5 h-5" />
                Topics to Study More
              </h3>
              <div className="flex flex-wrap gap-2">
                {report.conceptsToImprove.map((concept, i) => (
                  <span key={i} className="px-3 py-1 bg-yellow-500/20 text-yellow-300 rounded-full text-sm">
                    {concept}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Recommendations */}
          <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
            <h3 className="text-white font-semibold flex items-center gap-2 mb-4">
              <Lightbulb className="w-5 h-5 text-yellow-400" />
              Recommendations for Next Study Session
            </h3>
            <ol className="space-y-3">
              {report.focusRecommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-purple-500/20 text-purple-300 text-sm font-semibold flex-shrink-0">
                    {i + 1}
                  </span>
                  <span className="text-slate-300">{rec}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Detailed Question Review */}
          <div className="mt-8">
            <h3 className="text-white font-semibold mb-4">Question Review</h3>
            <div className="space-y-4">
              {quiz.questions.map((q, i) => {
                const isCorrect = userAnswers[i]?.trim().toLowerCase() === q.correctAnswer?.trim().toLowerCase();
                const isTextType = q.type === 'short_answer' || q.type === 'fill_blank';
                
                return (
                  <div
                    key={i}
                    className={`border-l-4 p-6 rounded-2xl ${isCorrect || isTextType
                      ? 'border-green-500 bg-green-500/5'
                      : 'border-red-500 bg-red-500/5'
                      } space-y-3 mb-4`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 block">
                          Question {i + 1} • {q.type.replace('_', ' ')}
                        </span>
                        <p className="font-bold text-lg text-white leading-tight">
                          {q.question}
                        </p>
                      </div>
                      {isCorrect ? (
                        <CheckCircle2 className="text-green-400 w-6 h-6 shrink-0" />
                      ) : !isTextType ? (
                        <XCircle className="text-red-400 w-6 h-6 shrink-0" />
                      ) : (
                        <Brain className="text-blue-400 w-6 h-6 shrink-0" />
                      )}
                    </div>

                    <div className="grid md:grid-cols-2 gap-4 mt-4">
                      <div className="bg-slate-900/50 p-3 rounded-xl border border-slate-700/50">
                        <p className="text-xs text-slate-500 font-bold mb-1 uppercase">Your Answer</p>
                        <p className={`font-medium ${isCorrect ? 'text-green-400' : 'text-slate-300'}`}>
                          {userAnswers[i] || <span className="text-slate-600 italic">Not answered</span>}
                        </p>
                      </div>
                      <div className="bg-slate-900/50 p-3 rounded-xl border border-slate-700/50">
                        <p className="text-xs text-slate-500 font-bold mb-1 uppercase">Correct Answer</p>
                        <p className="font-bold text-blue-400">{q.correctAnswer}</p>
                      </div>
                    </div>

                    <div className="bg-slate-800/80 p-4 rounded-xl space-y-3">
                      <div>
                        <p className="text-xs text-slate-500 font-bold mb-1 uppercase">Explanation</p>
                        <p className="text-sm text-slate-300 leading-relaxed">{q.explanation}</p>
                      </div>
                      
                      {q.source_context && (
                        <div className="pt-3 border-t border-slate-700/50">
                          <p className="text-xs text-purple-400 font-bold mb-1 uppercase flex items-center gap-1">
                            <Target size={12} /> Source Context from PDF
                          </p>
                          <blockquote className="text-xs text-slate-400 italic border-l-2 border-purple-500/30 pl-3 py-1">
                            "{q.source_context}"
                          </blockquote>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
