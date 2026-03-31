import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface SearchResult {
  title: string;
  link: string;
  content: string;
  type: 'web' | 'video';
  engine: string;
}

export async function checkQuota(apiName: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('api_quotas')
    .select('*')
    .eq('api_name', apiName)
    .single();

  if (error || !data) return false;

  // Reset logic (simple: if date changed, reset usage)
  const lastReset = new Date(data.last_reset);
  const now = new Date();
  if (lastReset.toDateString() !== now.toDateString()) {
    await supabase
      .from('api_quotas')
      .update({ usage_today: 0, last_reset: now.toISOString() })
      .eq('api_name', apiName);
    return true;
  }

  return data.usage_today < data.max_limit;
}

export async function incrementQuota(apiName: string) {
  const { data, error } = await supabase.rpc('increment_quota', { api_name_input: apiName });
  if (error) {
    // Fallback if RPC doesn't exist yet
    const { data: current } = await supabase.from('api_quotas').select('usage_today').eq('api_name', apiName).single();
    await supabase.from('api_quotas').update({ usage_today: (current?.usage_today || 0) + 1 }).eq('api_name', apiName);
  }
}

export async function googleSearch(query: string): Promise<SearchResult | null> {
  const apiKey = process.env.GOOGLE_SEARCH_API_KEY;
  const cx = process.env.GOOGLE_SEARCH_CX;
  if (!apiKey || !cx) return null;

  try {
    const response = await fetch(
      `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${cx}&q=${encodeURIComponent(query)}&num=1`
    );
    const data = await response.json();
    if (data.items && data.items.length > 0) {
      await incrementQuota('google');
      return {
        title: data.items[0].title,
        link: data.items[0].link,
        content: data.items[0].snippet,
        type: 'web',
        engine: 'google'
      };
    }
  } catch (error) {
    console.error('Google Search Error:', error);
  }
  return null;
}

export async function youtubeSearch(query: string): Promise<SearchResult | null> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) return null;

  try {
    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&maxResults=1&type=video&key=${apiKey}`
    );
    const data = await response.json();
    if (data.items && data.items.length > 0) {
      await incrementQuota('youtube');
      return {
        title: data.items[0].snippet.title,
        link: `https://www.youtube.com/watch?v=${data.items[0].id.videoId}`,
        content: data.items[0].snippet.description,
        type: 'video',
        engine: 'youtube'
      };
    }
  } catch (error) {
    console.error('YouTube Search Error:', error);
  }
  return null;
}

export async function duckduckgoSearch(query: string, type: 'web' | 'video' = 'web'): Promise<SearchResult | null> {
  // Using a simplified mock for DuckDuckGo as it doesn't have a free public API for scraping without a library
  // In a real scenario, we'd use a serverless function or a scraping service.
  // For this implementation, we'll provide a formatted link that users can click as a search fallback.
  return {
    title: `${query} - Search Results`,
    link: type === 'web' 
      ? `https://duckduckgo.com/?q=${encodeURIComponent(query)}`
      : `https://duckduckgo.com/?q=${encodeURIComponent(query)}&ia=videos`,
    content: `Click here to see multiple results for ${query} on DuckDuckGo.`,
    type: type,
    engine: 'duckduckgo'
  };
}

export async function getSmartSearch(query: string) {
  let web: SearchResult | null = null;
  let video: SearchResult | null = null;

  // Web Search with Fallback
  const canUseGoogle = await checkQuota('google');
  if (canUseGoogle) {
    web = await googleSearch(query);
  }
  if (!web) {
    web = await duckduckgoSearch(query, 'web');
  }

  // Video Search with Fallback
  const canUseYoutube = await checkQuota('youtube');
  if (canUseYoutube) {
    video = await youtubeSearch(query);
  }
  if (!video) {
    video = await duckduckgoSearch(query, 'video');
  }

  return { web, video };
}
