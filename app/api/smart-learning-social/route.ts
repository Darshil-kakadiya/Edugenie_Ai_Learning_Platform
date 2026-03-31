import { llmOrchestrator, FAST_MODELS } from '@/lib/llm-orchestrator';
import { createClient } from '@supabase/supabase-js';

const { extractJSON } = await import('@/lib/ai-utils');
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// ============================================
// SOCIAL & REAL-WORLD IMPACT FEATURES
// ============================================

// 1. PEER-TO-PEER DOUBT MATCHING - Connect students with same doubts
async function matchPeerDoubts(
  studentDoubt: string,
  studentId: string,
  classId: string
) {
  // Get all students in same class with their doubts
  const { data: classStudents } = await supabase
    .from('student_doubts')
    .select('student_id, doubt_text, created_at')
    .eq('class_id', classId)
    .neq('student_id', studentId)
    .order('created_at', { ascending: false })
    .limit(10);

  // Similarity analysis with AI
  const prompt = `Compare this doubt with others and find matches:

Current Student's Doubt: "${studentDoubt}"

Other Students' Doubts:
${(classStudents || []).map((d: any, i: number) => `${i + 1}. "${d.doubt_text}" (from student_id: ${d.student_id})`).join('\n')}

Find which doubts are semantically similar (even if worded differently) and could benefit from peer discussion.

Respond in JSON format:
{
  "matches": [
    {
      "studentId": "student_id",
      "doubt": "their doubt text",
      "similarity": 0-100,
      "reasonForMatch": "why these are similar doubts",
      "discussionPotential": "why talking about this would help both"
    }
  ],
  "bestMatch": {"studentId": "best match student", "similarity": score},
  "groupDiscussionTopic": "What would students discussing this learn together?",
  "conversationStarters": ["Starter 1", "Starter 2"]
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: 'user', content: prompt }],
  }, FAST_MODELS);

  try {
    const text = response.choices[0].message.content || '';
    const result = JSON.parse(extractJSON(text));

    return {
      ...result,
      requestingStudentId: studentId,
      matchingTimestamp: new Date().toISOString()
    };
  } catch (e) {
    console.error('Peer matching parse error:', e);
    return { error: 'Peer matching failed' };
  }
}

// 2. TEACHER INSIGHT DASHBOARD - Shows class-wide confusion zones
async function generateTeacherInsights(classId: string) {
  // Get class quiz data
  const { data: quizzes } = await supabase
    .from('quiz_results')
    .select('question_id, student_id, score, attempted_at, quiz_topic')
    .eq('class_id', classId)
    .order('attempted_at', { ascending: false })
    .limit(100);

  // Analyze confusion patterns
  const prompt = `Analyze quiz performance data for a class and identify teaching insights:

Quiz Performance Summary:
${(quizzes || []).length} recent quiz attempts

Calculate:
1. Overall class average
2. Topics where >40% of students struggle
3. Concepts showing improvement over time
4. Learning bottlenecks (topics before which performance drops)

Respond in JSON format:
{
  "classAverageScore": number,
  "confusionZones": [
    {
      "topic": "topic name",
      "failureRate": 0-100,
      "affectedStudents": number,
      "recommendation": "How to teach this better",
      "suggestedActivities": ["activity 1", "activity 2"],
      "prerequisiteGaps": ["What they might not understand"]
    }
  ],
  "strengths": ["Strong topic 1", "Strong topic 2"],
  "overallTeachingTips": ["Tip 1", "Tip 2"],
  "suggestedRethinkingIntervals": ["Topic to revisit next week", "Topic to revisit later"],
  "classReadinesScore": 0-100,
  "nextSteps": "What to teach next based on readiness"
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: 'user', content: prompt }],
  }, FAST_MODELS);

  try {
    const text = response.choices[0].message.content || '';
    return JSON.parse(extractJSON(text));
  } catch (e) {
    console.error('Teacher insights parse error:', e);
    return { error: 'Teacher insights failed' };
  }
}

// 3. OFFLINE MODE FUNCTIONALITY - Prepare content for no/low-data access
async function prepareOfflineContent(
  topicId: string,
  contentType: 'lesson' | 'quiz' | 'notes' | 'all'
) {
  // Get existing content
  const { data: content } = await supabase
    .from('lesson_content')
    .select('*')
    .eq('topic_id', topicId)
    .limit(1);

  const { data: quizzes } = await supabase
    .from('quizzes')
    .select('*')
    .eq('topic_id', topicId)
    .limit(5);

  const prompt = `Optimize this content for offline/low-data use (compress without losing quality) for the topic: "${topicId}":

${contentType === 'lesson' || contentType === 'all' ? `
EXISTING LESSON CONTENT (can be empty, generate from scratch if needed using your professional teaching knowledge):
${content?.[0]?.content || ''}
` : ''}

${contentType === 'quiz' || contentType === 'all' ? `
EXISTING QUIZ DATA:
${quizzes?.length || 0} quizzes found
` : ''}

Create offline-optimized version that:
1. Removes unnecessary formatting
2. Compresses images/videos to low-bandwidth descriptions
3. Uses short, scannable text
4. Maintains learning value
5. Works on basic phones (SMS/2G requirements)
6. IMPORTANT: Generate 3 practice questions for the "offlineQuiz" field. Ensure "correctAnswer" matches the exact string in "options" OR the simple letter (e.g. "A").

Respond in JSON format:
{
  "topicTitle": "Extracted topic name",
  "offlineLesson": "Compressed lesson text",
  "offlineQuiz": [
    {
      "question": "Question text",
      "options": ["Option A text", "Option B text", "Option C text", "Option D text"],
      "correctAnswer": "Option A text",
      "explanation": "Briefly why this is correct"
    }
  ],
  "imageDescriptions": ["Image 1 description", "Image 2 description"],
  "estimatedDataSize": "KB",
  "downloadTime": {"2g": "minutes", "3g": "seconds", "wifi": "seconds"},
  "compressionRatio": 0.3,
  "methods": ["Gzip", "Text compression", "SVG instead of PNG"],
  "functionality": {
    "canReadLessons": true,
    "canTakeQuiz": true,
    "canSubmitAnswers": true,
    "syncWhenOnline": true
  },
  "offlineFeatures": ["Feature 1", "Feature 2"],
  "dataUsageEstimates": {"perLesson": "KB", "perQuiz": "KB", "perWeek": "MB"}
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: 'user', content: prompt }],
  }, FAST_MODELS);

  try {
    const text = response.choices[0].message.content || '';
    return JSON.parse(extractJSON(text));
  } catch (e) {
    console.error('Offline mode parse error:', e);
    return { error: 'Offline mode failed' };
  }
}

// 4. EXPORT TEACHER ANALYTICS - Download detailed class reports
async function generateTeacherReport(classId: string, reportFormat: 'json' | 'csv' | 'pdf') {
  const { data: students } = await supabase
    .from('users')
    .select('id, name, email')
    .eq('class_id', classId);

  const { data: results } = await supabase
    .from('quiz_results')
    .select('*')
    .eq('class_id', classId);

  const prompt = `Generate comprehensive teacher report from data:
  
Class: ${classId}
Students: ${students?.length || 0}
Quiz Attempts: ${results?.length || 0}

Create a detailed report with:
1. Student-wise performance
2. Topic-wise analysis
3. Progress over time
4. Recommendations for each student
5. Class-wide insights
6. Actionable next steps

Respond in JSON format:
{
  "reportTitle": "Class Performance Report",
  "generatedDate": "ISO date",
  "classStats": {
    "studentCount": number,
    "averageScore": number,
    "topPerformer": "name",
    "studentNeedingHelp": "name"
  },
  "studentReports": [
    {
      "studentId": "id",
      "name": "Student Name",
      "average": number,
      "trend": "improving/declining/stable",
      "strengths": ["Topic 1"],
      "needsHelp": ["Topic 2"],
      "recommendation": "Personalized advice"
    }
  ],
  "topicAnalysis": [
    {
      "topic": "name",
      "classAverage": number,
      "passRate": number,
      "teachingRecommendation": "How to improve"
    }
  ],
  "exportFormats": {
    "json": true,
    "csv": "student,topic,score,date",
    "pdf": "suggested layout"
  }
}`;

  const { response } = await llmOrchestrator.chatCompletionWithFallback({
    messages: [{ role: 'user', content: prompt }],
  }, FAST_MODELS);

  try {
    const text = response.choices[0].message.content || '';
    return JSON.parse(extractJSON(text));
  } catch (e) {
    console.error('Teacher report parse error:', e);
    return { error: 'Report failed' };
  }
}

// ============================================
// MAIN API HANDLER
// ============================================

export async function POST(request: Request) {
  try {
    const { action, ...params } = await request.json();

    switch (action) {
      case 'matchPeerDoubts':
        return Response.json(
          await matchPeerDoubts(
            params.studentDoubt,
            params.studentId,
            params.classId
          )
        );

      case 'generateTeacherInsights':
        return Response.json(
          await generateTeacherInsights(params.classId)
        );

      case 'prepareOfflineContent':
        return Response.json(
          await prepareOfflineContent(
            params.topicId,
            params.contentType || 'all'
          )
        );

      case 'generateTeacherReport':
        return Response.json(
          await generateTeacherReport(
            params.classId,
            params.reportFormat || 'json'
          )
        );

      default:
        return Response.json({ error: 'Unknown action' }, { status: 400 });
    }
  } catch (error: any) {
    console.error('Social Features API Error in Refactor:', error);
    return Response.json(
      { error: `Failed to process social features request: ${error.message || 'Unknown error'}` },
      { status: 500 }
    );
  }
}
