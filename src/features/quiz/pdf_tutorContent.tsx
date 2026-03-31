"use client";
import React, { useState, useRef, useEffect } from 'react';
import { Upload, FileText, X, Send, Loader2, MessageSquare, CheckCircle2, Menu, ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import NotificationOverlay, { NotificationType } from "@/app/components/NotificationOverlay";
import MessageContent from "@/app/components/MessageContent";

interface UploadedFile {
  id: string;
  name: string;
  content?: string;
  uploadedAt: Date;
  file_size?: number;
  isScanned?: boolean;
  pageImages?: string[];
  isProcessed?: boolean;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function PdfTutorContent() {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<UploadedFile[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isContinuing, setIsContinuing] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [loadingFileId, setLoadingFileId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);
  const [userId, setUserId] = useState<string>('default_user');

  // Mobile Responsiveness State
  const [showMobileFiles, setShowMobileFiles] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevMessagesLengthRef = useRef(0);

  const showNotification = (message: string, type: NotificationType = 'info') => {
    setNotification({ message, type });
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (messages.length > prevMessagesLengthRef.current) {
      scrollToBottom();
    }
    prevMessagesLengthRef.current = messages.length;
  }, [messages]);

  useEffect(() => {
    const init = async () => {
      setLoadingFiles(true);
      setLoadError(null);
      try {
        const userPromise = supabase.auth.getUser();
        const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500));
        const userResult = await Promise.race([userPromise, timeoutPromise]);

        const id =
          userResult && 'data' in userResult
            ? (userResult.data?.user?.id || userResult.data?.user?.email || 'default_user')
            : 'default_user';

        setUserId(id);
        await loadPDFsFromDatabase(id);
      } catch (error) {
        console.warn('Auth init failed, using guest mode:', error);
        setUserId('default_user');
        await loadPDFsFromDatabase('default_user');
      }
    };
    init();
  }, []);

  const loadPDFsFromDatabase = async (uid: string) => {
    try {
      setLoadingFiles(true);
      setLoadError(null);

      // Prevent Supabase UUID type errors for guest users
      if (uid === 'default_user' || !uid.includes('-')) {
        setUploadedFiles([]);
        return;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      const { data, error } = await supabase
        .from('pdfs')
        .select('id, file_name, uploaded_at, file_size, is_scanned, is_processed')
        .eq('user_id', uid)
        .abortSignal(controller.signal)
        .order('uploaded_at', { ascending: false });

      clearTimeout(timeout);

      if (error) {
        // Handle migration transition: if columns don't exist yet, try basic select
        if (error.code === '42703' || error.message?.includes('is_scanned') || error.message?.includes('is_processed')) {
          console.warn('Migration mapping incomplete, falling back to basic select');
          const { data: fallbackData, error: fallbackError } = await supabase
            .from('pdfs')
            .select('id, file_name, uploaded_at, file_size')
            .eq('user_id', uid)
            .order('uploaded_at', { ascending: false });
          
          if (fallbackError) {
            setLoadError('Could not load documents right now.');
            return;
          }
          
          if (fallbackData) {
            setUploadedFiles(fallbackData.map(pdf => ({
              id: pdf.id,
              name: pdf.file_name,
              uploadedAt: new Date(pdf.uploaded_at),
              file_size: pdf.file_size,
              isScanned: false,
              isProcessed: false
            })));
            return;
          }
        }
        
        console.warn('Database query failed:', error);
        setUploadedFiles([]);
        setLoadError('Could not load documents right now.');
        return;
      }

      if (data && data.length > 0) {
        const files: UploadedFile[] = data.map(pdf => ({
          id: pdf.id,
          name: pdf.file_name,
          uploadedAt: new Date(pdf.uploaded_at),
          file_size: pdf.file_size,
          isScanned: pdf.is_scanned,
          isProcessed: pdf.is_processed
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
    if (userId === 'default_user' || !userId.includes('-') || fileId.startsWith('guest_')) {
      return uploadedFiles.find(f => f.id === fileId)?.content || null;
    }

    let { data, error }: any = await supabase
      .from('pdfs')
      .select('content, page_images')
      .eq('id', fileId)
      .eq('user_id', userId)
      .single();

    if (error && (error.code === '42703' || error.message?.includes('page_images'))) {
      const fallbackResult = await supabase
        .from('pdfs')
        .select('content')
        .eq('id', fileId)
        .eq('user_id', userId)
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
      setSelectedFiles(prev => prev.map(f => 
        (f.id === fileId ? { ...f, pageImages: data.page_images } : f)
      ));
    }
    return data?.content || null;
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
      const text = await extractTextFromPDF(file);
      const isScanned = isScannedPDF(text);
      let pageImages: string[] = [];
      
      if (isScanned) {
        showNotification('Scanned PDF detected. Activating Advanced Visual Intelligence for deep analysis...', 'info');
        pageImages = await renderPagesToImages(file);
      }

      let newFile: UploadedFile;

      // Handle guest uploads in memory to avoid Supabase UUID type errors
      if (userId === 'default_user' || !userId.includes('-')) {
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
              user_id: userId,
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
                user_id: userId,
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
      
      // 4. Trigger Persistent Memory Processing (RAG)
      if (userId !== 'default_user' && !newFile.id.startsWith('guest_')) {
        console.log('[Frontend] Triggering persistent processing for:', newFile.id);
        fetch('/api/pdf-process', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pdfId: newFile.id, text: text })
        }).catch(err => console.error('Failed to trigger persistent processing:', err));
      }

      showNotification(isScanned ? 'PDF uploaded (Visual OCR active)' : 'PDF uploaded successfully!', 'success');
    } catch (error: any) {
      console.error('Error uploading file:', error?.message || error);
      showNotification('Failed to upload file', 'error');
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
            const viewport = page.getViewport({ scale: 1.2 }); // Balance quality/size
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

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
  };

  const selectFileForChat = async (file: UploadedFile) => {
    const isSelected = selectedFiles.some(f => f.id === file.id);

    if (isSelected) {
      const newSelection = selectedFiles.filter(f => f.id !== file.id);
      setSelectedFiles(newSelection);
      if (newSelection.length === 0) setMessages([]);
      return;
    }

    let fileWithContent = file;

    if (!file.content) {
      try {
        setLoadingFileId(file.id);
        const content = await fetchFileContent(file.id);
        if (!content) {
          showNotification('Could not open this document content.', 'error');
          return;
        }

        fileWithContent = { ...file, content };
        setUploadedFiles(prev => prev.map(f => (f.id === file.id ? fileWithContent : f)));
      } catch (error) {
        console.error('Error loading file content:', error);
        showNotification('Failed to load document content.', 'error');
        return;
      } finally {
        setLoadingFileId(null);
      }
    }

    const newSelection = [...selectedFiles, fileWithContent];
    setSelectedFiles(newSelection);
    if (selectedFiles.length === 0) {
      setMessages([{
        role: 'assistant',
        content: `I'm ready to help you understand "${fileWithContent.name}". Ask me anything about ${newSelection.length === 1 ? 'this document' : 'these documents'}!`
      }]);
      if (window.innerWidth < 1024) {
        setShowMobileFiles(false);
      }
    } else {
      setMessages(prevMsg => [...prevMsg, {
        role: 'assistant',
        content: `Added "${fileWithContent.name}" to our conversation.`
      }]);
    }
  };

  const ensureSelectedFilesHaveContent = async (): Promise<UploadedFile[] | null> => {
    if (selectedFiles.length === 0) return [];

    const hydratedFiles: UploadedFile[] = [];

    for (const file of selectedFiles) {
      if (file.content && file.content.trim().length > 0) {
        hydratedFiles.push(file);
        continue;
      }

      try {
        setLoadingFileId(file.id);
        const content = await fetchFileContent(file.id);
        if (!content || content.trim().length === 0) {
          showNotification(`Could not load content for \"${file.name}\".`, 'error');
          return null;
        }
        hydratedFiles.push({ ...file, content });
      } catch (error) {
        console.error('Error hydrating selected file:', error);
        showNotification(`Failed to load content for \"${file.name}\".`, 'error');
        return null;
      } finally {
        setLoadingFileId(null);
      }
    }

    setSelectedFiles(hydratedFiles);
    setUploadedFiles(prev => prev.map(existing => {
      const updated = hydratedFiles.find(f => f.id === existing.id);
      return updated ? { ...existing, content: updated.content } : existing;
    }));

    return hydratedFiles;
  };

  const handleSendMessage = async () => {
    if (!input.trim() || selectedFiles.length === 0 || isLoading) return;

    const userMessage: Message = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setHasMore(false);

    try {
      const filesToSend = await ensureSelectedFilesHaveContent();
      if (!filesToSend || filesToSend.length === 0) {
        setIsLoading(false);
        return;
      }

      // Unified Payload for chat-pdf (handles RAG, text, and multimodal)
      const scannedWithImages = filesToSend.filter(f => (f.isScanned || isScannedPDF(f.content)) && f.pageImages && f.pageImages.length > 0);
      
      const response = await fetch('/api/chat-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input,
          files: filesToSend.map(f => ({
            id: f.id,
            name: f.name,
            content: f.content === '__EMPTY_OR_SCANNED_PDF__' 
              ? "[Scanned Document - See Visual Data]" 
              : f.content || ''
          })),
          images: scannedWithImages.flatMap(f => f.pageImages || []).slice(0, 5),
          conversationHistory: messages
        })
      });

      const data = await response.json();

      if (data.response) {
        const isVisual = scannedWithImages.length > 0;
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: isVisual ? `**[Advanced Visual Intelligence]**\n\n${data.response}` : data.response
        }]);
        setHasMore(!!data.hasMore);
      } else if (data.error) {
        throw new Error(data.error);
      } else {
        throw new Error('No response received from document analysis engine.');
      }
    } catch (error: any) {
      if (error.name === 'AbortError' || error.message?.includes('aborted')) return;
      console.error('Error sending message:', error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `Error: ${error.message || 'Sorry, I encountered an error. Please try again.'}`
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleContinue = async () => {
    if (isLoading || isContinuing || selectedFiles.length === 0) return;

    setIsContinuing(true);
    try {
      const filesToSend = await ensureSelectedFilesHaveContent();
      if (!filesToSend || filesToSend.length === 0) return;

      const response = await fetch('/api/chat-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: '',
          files: filesToSend.map(f => ({
            name: f.name,
            content: f.content === '__EMPTY_OR_SCANNED_PDF__' 
              ? "[ERROR: This document appears to be a scanned image or empty. No text could be extracted.]" 
              : f.content || ''
          })),
          conversationHistory: messages,
          continue: true
        })
      });

      const data = await response.json();
      if (data.response) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: data.response
        }]);
        setHasMore(!!data.hasMore);
      } else if (data.error) {
        throw new Error(data.error);
      } else {
        throw new Error('No response received from document analysis engine.');
      }
    } catch (error: any) {
      if (error.name === 'AbortError' || error.message?.includes('aborted')) return;
      console.error('Error continuing response:', error);
    } finally {
      setIsContinuing(false);
    }
  };

  const removeFile = async (id: string) => {
    try {
      if (userId !== 'default_user' && userId.includes('-') && !id.startsWith('guest_')) {
        const { error } = await supabase.from('pdfs').delete().eq('id', id);
        if (error) throw error;
      }

      setUploadedFiles(prev => prev.filter(f => f.id !== id));
      setSelectedFiles(prev => {
        const newSelection = prev.filter(f => f.id !== id);
        if (newSelection.length === 0) setMessages([]);
        return newSelection;
      });
    } catch (error) {
      console.error('Error deleting file:', error);
      showNotification('Failed to delete file', 'error');
    }
  };

  return (
    <div className="h-full w-full p-2 md:p-4 font-sans">
      <NotificationOverlay
        open={!!notification}
        message={notification?.message || ''}
        type={notification?.type || 'info'}
        onClose={() => setNotification(null)}
      />

      <div className="w-full h-full bg-white rounded-[2rem] shadow-xl border border-slate-200 overflow-hidden flex flex-col lg:flex-row relative">

        {/* Mobile Toggle Button */}
        <div className="lg:hidden p-4 border-b border-slate-100 bg-white shrink-0">
          <button
            onClick={() => setShowMobileFiles(!showMobileFiles)}
            className="flex items-center gap-2 text-sm font-bold text-slate-600 bg-slate-50 px-4 py-2 rounded-xl shadow-sm border border-slate-200 hover:bg-slate-100 transition-colors"
          >
            {showMobileFiles ? <ArrowLeft size={16} /> : <Menu size={16} />}
            {showMobileFiles ? 'Back to Chat' : 'My Documents'}
          </button>
        </div>

        {/* Left Panel - File Upload & List */}
        <div className={`w-full lg:w-96 flex flex-col gap-4 p-4 lg:p-6 border-r border-slate-100 overflow-hidden ${showMobileFiles ? 'flex' : 'hidden lg:flex'
          }`}>
          {/* Upload Area */}
          <div
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl lg:rounded-3xl p-6 lg:p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all shrink-0 ${isDragging
              ? 'border-blue-500 bg-blue-50'
              : 'border-slate-200 hover:bg-blue-50/30 bg-white'
              }`}
          >
            <Upload size={28} className="lg:w-[32px] lg:h-[32px] text-blue-600 mb-2 lg:mb-3" />
            <h3 className="font-black text-base lg:text-lg text-slate-800">Upload PDF</h3>
            <p className="text-xs lg:text-sm text-slate-400 font-medium">Drag and drop or click</p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          {/* Uploaded Files List */}
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <h3 className="font-black text-base lg:text-lg text-slate-800 mb-3 flex items-center gap-2 sticky top-0 bg-white z-10 pb-2 border-b border-slate-100">
              <FileText size={18} className="lg:w-[20px]" />
              My Documents
              {selectedFiles.length > 0 && (
                <span className="ml-auto text-xs text-blue-600 font-bold bg-blue-50 px-2.5 py-1 rounded-lg">
                  {selectedFiles.length} selected
                </span>
              )}
            </h3>
            <div className="space-y-2">
              {loadingFiles ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 size={20} className="lg:w-[24px] animate-spin text-blue-600" />
                </div>
              ) : loadError ? (
                <div className="text-center py-8 px-4 space-y-3">
                  <p className="text-sm text-amber-600 font-medium">{loadError}</p>
                  <button
                    onClick={() => loadPDFsFromDatabase(userId)}
                    className="px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                  >
                    Retry
                  </button>
                </div>
              ) : uploadedFiles.length === 0 ? (
                <div className="text-center py-8 px-4">
                  <p className="text-sm text-slate-400">No PDFs uploaded yet.</p>
                  <p className="text-xs text-slate-300 mt-1">Upload a file to get started.</p>
                </div>
              ) : (
                uploadedFiles.map(file => {
                  const isSelected = selectedFiles.some(f => f.id === file.id);
                  return (
                    <div
                      key={file.id}
                      onClick={() => selectFileForChat(file)}
                      className={`flex items-center justify-between p-3 rounded-xl lg:rounded-2xl cursor-pointer transition-all group ${isSelected
                        ? 'bg-blue-50 border-2 border-blue-400 shadow-sm'
                        : 'hover:bg-slate-50 border-2 border-transparent'
                        }`}
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className={`w-9 lg:w-10 h-9 lg:h-10 rounded-lg lg:rounded-xl flex items-center justify-center text-white flex-shrink-0 transition-colors ${isSelected ? 'bg-blue-600' : 'bg-slate-200 group-hover:bg-slate-300'
                          }`}>
                          {loadingFileId === file.id ? (
                            <Loader2 size={16} className="lg:w-[18px] animate-spin" />
                          ) : isSelected ? (
                            <CheckCircle2 size={16} className="lg:w-[18px]" />
                          ) : (
                            <FileText size={16} className="lg:w-[18px] text-slate-500" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`font-bold text-sm truncate ${isSelected ? 'text-blue-900' : 'text-slate-700'}`}>
                            {file.name}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {file.uploadedAt.toLocaleDateString()}
                            {file.file_size && ` • ${(file.file_size / 1024).toFixed(0)} KB`}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFile(file.id);
                        }}
                        className="p-2 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <X size={14} className="text-red-400 hover:text-red-600" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Panel - Chat Interface */}
        <div className={`flex-1 flex flex-col overflow-hidden ${showMobileFiles ? 'hidden lg:flex' : 'flex'
          }`}>
          {selectedFiles.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 lg:p-8">
              <div className="w-16 lg:w-20 h-16 lg:h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                <MessageSquare size={28} className="lg:w-[32px] text-slate-300" />
              </div>
              <h3 className="font-black text-xl lg:text-2xl text-slate-800 mb-2">Select Documents</h3>
              <p className="text-slate-400 max-w-xs mx-auto text-sm">Select a PDF from the sidebar to start chatting with your AI Tutor.</p>
              <button
                onClick={() => setShowMobileFiles(true)}
                className="mt-6 lg:hidden px-6 py-3 bg-blue-600 text-white font-bold rounded-xl text-sm hover:bg-blue-700 transition-colors"
              >
                Select File
              </button>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="border-b border-slate-100 p-4 lg:p-6 bg-white/80 backdrop-blur-sm sticky top-0 z-10 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 lg:w-12 lg:h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg lg:rounded-xl flex items-center justify-center text-white font-black text-sm lg:text-base shadow-lg shadow-blue-200">
                    {selectedFiles.length}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-black text-sm lg:text-lg text-slate-800 truncate">
                      {selectedFiles.length === 1
                        ? selectedFiles[0].name
                        : `${selectedFiles.length} Documents`}
                    </h3>
                    <p className="text-xs lg:text-sm text-slate-400">
                      AI Tutor Active
                    </p>
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-4 bg-slate-50/30 custom-scrollbar">
                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] lg:max-w-[75%] rounded-2xl p-3 lg:p-4 shadow-sm text-xs lg:text-base ${msg.role === 'user'
                        ? 'bg-blue-600 text-white rounded-tr-sm'
                        : 'bg-white border border-slate-200 rounded-tl-sm text-slate-700'
                        }`}
                    >
                      <MessageContent content={msg.content} isUser={msg.role === 'user'} />
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm p-4 shadow-sm">
                      <Loader2 size={18} className="lg:w-[20px] animate-spin text-blue-600" />
                    </div>
                  </div>
                )}
                {hasMore && !isLoading && (
                  <div className="flex justify-center">
                    <button
                      onClick={handleContinue}
                      disabled={isContinuing}
                      className="px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-full border border-blue-200 text-blue-700 bg-white hover:bg-blue-50 transition-colors disabled:opacity-50"
                    >
                      {isContinuing ? 'Continuing...' : 'Continue'}
                    </button>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div className="border-t border-slate-100 p-4 lg:p-6 bg-white shrink-0">
                <div className="flex gap-2 lg:gap-3">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Ask a question..."
                    className="flex-1 px-4 lg:px-6 py-2.5 lg:py-4 rounded-lg lg:rounded-2xl border-2 border-slate-100 bg-slate-50 focus:bg-white focus:border-blue-400 focus:outline-none font-medium text-sm lg:text-base transition-all"
                    disabled={isLoading}
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={!input.trim() || isLoading}
                    className="px-4 lg:px-6 py-2.5 lg:py-4 bg-blue-600 text-white rounded-lg lg:rounded-2xl font-black hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-200/50 flex-shrink-0"
                  >
                    <Send size={18} className="lg:w-[20px]" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}