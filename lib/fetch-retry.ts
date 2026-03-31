/**
 * Layer 4: API Self-Healing
 * Robust fetch wrapper with automatic retries and exponential backoff
 */

interface RetryOptions {
  retries?: number;
  backoff?: number; // Initial backoff in ms
  onRetry?: (attempt: number, error: any) => void;
}

export async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  retryOptions: RetryOptions = {}
): Promise<Response> {
  const { retries = 3, backoff = 1000, onRetry } = retryOptions;
  
  let lastError: any;
  
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, options);
      
      // Retry on 5xx server errors or 429 rate limits
      if (response.status >= 500 || response.status === 429) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }
      
      return response;
    } catch (error: any) {
      lastError = error;
      
      // Do not retry if the request was aborted
      if (error.name === 'AbortError') {
        throw error;
      }
      
      if (attempt < retries) {
        const delay = backoff * Math.pow(2, attempt); // Exponential backoff
        console.warn(`Fetch failed (attempt ${attempt + 1}/${retries + 1}). Retrying in ${delay}ms...`, error.message);
        
        if (onRetry) onRetry(attempt + 1, error);
        
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  throw lastError;
}

/**
 * Convenience method for JSON requests
 */
export async function fetchJsonWithRetry<T>(
  url: string,
  options: RequestInit = {},
  retryOptions: RetryOptions = {}
): Promise<T> {
  const response = await fetchWithRetry(url, options, retryOptions);
  return response.json();
}
