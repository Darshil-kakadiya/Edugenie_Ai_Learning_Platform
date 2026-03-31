-- ============================================
-- DATABASE SCHEMA FOR AI TUTOR APPLICATION
-- ============================================

-- Extension required for UUID generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Extension for Vector Search (Persistent PDF Memory)
CREATE EXTENSION IF NOT EXISTS vector;

-- ============================================
-- 1. PROFILES TABLE (Extends Supabase Auth)
-- ============================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email text,
    full_name text,
    skills text[] DEFAULT '{}'::text[],
    created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at timestamptz DEFAULT timezone('utc'::text, now())
);

-- Indexes on profiles
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(id);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_skills ON public.profiles USING GIN(skills);

-- Enable Row Level Security (RLS) for profiles table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- ============================================
-- 2. PDFS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.pdfs (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    file_name text,
    content text,
    file_size integer,
    is_processed boolean DEFAULT false,
    is_scanned boolean DEFAULT false,
    page_images text[] DEFAULT '{}'::text[],
    metadata jsonb DEFAULT '{}'::jsonb,
    uploaded_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Indexes on pdfs
CREATE INDEX IF NOT EXISTS idx_pdfs_user_id ON public.pdfs(user_id);
CREATE INDEX IF NOT EXISTS idx_pdfs_uploaded_at ON public.pdfs(uploaded_at);

-- Enable RLS for pdfs
ALTER TABLE public.pdfs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for pdfs
CREATE POLICY "Users can view own pdfs" ON public.pdfs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own pdfs" ON public.pdfs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own pdfs" ON public.pdfs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own pdfs" ON public.pdfs FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- 3. CHAT SESSIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.chat_sessions (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    title text DEFAULT 'New Chat'::text,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Indexes on chat_sessions
CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_id ON public.chat_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_updated_at ON public.chat_sessions(updated_at);

-- Enable RLS for chat_sessions
ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for chat_sessions
CREATE POLICY "Users can view own chat sessions" ON public.chat_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own chat sessions" ON public.chat_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own chat sessions" ON public.chat_sessions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own chat sessions" ON public.chat_sessions FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- 4. CHAT MESSAGES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.chat_messages (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    session_id uuid REFERENCES public.chat_sessions(id) ON DELETE CASCADE,
    user_id uuid REFERENCES auth.users(id),
    role text CHECK (role IN ('user', 'assistant', 'system')),
    content text,
    created_at timestamptz DEFAULT now()
);

-- Indexes on chat_messages
CREATE INDEX IF NOT EXISTS idx_chat_messages_session_id ON public.chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_user_id ON public.chat_messages(user_id);

-- Enable RLS for chat_messages
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for chat_messages
CREATE POLICY "Users can view own chat messages" ON public.chat_messages FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own chat messages" ON public.chat_messages FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own chat messages" ON public.chat_messages FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- 5. SCHEDULES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.schedules (
    id bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    name text DEFAULT 'Untitled Schedule'::text,
    content jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indexes on schedules
CREATE INDEX IF NOT EXISTS idx_schedules_user_id ON public.schedules(user_id);
CREATE INDEX IF NOT EXISTS idx_schedules_created_at ON public.schedules(created_at);

-- Enable RLS for schedules
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;

-- RLS Policies for schedules
CREATE POLICY "Users can view own schedules" ON public.schedules FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own schedules" ON public.schedules FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own schedules" ON public.schedules FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own schedules" ON public.schedules FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- 6. QUIZ RESULTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.quiz_results (
    id bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    topic text,
    score integer,
    total_questions integer,
    quiz_data jsonb NOT NULL,
    user_answers jsonb NOT NULL,
    ai_analysis jsonb,
    created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indexes on quiz_results
CREATE INDEX IF NOT EXISTS idx_quiz_results_user_id ON public.quiz_results(user_id);
CREATE INDEX IF NOT EXISTS idx_quiz_results_created_at ON public.quiz_results(created_at);
CREATE INDEX IF NOT EXISTS idx_quiz_results_topic ON public.quiz_results(topic);

-- Enable RLS for quiz_results
ALTER TABLE public.quiz_results ENABLE ROW LEVEL SECURITY;

-- RLS Policies for quiz_results
CREATE POLICY "Users can view own quiz results" ON public.quiz_results FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own quiz results" ON public.quiz_results FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own quiz results" ON public.quiz_results FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- 7. GOOGLE CALENDAR TOKENS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.google_calendar_tokens (
    user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    access_token text,
    refresh_token text NOT NULL,
    scope text,
    token_type text,
    expiry_date timestamptz,
    created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at timestamptz DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_google_calendar_tokens_user_id ON public.google_calendar_tokens(user_id);

ALTER TABLE public.google_calendar_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own google tokens" ON public.google_calendar_tokens FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own google tokens" ON public.google_calendar_tokens FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own google tokens" ON public.google_calendar_tokens FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own google tokens" ON public.google_calendar_tokens FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- AUTO UPDATE TIMESTAMP TRIGGER
-- ============================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_pdfs_updated_at BEFORE UPDATE ON public.pdfs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_chat_sessions_updated_at BEFORE UPDATE ON public.chat_sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_google_calendar_tokens_updated_at BEFORE UPDATE ON public.google_calendar_tokens FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- USEFUL QUERIES (EXAMPLES)
-- ============================================
-- Query to view user profile with skills
-- SELECT id, full_name, email, skills, created_at FROM public.profiles WHERE id = 'user-uuid-here';

-- Query to search users by skill
-- SELECT id, full_name, skills FROM public.profiles WHERE 'Python' = ANY(skills);

-- Query to count users per skill
-- SELECT unnest(skills) as skill, COUNT(*) as user_count FROM public.profiles GROUP BY skill ORDER BY user_count DESC;

-- Query to view user chat sessions
-- SELECT * FROM public.chat_sessions WHERE user_id = 'user-uuid-here' ORDER BY updated_at DESC;

-- Query to view chat messages in a session
-- SELECT * FROM public.chat_messages WHERE session_id = 'session-uuid-here' ORDER BY created_at ASC;

-- Query to view user PDFs
-- SELECT id, file_name, file_size, uploaded_at FROM public.pdfs WHERE user_id = 'user-uuid-here' ORDER BY uploaded_at DESC;

-- Query to view user schedules
-- SELECT id, name, created_at FROM public.schedules WHERE user_id = 'user-uuid-here' ORDER BY created_at DESC;

-- Query to view user quiz results
-- SELECT id, topic, score, total_questions, created_at FROM public.quiz_results WHERE user_id = 'user-uuid-here' ORDER BY created_at DESC;

-- ============================================
-- 8. USER MISTAKES TABLE (Mistake Memory System)
-- ============================================
CREATE TABLE IF NOT EXISTS public.user_mistakes (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    topic text NOT NULL,
    concept text NOT NULL,
    mistake_description text,
    mistake_count integer DEFAULT 1,
    last_attempt timestamptz DEFAULT now(),
    next_review timestamptz DEFAULT now(), -- Spaced repetition logic
    created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_mistakes_user_id ON public.user_mistakes(user_id);
CREATE INDEX IF NOT EXISTS idx_user_mistakes_next_review ON public.user_mistakes(next_review);

ALTER TABLE public.user_mistakes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own mistakes" ON public.user_mistakes FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- 9. STUDY SESSIONS TABLE (Mood & Rhythm Tracking)
-- ============================================
CREATE TABLE IF NOT EXISTS public.study_sessions (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    start_time timestamptz DEFAULT now(),
    end_time timestamptz,
    mood text, -- tired, focused, confused, etc.
    avg_response_time float, -- in seconds
    mistakes_made integer DEFAULT 0,
    brain_load integer DEFAULT 0, -- 0-100 scale
    energy_level integer DEFAULT 100, -- 0-100 scale
    created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_study_sessions_user_id ON public.study_sessions(user_id);

ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own study sessions" ON public.study_sessions FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- 10. USER LEARNING PROFILE (Personality & Styles)
-- ============================================
CREATE TABLE IF NOT EXISTS public.learning_profiles (
    user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    visual_score integer DEFAULT 0,
    auditory_score integer DEFAULT 0,
    reading_score integer DEFAULT 0,
    kinesthetic_score integer DEFAULT 0,
    logical_score integer DEFAULT 0,
    story_score integer DEFAULT 0,
    preferred_style text,
    updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.learning_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own learning profile" ON public.learning_profiles FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- 11. USER ACHIEVEMENTS TABLE (Boss Levels & Badges)
-- ============================================
CREATE TABLE IF NOT EXISTS public.achievements (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    achievement_type text, -- badge, boss_level, streaks
    name text NOT NULL,
    description text,
    xp_reward integer DEFAULT 0,
    metadata jsonb,
    created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_achievements_user_id ON public.achievements(user_id);

ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own achievements" ON public.achievements FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System can award achievements" ON public.achievements FOR INSERT WITH CHECK (true); -- Simplified for tutor logic

-- Triggers for updated_at
CREATE TRIGGER update_learning_profiles_updated_at BEFORE UPDATE ON public.learning_profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- 12. NOTES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.notes (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    title text DEFAULT 'New Note',
    content jsonb DEFAULT '{}'::jsonb,
    metadata jsonb DEFAULT '{ "progress": 0, "source": "manual", "topics": [] }'::jsonb,
    is_favorite boolean DEFAULT false,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Indexes on notes
CREATE INDEX IF NOT EXISTS idx_notes_user_id ON public.notes(user_id);
CREATE INDEX IF NOT EXISTS idx_notes_updated_at ON public.notes(updated_at);
CREATE INDEX IF NOT EXISTS idx_notes_favorite ON public.notes(is_favorite);
CREATE INDEX IF NOT EXISTS idx_notes_metadata ON public.notes USING GIN(metadata);

-- Enable RLS for notes
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;

-- RLS Policies for notes
CREATE POLICY "Users can view own notes" ON public.notes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own notes" ON public.notes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own notes" ON public.notes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own notes" ON public.notes FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_notes_updated_at BEFORE UPDATE ON public.notes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- 13. NOTE VERSIONS TABLE (Versioned Saving)
-- ============================================
CREATE TABLE IF NOT EXISTS public.note_versions (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    note_id uuid REFERENCES public.notes(id) ON DELETE CASCADE,
    content jsonb NOT NULL,
    created_at timestamptz DEFAULT now()
);

-- Indexes on note_versions
CREATE INDEX IF NOT EXISTS idx_note_versions_note_id ON public.note_versions(note_id);
CREATE INDEX IF NOT EXISTS idx_note_versions_created_at ON public.note_versions(created_at);

-- Enable RLS for note_versions
ALTER TABLE public.note_versions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for note_versions
CREATE POLICY "Users can view own note versions" ON public.note_versions FOR SELECT 
USING (EXISTS (SELECT 1 FROM public.notes WHERE id = note_versions.note_id AND user_id = auth.uid()));

CREATE POLICY "Users can insert own note versions" ON public.note_versions FOR INSERT 
WITH CHECK (EXISTS (SELECT 1 FROM public.notes WHERE id = note_versions.note_id AND user_id = auth.uid()));

-- ============================================
-- 14. SEARCH CACHE TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.search_cache (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    topic text NOT NULL,
    notes text,
    website_link text,
    video_link text,
    source_engine text, -- google, youtube, duckduckgo
    created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_search_cache_topic ON public.search_cache(topic);

-- Enable RLS for search_cache
ALTER TABLE public.search_cache ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read search_cache" ON public.search_cache FOR SELECT USING (true);
CREATE POLICY "System insert search_cache" ON public.search_cache FOR INSERT WITH CHECK (true);

-- ============================================
-- 14. API QUOTAS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.api_quotas (
    api_name text PRIMARY KEY, -- google, youtube
    usage_today integer DEFAULT 0,
    max_limit integer NOT NULL,
    last_reset timestamptz DEFAULT now()
);

-- Initialize default quotas
INSERT INTO public.api_quotas (api_name, max_limit) 
VALUES ('google', 100), ('youtube', 10000)
ON CONFLICT (api_name) DO NOTHING;

ALTER TABLE public.api_quotas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "System manage quotas" ON public.api_quotas FOR ALL USING (true);

-- RPC for atomic increment
CREATE OR REPLACE FUNCTION increment_quota(api_name_input text)
RETURNS void AS $$
BEGIN
    UPDATE public.api_quotas
    SET usage_today = usage_today + 1
    WHERE api_name = api_name_input;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 15. PDF CHUNKS TABLE (Persistent Memory RAG)
-- ============================================
CREATE TABLE IF NOT EXISTS public.pdf_chunks (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    pdf_id uuid REFERENCES public.pdfs(id) ON DELETE CASCADE,
    chunk_content text NOT NULL,
    embedding vector(768), -- Matching Gemini text-embedding-004 dimensions
    page_number integer,
    metadata jsonb DEFAULT '{}'::jsonb,
    created_at timestamptz DEFAULT now()
);

-- Index for fast similarity search
CREATE INDEX IF NOT EXISTS idx_pdf_chunks_embedding ON public.pdf_chunks USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Enable RLS for pdf_chunks
ALTER TABLE public.pdf_chunks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view chunks of their own pdfs" ON public.pdf_chunks FOR SELECT 
USING (EXISTS (SELECT 1 FROM public.pdfs WHERE id = pdf_chunks.pdf_id AND user_id = auth.uid()));

-- RPC for Vector Similarity Search
CREATE OR REPLACE FUNCTION match_pdf_chunks (
  query_embedding vector(768),
  match_threshold float,
  match_count int,
  filter_pdf_id uuid
)
RETURNS TABLE (
  id uuid,
  pdf_id uuid,
  chunk_content text,
  page_number integer,
  metadata jsonb,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    pdf_chunks.id,
    pdf_chunks.pdf_id,
    pdf_chunks.chunk_content,
    pdf_chunks.page_number,
    pdf_chunks.metadata,
    1 - (pdf_chunks.embedding <=> query_embedding) AS similarity
  FROM pdf_chunks
  WHERE (1 - (pdf_chunks.embedding <=> query_embedding) > match_threshold)
    AND (pdf_chunks.pdf_id = filter_pdf_id)
  ORDER BY pdf_chunks.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;


