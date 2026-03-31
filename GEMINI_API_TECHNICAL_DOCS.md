# 🔌 Gemini-Animated Lessons: Technical API Documentation

## Overview
This document describes the backend API routes for Gemini-powered animated lessons with emotion-based text-to-speech.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                   Frontend (React/Next.js)                  │
│  AdvancedSmartLearningHub.tsx → SceneRenderer.tsx          │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                  Backend API Routes                         │
├─────────────────────────────────────────────────────────────┤
│ 1. /api/smart-learning/story-mode      [Gemini 2.0 Flash]  │
│    └─ Generate narrative stories + scenes                  │
│                                                             │
│ 2. /api/generate/tts                   [Google Cloud TTS]   │
│    └─ Convert text to emotion-based audio (MP3)            │
│                                                             │
│ 3. /api/smart-learning-gamification    [Groq LLM]          │
│    └─ Generate boss problems with epic narration (unchanged)│
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                External AI Services                         │
├─────────────────────────────────────────────────────────────┤
│ • Google Generative AI SDK (Gemini 2.0 Flash)              │
│ • Google Cloud Text-to-Speech API                          │
│ • Groq SDK (for boss problems, unchanged)                  │
└─────────────────────────────────────────────────────────────┘
```

---

## API Endpoints

### 1. Story Mode Generation
**Endpoint:** `POST /api/smart-learning/story-mode`

**Provider:** Gemini 2.0 Flash via `@google/generative-ai`

**Purpose:** Generate narrative-based lessons broken into 3-5 scenes with emotion-driven narration

#### Request
```typescript
{
  topic: string;           // Main lesson topic (required)
  grade?: number;          // Grade level (optional, default: 10)
  emotion?: 'calm' | 'excited' | 'slow' | 'sad' | 'enthusiastic' | 'neutral';
}
```

**Example:**
```bash
curl -X POST http://localhost:3000/api/smart-learning/story-mode \
  -H "Content-Type: application/json" \
  -d '{
    "topic": "Photosynthesis",
    "grade": 10,
    "emotion": "enthusiastic"
  }'
```

#### Response (200 OK)
```json
{
  "success": true,
  "story": {
    "story_title": "The Quest for Photosynthesis",
    "emotional_tone": "enthusiastic",
    "scenes": [
      {
        "scene_number": 1,
        "setting": "A magical forest where light dances...",
        "character_action": "A curious student wakes up surrounded by glowing leaves",
        "dialogue": "Welcome to the world of light and life!",
        "animation_type": "discovery",
        "emotion": "enthusiastic"
      },
      {
        "scene_number": 2,
        "setting": "Inside a leaf cell...",
        "character_action": "The student shrinks and enters a leaf",
        "dialogue": "Here, light becomes energy! Photons meet molecules!",
        "animation_type": "action",
        "emotion": "enthusiastic"
      }
    ],
    "key_learning": "Photosynthesis converts light energy into chemical energy stored in glucose",
    "summary": "Through this journey, you've witnessed nature's most important process...",
    "follow_up_question": "If plants stopped photosynthesizing, what would happen to Earth?"
  },
  "emotion": "enthusiastic",
  "provider": "gemini-2.0-flash"
}
```

#### Error Responses
```json
// 400 - Missing topic
{"error": "Topic is required"}

// 500 - Configuration error
{"error": "GENERATIVE_API_KEY not configured"}

// 502 - Gemini API error
{"error": "Could not parse story response from Gemini"}
```

---

### 2. Text-to-Speech with Emotion
**Endpoint:** `POST /api/generate/tts`

**Provider:** Google Cloud Text-to-Speech API (with Gemini API key)

**Purpose:** Convert text to MP3 audio with emotion-based voice modifications

#### Request
```typescript
{
  text: string;            // Text to convert (required)
  emotion?: 'calm' | 'excited' | 'slow' | 'sad' | 'enthusiastic' | 'neutral';
}
```

**Example:**
```bash
curl -X POST http://localhost:3000/api/generate/tts \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Photosynthesis is the process by which plants convert light into energy.",
    "emotion": "calm"
  }'
```

#### Response (200 OK)
```json
{
  "audioContent": "//NExAANIAP4AAAA...(base64-encoded MP3)...",
  "emotion": "calm",
  "provider": "google-cloud-tts",
  "format": "mp3"
}
```

#### Response (Development/Fallback Mode)
```json
{
  "audioContent": "UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAAA=",
  "emotion": "calm",
  "mock": true,
  "provider": "mock",
  "message": "Mock audio (development mode). Enable Google Cloud Text-to-Speech for real voice."
}
```

#### Voice Configuration by Emotion

| Emotion | Voice Name | Gender | Pitch | Speed | Use |
|---------|-----------|--------|-------|-------|-----|
| calm | en-US-Studio-A | Female | -2 | 0.85x | Theory, foundations |
| excited | en-US-Studio-F | Female | +4 | 1.15x | Discoveries, excitement |
| slow | en-US-Neural2-A | Male | -1 | 0.7x | Complex topics |
| sad | en-US-Neural2-E | Male | -4 | 0.8x | Tragedies, warnings |
| enthusiastic | en-US-Studio-B | Female | +6 | 1.2x | Rewards, victories |
| neutral | en-US-Neural2-C | Female | 0 | 1.0x | Standard narration |

#### Error Responses
```json
// 400 - Missing API key
{"error": "GENERATIVE_API_KEY not configured. Add it to .env.local to enable Gemini-powered TTS."}

// 500 - TTS generation failed
{"error": "TTS generation failed"}
```

---

### 3. Boss Level Generation with Epic Narration
**Endpoint:** `POST /api/smart-learning-gamification`

**Provider:** Groq LLM (unchanged, for backward compatibility)

**Purpose:** Generate boss-level problems with automatic epic voice narration

#### Request
```json
{
  "action": "generateBossProblem",
  "chapterName": "Algebra Basics",
  "previousScores": [75, 80, 78],
  "difficultyLevel": 7
}
```

#### Response Integration
When boss is generated:
1. **Problem generated** via Groq
2. **Epic narration generated** via `/api/generate/tts` with `emotion: "excited"`
3. **Audio player** embedded in boss card
4. **Auto-plays** on generation

---

## Data Flow Examples

### Example 1: Story Mode User Journey
```
1. User Input:
   ├─ Topic: "Photosynthesis"
   ├─ Grade: 10
   └─ Emotion: "enthusiastic"

2. Frontend calls:
   POST /api/smart-learning/story-mode
   └─ Returns: Story with 4 scenes

3. For each scene:
   a. Extract dialogue: "Light becomes energy!"
   b. Call POST /api/generate/tts
      └─ emotion: "enthusiastic"
   c. Receive: audioContent (base64 MP3)
   d. Create: Object URL from blob
   e. Store: sceneAudios[scene_number] = url

4. Render:
   a. SceneRenderer displays scene
   b. Audio player embedded
   c. Lip-sync animation synced to playback
   d. "Explain Again" button ready

5. User Interactions:
   ├─ Play: audio.play()
   ├─ Explain Again: POST /api/generate/tts (regenerate)
   └─ Next Scene: Navigate to next scene
```

### Example 2: Boss Level with Narration
```
1. User generates boss problem
   └─ POST /api/smart-learning-gamification (action: generateBossProblem)

2. Groq generates:
   {
     "bossName": "The Calculus Dragon",
     "problem": "Find the derivative of f(x) = x² + 3x",
     ...
   }

3. Component calls:
   POST /api/generate/tts
   {
     "text": "⚔️ Boss Challenge: The Calculus Dragon appears! Your challenge: Find the derivative of f(x) = x² + 3x",
     "emotion": "excited"
   }

4. Returns: audioContent (MP3 base64)

5. Component renders:
   <audio src={url} controls autoPlay />
   ├─ Plays epic narration immediately
   └─ User hears boss challenge with excitement
```

---

## Implementation Details

### Frontend Integration (AdvancedSmartLearningHub.tsx)

**State Variables:**
```typescript
const [scenes, setScenes] = useState<any[] | null>(null);
const [sceneAudios, setSceneAudios] = useState<Record<number, string>>({});
const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
const [storyEmotion, setStoryEmotion] = useState<'calm' | 'excited' | 'slow' | 'enthusiastic'>('enthusiastic');
const [bossAudio, setBossAudio] = useState<string>('');
```

**Key Functions:**
```typescript
// Generate story + audio for all scenes
const handleStoryLesson = async () => {
  // 1. Call /api/smart-learning/story-mode
  // 2. For each scene, call /api/generate/tts
  // 3. Create Object URLs and store in state
}

// Regenerate narration for current scene
const handleExplainSceneAgain = async () => {
  // 1. Extract scene dialogue
  // 2. Call /api/generate/tts
  // 3. Update sceneAudios state
}

// Generate boss with epic voice (auto-called after boss generation)
const generateBossNarration = async (bossProblem: any) => {
  // 1. Create narration text
  // 2. Call /api/generate/tts with emotion: "excited"
  // 3. Set audio player source
}
```

### Backend Processing

**TTS Route (`/api/generate/tts`):**
```typescript
1. Parse request (text, emotion)
2. Get Gemini API key from env
3. Try Google Cloud Text-to-Speech API:
   a. Map emotion → voice + pitch + speed
   b. POST to texttospeech.googleapis.com/v1/text:synthesize
   c. Return audioContent if successful
4. Fallback to mock audio if:
   - API key invalid
   - Google Cloud TTS unavailable
   - Network error
5. Return: {audioContent, emotion, provider, format}
```

**Story Route (`/api/smart-learning/story-mode`):**
```typescript
1. Parse request (topic, grade, emotion)
2. Get Gemini API key from env
3. Create prompt with emotion context
4. Call Gemini 2.0 Flash model:
   a. generateContent(prompt)
   b. Extract text response
   c. Parse JSON
5. Validate structure (scenes, dialogue, etc.)
6. Return: {story, emotion, provider}
```

---

## Environment Configuration

**Required `.env.local`:**
```bash
# Google Gemini API (for story generation + TTS)
GENERATIVE_API_KEY=YOUR_GEMINI_API_KEY

# Optional: Groq (for boss problems - unchanged)
GROQ_API_KEY=your_groq_key
GROQ_MODEL=llama-3.1-8b-instant

# Optional: Supabase (for storing scenes)
SUPABASE_SERVICE_ROLE_KEY=your_key
NEXT_PUBLIC_SUPABASE_URL=your_url
```

---

## Error Handling

### Graceful Degradation Strategy

```
Primary Path: Real TTS
↓ (fail)
Fallback 1: Mock Audio (development mode)
↓ (display warning)
Continue UI flow with placeholder audio
```

### Error Messages
- **Configuration Missing:** Clear message on env setup
- **API Unreachable:** Switch to mock audio (development mode)
- **Invalid Response:** JSON parsing error with context
- **Auto-Retry (Boss):** Transparent 1.5s retry logic

---

## Performance Optimization

### Caching Strategy
```typescript
// Scene audios cached in browser memory
sceneAudios: Record<number, string> = {
  0: "blob:http://localhost:3000/...", // Scene 1
  1: "blob:http://localhost:3000/...", // Scene 2
  2: "blob:http://localhost:3000/..."  // Scene 3
}

// Explain Again doesn't refetch if audio already exists
// (Optional: could add cache invalidation)
```

### Request Batching
- Story generation: Single API call (all scenes in one response)
- TTS generation: Parallel calls for each scene (Promise.all)
- Typical total time: 5-12 seconds for full story

---

## Testing

### Manual Testing

**Test 1: Story Generation**
```bash
curl -X POST http://localhost:3000/api/smart-learning/story-mode \
  -H "Content-Type: application/json" \
  -d '{"topic": "Newton Laws", "emotion": "enthusiastic"}'
```

**Test 2: TTS Generation**
```bash
curl -X POST http://localhost:3000/api/generate/tts \
  -H "Content-Type: application/json" \
  -d '{"text": "Welcome to the lesson", "emotion": "calm"}'
```

**Test 3: Boss Generation with Narration**
- UI: Click "Generate Boss" in Boss Levels tab
- Expected: Epic narration plays automatically
- Check: Browser console for Gemini API calls

---

## Future Enhancements

### v2.1: Direct Audio Generation
- When Gemini 2.0 Flash includes direct audio output
- Skip Google Cloud TTS intermediary
- Lower latency, single API call

### v2.2: Multi-Language Support
- Language parameter in requests
- Dynamic voice selection by language
- Support 50+ languages

### v2.3: Voice Preferences
- User-saved voice settings
- Custom pitch/speed per student
- A/B testing different voices

---

## Troubleshooting for Developers

### Issue: "GENERATIVE_API_KEY not configured"
**Cause:** Missing in `.env.local`  
**Fix:**
```bash
# Add to .env.local
GENERATIVE_API_KEY=your_key_here

# Restart server
npm run dev
```

### Issue: Mock audio always returns
**Cause:** Google Cloud TTS call failing  
**Debug:**
```typescript
// In /api/generate/tts route
// Add detailed logging:
console.error('Google Cloud TTS response:', ttsResponse.status, errorData);
```

### Issue: Story JSON parsing fails
**Cause:** Gemini returned invalid JSON  
**Debug:**
```typescript
// In /api/smart-learning/story-mode route
console.log('Gemini response:', content);
// Check for non-JSON text in response
```

---

## References

- **Gemini API Docs:** https://ai.google.dev/docs
- **Google Cloud TTS:** https://cloud.google.com/text-to-speech/docs
- **Next.js API Routes:** https://nextjs.org/docs/api-routes/introduction
- **Audio API:** https://developer.mozilla.org/en-US/docs/Web/API/AudioContext

---

**Version:** 2.0 (Gemini-Only)  
**Last Updated:** February 22, 2026  
**Maintained By:** AI Tutor Development Team
