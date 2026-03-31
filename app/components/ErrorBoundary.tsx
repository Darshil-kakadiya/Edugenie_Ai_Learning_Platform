"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    
    // Check if it's a ChunkLoadError or a generic "failed to load chunk" error
    const isChunkError = /chunk|loading|module|failed to fetch|dynamically imported/i.test(error.message || "") || 
                         /loading chunk/i.test(error.stack || "");

    if (isChunkError) {
      console.warn("ChunkLoadError detected. Attempting automatic reload...");
      const lastReload = sessionStorage.getItem("last-chunk-reload");
      const now = Date.now();
      
      // Prevent infinite reload loops (only reload if it hasn't happened in the last 10 seconds)
      if (!lastReload || now - parseInt(lastReload) > 10000) {
        sessionStorage.setItem("last-chunk-reload", now.toString());
        window.location.reload();
      }
    }
  }

  private handleReset = () => {
    if (confirm("This will clear your local application state and redirect to login. Are you sure?")) {
      localStorage.clear();
      sessionStorage.clear();
      // Clear specific cookies if needed
      document.cookie.split(";").forEach((c) => {
        document.cookie = c
          .replace(/^ +/, "")
          .replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
      });
      window.location.href = "/login";
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-200 p-8 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Oops! Something broke</h2>
            <p className="text-slate-600 mb-8">
              EduGenie encountered an unexpected error. This can sometimes happen due to network issues or corrupted cache.
            </p>
            
            <div className="space-y-3">
              <button
                onClick={() => window.location.reload()}
                className="w-full flex items-center justify-center px-6 py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 active:scale-95"
              >
                <RefreshCw className="w-5 h-5 mr-2" />
                Try Refreshing
              </button>
              
              <button
                onClick={this.handleReset}
                className="w-full flex items-center justify-center px-6 py-3 bg-white text-slate-700 border border-slate-200 rounded-xl font-semibold hover:bg-slate-50 transition-all active:scale-95"
              >
                Hard Reset Application
              </button>
            </div>

            {process.env.NODE_ENV === "development" && (
              <div className="mt-8 p-4 bg-slate-900 rounded-lg text-left overflow-auto max-h-60 border border-slate-800 shadow-inner">
                <p className="text-[10px] font-mono text-indigo-400 mb-2 uppercase tracking-wider font-bold">Error Stack</p>
                <p className="text-xs font-mono text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {this.state.error?.stack || this.state.error?.toString()}
                </p>
              </div>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
