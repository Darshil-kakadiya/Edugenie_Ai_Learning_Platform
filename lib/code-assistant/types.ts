export type ErrorType = 'runtime' | 'syntax' | 'logic' | 'best_practice' | 'security' | 'unknown';
export type SourceType = 'interpreter' | 'compiler' | 'static_analyzer' | 'ai_model';

export interface Classification {
    type: ErrorType;
    confidence: number;
    source: SourceType;
}

export interface ValidationResult {
    isCorrect: boolean;
    error: string | null;
    output: string;
    suggestions: string[];
    classification: Classification;
}

export interface SandboxOptions {
    timeout: number;
    memoryLimit?: number;
}

export interface LanguageAdapter {
    validate(code: string, options?: SandboxOptions): Promise<ValidationResult>;
}
