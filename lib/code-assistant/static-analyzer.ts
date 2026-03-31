import { ValidationResult } from './types';

export async function analyzeStaticRules(code: string, language: string): Promise<ValidationResult> {
    const suggestions: string[] = [];
    let isCorrect = true;
    let error: string | null = null;

    // Universal Rules

    // 1. Infinite loop detection (simple check)
    if (/while\s*\(\s*true\s*\)/.test(code) && !code.includes('break')) {
        isCorrect = false;
        error = "Potential infinite loop detected (missing break statement).";
        suggestions.push("Detected a potential infinite loop without a break statement.");
    }

    // 2. Unreachable code (naive check)
    if (/\breturn\b.*;.*\b\w+\b/s.test(code) && !language.includes('sql')) {
        // This is a very crude check and might need AST for accuracy
        // suggestions.push("Possible unreachable code detected after return.");
    }

    // 3. Division by zero (static)
    if (/\/\s*0(?!\.)\b/.test(code)) {
        isCorrect = false;
        error = "Critical: Division by zero detected.";
        suggestions.push("Check your math logic; division by zero is not allowed.");
    }

    // 4. Security: Hardcoded Credentials
    if (/(?:password|passwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token)\s*[:=]\s*["'][^"']{4,}["']/i.test(code)) {
        suggestions.push("⚠️ SECURITY: Potential hardcoded credential detected. Use environment variables instead.");
    }

    // 5. Performance: Inefficient Regex
    if (/(\[[^\]]+\]|\.\*|\.\+)\*/.test(code)) {
        // suggestions.push("Performance Tip: Avoid catastrophic backtracking in regular expressions (nested quantifiers).");
    }

    // Language Specific logic (Initial simple rules)
    if (language === 'sql') {
        if (code.toLowerCase().includes('delete') && !code.toLowerCase().includes('where')) {
            isCorrect = false;
            error = "Safety: DELETE statement without WHERE clause detected.";
            suggestions.push("⚠️ CRITICAL: DELETE without WHERE will wipe your entire table.");
        }
        if (code.toLowerCase().includes('update') && !code.toLowerCase().includes('where')) {
            isCorrect = false;
            error = "Safety: UPDATE statement without WHERE clause detected.";
            suggestions.push("⚠️ CRITICAL: UPDATE without WHERE will modify all rows.");
        }
    }

    if (language === 'python') {
        if (code.includes('import os') && code.includes('os.system(')) {
            suggestions.push("Security: Consider using 'subprocess' instead of 'os.system' for better safety.");
        }
    }

    return {
        isCorrect,
        error,
        output: '',
        suggestions,
        classification: {
            type: isCorrect ? 'best_practice' : 'syntax',
            confidence: 80,
            source: 'static_analyzer'
        }
    };
}
