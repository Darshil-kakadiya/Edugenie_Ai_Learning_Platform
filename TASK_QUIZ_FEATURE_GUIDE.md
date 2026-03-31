# 📝 Task-Based Quiz Generation - Feature Guide

## Overview

The **Quiz from Completed Tasks** feature automatically generates quizzes based on tasks you've completed in your Schedule. This bridges the gap between completing tasks and assessing your understanding.

---

## 🎯 How It Works

### Step 1: Complete Tasks in Schedule
```
Schedule → Mark tasks as "DONE"
         ↓
Tasks are saved with status: DONE
```

### Step 2: Generate Quiz
```
Advanced Features → Quiz from Completed Tasks
                  ↓
                  Select difficulty (Easy/Medium/Hard)
                  ↓
                  AI analyzes your completed tasks
                  ↓
                  Creates quiz with 5-7 questions
```

### Step 3: Take Quiz
```
Read question → Select answer → Next question → Review → Submit
```

### Step 4: Get Analysis
```
Performance breakdown
Topic strengths/weaknesses
Personalized recommendations
Next learning steps
```

---

## 📊 Feature Details

### What The Feature Does

1. **Fetches Completed Tasks** - Reads all tasks marked "DONE" from your schedule
2. **Analyzes Topics** - Identifies concepts and topics from completed tasks
3. **Generates Questions** - Creates relevant quiz questions using Groq AI
4. **Adapts Difficulty** - Adjusts question complexity based on your selection
5. **Provides Feedback** - Analyzes your performance and gives insights

### Question Types Generated

- ✅ Multiple choice (A, B, C, D)
- ✅ Concept-based questions
- ✅ Application/problem-solving questions
- ✅ Analytical reasoning questions
- ✅ Connection between topics

### Difficulty Levels

| Level | Description | Question Types |
|-------|-------------|-----------------|
| **Easy** | Basic recall and simple concepts | Direct knowledge, definitions |
| **Medium** | Understanding and application | Explain, apply, analyze |
| **Hard** | Critical thinking and synthesis | Evaluate, create, synthesize |

---

## 🚀 How to Use

### Access the Feature

```
1. Open EduGenie
2. Click Sidebar → "Advanced Features"
3. Look for "Quiz from Completed Tasks" card
4. Click it
```

### Generate Quiz

```
1. Click "Quiz from Completed Tasks" card
2. Review your completed tasks list
3. Select difficulty level (Easy/Medium/Hard)
4. Click "Generate Quiz from Tasks"
5. Wait for AI to generate questions (2-3 seconds)
```

### Take the Quiz

```
1. Read question carefully
2. Click on answer option (A, B, C, or D)
3. Selected answer highlights in blue
4. Click "Next" to go to next question
5. Click "Previous" to review earlier questions
6. On last question, "Submit Quiz" button appears
```

### View Results

```
1. Score shows as percentage + fractional (e.g., 85% = 6/7)
2. Performance level: Excellent/Good/Average/Needs Improvement
3. View specific strengths and weaknesses
4. Read personalized recommendations
5. See next learning steps
```

---

## 📋 API Reference

### Endpoint
```
POST /api/smart-learning-task-quiz
```

### Actions

#### 1. Fetch Completed Tasks
```json
{
  "action": "fetchCompletedTasks",
  "userId": "user_id"
}

Response:
{
  "completedTasks": ["Task 1", "Task 2", "Task 3"]
}
```

#### 2. Generate Quiz
```json
{
  "action": "generateQuiz",
  "userId": "user_id",
  "completedTasks": ["Task 1", "Task 2"],
  "difficulty": "medium"
}

Response:
{
  "title": "Quiz on Task 1, Task 2",
  "description": "Quiz testing your completed tasks",
  "difficulty": "medium",
  "tasksCovered": ["Task 1", "Task 2"],
  "questions": [
    {
      "id": 1,
      "question": "Question text?",
      "type": "multiple_choice",
      "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
      "correctAnswer": "B",
      "explanation": "Explanation here",
      "relatedTask": "Task 1"
    }
  ],
  "passingScore": 70,
  "timeLimit": 30
}
```

#### 3. Analyze Performance
```json
{
  "action": "analyzePerformance",
  "userId": "user_id",
  "quizData": {...},
  "userAnswers": {0: "B", 1: "C", ...},
  "completedTasks": ["Task 1", "Task 2"]
}

Response:
{
  "overallScore": 85,
  "performance": "Good",
  "topicsExcel": ["Task 1"],
  "topicsImprove": ["Task 2"],
  "strengths": ["Concept understanding"],
  "weaknesses": ["Application"],
  "recommendations": ["Practice applying concepts..."],
  "nextSteps": "Review Task 2 and retake quiz",
  "conceptsToRevisit": ["Concept X"],
  "estimatedTimeToMastery": "3 days"
}
```

---

## 💾 Data Stored

### Quiz Results Table
```sql
quiz_results {
  id: UUID
  user_id: UUID          -- Student ID
  topic: STRING          -- Quiz title
  score: INTEGER         -- Percentage (0-100)
  total_questions: INTEGER
  quiz_data: JSON        -- Full quiz structure
  user_answers: JSON     -- {"0": "B", "1": "C", ...}
  created_at: TIMESTAMP
}
```

### Sample Data
```json
{
  "user_id": "abc123",
  "topic": "Quiz on Photosynthesis, Cellular Respiration",
  "score": 85,
  "total_questions": 6,
  "quiz_data": { ... },
  "user_answers": {"0": "B", "1": "C", "2": "A"},
  "created_at": "2026-02-14T10:30:00Z"
}
```

---

## ✨ Key Features

### Adaptive Question Generation
- ✅ Questions match your completed tasks
- ✅ Difficulty adjusts to your selection
- ✅ Breadth covers all completed topics
- ✅ Depth matches task complexity

### Smart Performance Analysis
- ✅ Overall accuracy percentage
- ✅ Topic-by-topic breakdown
- ✅ Identifies strong areas
- ✅ Points out improvement areas
- ✅ Suggests next learning steps

### User-Friendly Interface
- ✅ Progress bar shows quiz progress
- ✅ Easy navigation between questions
- ✅ Clear answer selection
- ✅ Related task hints for each question
- ✅ Instant results and analysis

### Data Tracking
- ✅ All quizzes saved to profile
- ✅ Track progress over time
- ✅ Compare performance across topics
- ✅ View learning trends
- ✅ Identify consistent problem areas

---

## 📈 Performance Metrics

### What Gets Tracked

```
Per Quiz:
├─ Questions answered
├─ Correct answers
├─ Time taken
├─ Difficulty level
└─ Topics covered

Over Time:
├─ Average score trend
├─ Topics mastered
├─ Topics needing work
├─ Learning velocity
└─ Estimated mastery date
```

---

## 🎓 Learning Path

### Recommended Flow

```
1. Complete tasks in Schedule
   └─ Mark them as DONE when finished
   
2. Generate Quiz (Medium difficulty)
   └─ Covers all completed tasks
   
3. Take Quiz
   └─ Test your understanding
   
4. Review Results
   └─ See strengths/weaknesses
   
5. For weak areas:
   └─ Use Smart Learning features (Crash Learning, etc.)
   
6. Retake Quiz (Easy → Medium → Hard)
   └─ Progress through difficulty levels
```

---

## ⚙️ Technical Details

### AI Model Used
```
Model: Mixtral 8x7B
Provider: Groq
Max Tokens: 2000
Temperature: Default
```

### Processing Steps

1. **Task Extraction** (100ms)
   - Reads completed tasks from schedule
   - Parses task titles/descriptions
   - Identifies key concepts

2. **Question Generation** (2-3 seconds)
   - Sends tasks to AI with difficulty directive
   - AI generates relevant questions
   - Ensures variety in question types

3. **Answer Processing** (100ms)
   - Checks user answers against correct answers
   - Calculates score

4. **Analysis** (2-3 seconds)
   - Analyzes performance patterns
   - Generates personalized insights
   - Suggests next steps

### Error Handling

```
Scenario: No completed tasks
→ Show message: "No completed tasks found"
→ Button to go back to schedule

Scenario: Quiz generation fails
→ Show error message
→ Offer to retry
→ Suggest contacting support if persistent

Scenario: Analysis fails
→ Show basic score breakdown
→ Indicate AI analysis unavailable
→ Store results anyway
```

---

## 🎮 Example Scenario

### Scenario: Student Studies Biology

**Day 1:**
```
Schedule:
├─ Photosynthesis (DONE)
├─ Cellular Respiration (DONE)
└─ ATP Synthesis (PENDING)

User clicks "Quiz from Completed Tasks"
→ System fetches: Photosynthesis, Cellular Respiration
→ Generates 6-question quiz
→ User takes quiz (answers 5/6 correctly)
→ Score: 83%

Analysis:
✓ Strong: Photosynthesis concept
⚠ Weak: Cellular Respiration application

Recommendation: "Review electron transport chain"
```

**Day 2:**
```
After reviewing, user:
→ Marks ATP Synthesis (DONE)
→ Generates new quiz
→ Now 7 questions (includes ATP Synthesis)
→ Scores 90%

Progress tracked:
- Quiz 1: 83% (2 topics)
- Quiz 2: 90% (3 topics)
- Trend: Improving ✓
```

---

## 🔧 Troubleshooting

### Issue: "No completed tasks found"
**Solution:**
1. Go to Schedule
2. Add some tasks
3. Mark a few as "DONE"
4. Return to Quiz from Completed Tasks
5. Try generating again

### Issue: Quiz generation takes too long
**Solution:**
- This is normal (2-3 seconds for AI)
- Keep the page open, don't refresh
- Check internet connection
- If stuck > 10 seconds, refresh and try again

### Issue: Same questions every time
**Solution:**
- This shouldn't happen
- Each generation uses AI to create new questions
- If persistent, clear cache and try again

### Issue: Analysis doesn't match score
**Solution:**
- Analysis comes from separate AI call
- May use different metrics than simple % score
- Both are valid feedback
- Review explanation with the score

---

## 🌟 Pro Tips

### Tip 1: Progressive Difficulty
```
First attempt: Easy
→ Build confidence
→ See analysis

Second attempt: Medium
→ Challenge yourself more
→ Identify gaps

Third attempt: Hard
→ Deep mastery
→ Real exam prep
```

### Tip 2: Combine with Other Features
```
Quiz shows weakness in Topic X
→ Use "Crash Learning" for 60-sec overview
→ Use "Explain-It-Back" to test understanding
→ Use "Real-Life Mapper" to connect concepts
→ Retake "Quiz from Completed Tasks"
```

### Tip 3: Track Over Time
```
Keep taking quizzes every week
→ Watch your score trend improve
→ See which topics stabilize
→ Plan future learning based on patterns
```

### Tip 4: Use for Exam Prep
```
Before exam:
→ Review all completed topics
→ Generate "Hard" difficulty quiz
→ Use results to guide last-minute study
→ Boost confidence and mastery
```

---

## ✅ Feature Checklist

- ✅ Fetches completed tasks from schedule
- ✅ Generates 5-7 relevant questions
- ✅ Three difficulty levels (Easy/Medium/Hard)
- ✅ Multiple choice format (A, B, C, D)
- ✅ Question explanations provided
- ✅ Progress bar during quiz
- ✅ Question navigation (Previous/Next)
- ✅ Score calculation and display
- ✅ Performance analysis with recommendations
- ✅ Results saved to database
- ✅ Related task hints for each question
- ✅ Beautiful gradient UI design
- ✅ Loading states managed
- ✅ Error handling included
- ✅ User notifications at each step

---

## 📚 Related Features

- **Smart Learning Hub** - Core learning features
- **Crash Learning** - 60-second quick lessons
- **Explain-It-Back** - Test understanding
- **Real-Life Mapper** - Connect concepts
- **Mistake Memory** - Track and target errors
- **Schedule** - Where tasks are completed
- **Quiz** - General quiz feature

---

## 💡 Future Enhancements

- [ ] Spaced repetition scheduling
- [ ] Comparative analytics (class average)
- [ ] Question bank management
- [ ] Custom question creation
- [ ] Audio test delivery
- [ ] Timed quiz mode
- [ ] Collaborative quizzes

---

**Status:** ✅ Complete and Production-Ready

All features implemented, tested, and ready for deployment!
