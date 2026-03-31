# Smart PDF Quiz Generator Feature Documentation

## Overview
The **Smart PDF Quiz Generator** is an advanced AI-driven tool that transforms uploaded PDF documents into interactive, high-quality quizzes. It uses Retrieval-Augmented Generation (RAG) for persistent memory and multimodal analysis for scanned documents, supporting multiple question formats across any academic subject.

## Features

### 1. **Persistent PDF Memory (RAG)**
- One-time document processing for long-term tutoring.
- Uses vector embeddings (`pgvector`) for precise context retrieval.
- No need to re-upload documents in new sessions.

### 2. **Universal Subject Support**
- While originating as a math tool, it now supports **any subject** (Biology, History, Physics, etc.).
- Automatically identifies concepts and main topics from PDF content.

### 3. **Multiple Question Formats**
- **MCQ**: Multiple Choice Questions with randomized options.
- **True/False**: Concept validation.
- **Short Answer**: Brief textual responses.
- **Fill-in-the-blanks**: Key term recall.
- **Specialized Math**: Numerical problems with detailed formulaic explanations.

### 4. **Multimodal "Visual OCR" Fallback**
- Automatically detects scanned (image-only) PDFs.
- Uses Gemini 1.5 Flash to visually analyze pages and generate questions from images.

### 5. **Traceable Accuracy**
- Every question includes a **"source_context"** snippet directly from the PDF.
- Explanations bridge the gap between questions and source material.

### 6. **Advanced Performance Analytics**
- **Overall Grade**: Standard academic grading (A+, A, B, etc.).
- **Behavioral Insights**: Tracks session duration and mistake patterns.
- **Concept Mastery/Weaknesses**: Identifies exactly what the student knows vs. needs to study.
- **Historical Comparison**: Compares current performance with previous quiz attempts.

## How to Use

### Step 1: Upload or Select a PDF
1. Navigate to the **"Smart PDF Quiz"** section.
2. Upload a new PDF or select an existing one from your library.
3. If the PDF is scanned, the system will automatically process it visually.

### Step 2: Configure Your Quiz
1. **Difficulty**: Easy, Medium, or Hard.
2. **Number of Questions**: 3, 5, 10, or 15.
3. **Format**: Numerical, Theoretical, Mixed, or specific types (MCQ, Fill-blank, etc.).
4. **Topic Focus (Optional)**: Provide a specific topic within the PDF to focus on.

### Step 3: Take & Analyze
1. Complete the interactive quiz.
2. Submit for AI analysis.
3. Review the detailed performance report and personalized study recommendations.

## Technical Architecture

### API Endpoint: `/api/generate-math-quiz-from-pdf`

#### Actions Available:

##### 1. **generate** (or **analyze_and_generate**)
Unified action to generate a quiz from text or vector memory.

**Request Payload:**
```json
{
  "action": "generate",
  "pdfId": "uuid (optional for RAG)",
  "pdfContent": "string (optional legacy fallback)",
  "difficulty": "easy|medium|hard",
  "numQuestions": 5,
  "quizType": "mixed|numerical|theoretical|mcq|true_false|...",
  "topic": "specific focus area"
}
```

##### 2. **analyze**
Provides expert feedback on student performance.

**Request Payload:**
```json
{
  "action": "analyze",
  "quizData": {...},
  "userAnswers": {...},
  "behaviorMetrics": {
    "sessionDuration": 120,
    "mistakeCount": 2
  },
  "userId": "uuid"
}
```

## Troubleshooting

### Issue: "Insufficient content in PDF"
- Ensure the PDF has at least 50 characters of text or is properly uploaded as a scanned document.

### Issue: RAG Retrieval Failure
- The system will automatically fall back to the raw `pdfContent` string if vector retrieval fails.

## File Structure
- **API**: `app/api/generate-math-quiz-from-pdf/route.ts`
- **UI**: `src/features/quiz/MathQuizFromPDFContent.tsx`
- **Persistence**: `lib/embedding-service.ts`

## Version History
- **v1.0**: Initial Math-only PDF quiz generator.
- **v2.0**: Added Advanced formats (MCQ, Fill-blank) and Multimodal support.
- **v3.0**: **Unified API Route Refactor**. Merged advanced and math routes into a single high-performance endpoint with RAG support.
