"use client"

import { useEffect } from "react"
import { RefreshCcw, AlertTriangle } from "lucide-react"

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error("App error boundary caught:", error)
  }, [error])

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-8 text-center border border-slate-200 dark:border-slate-800">
        <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
          <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
        </div>
        
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
          Something went wrong
        </h2>
        
        <p className="text-slate-600 dark:text-slate-400 mb-8">
          The application encountered an unexpected error. We're attempting to fix this automatically.
        </p>
        
        <div className="space-y-4">
          <button
            onClick={() => reset()}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-6 rounded-xl transition-all active:scale-[0.98] shadow-lg shadow-indigo-600/20"
          >
            <RefreshCcw className="w-5 h-5" />
            Reload Component
          </button>
          
          <button
            onClick={() => window.location.reload()}
            className="w-full text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 text-sm font-medium transition-colors"
          >
            Or refresh the entire page
          </button>
        </div>
        
        {error.digest && (
          <p className="mt-8 text-xs text-slate-400 dark:text-slate-500 font-mono">
            Error ID: {error.digest}
          </p>
        )}
      </div>
    </div>
  )
}
