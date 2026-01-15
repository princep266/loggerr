import { API_ENDPOINTS } from '../config/api';

const REQUEST_TIMEOUT = 60000; // 60 seconds (Render.com free tier can take 30-60s to wake up)
const MAX_RETRIES = 2;
const RETRY_DELAY = 2000; // 2 seconds between retries

/**
 * Fetch with timeout support for React Native
 */
export const fetchWithTimeout = async (
  url: string,
  options: RequestInit = {},
  timeout: number = REQUEST_TIMEOUT
): Promise<Response> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    console.log('Fetching URL:', url);
    console.log('Fetch options:', { method: options.method, hasBody: !!options.body });
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    console.log('Fetch response status:', response.status, response.ok);
    return response;
  } catch (error: any) {
    clearTimeout(timeoutId);
    console.error('Fetch error details:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
    });
    if (error.name === 'AbortError') {
      throw new Error('Request timeout: The server is taking too long to respond. This may happen on the first request if the server is sleeping. Please try again.');
    }
    if (error.message === 'Network request failed' || error.message?.includes('Network request failed')) {
      throw new Error('Network error: Unable to connect to the server. The server may be waking up (this can take 30-60 seconds). Please check your internet connection and try again.');
    }
    throw error;
  }
};

/**
 * Sleep utility for retry delays
 */
const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(() => resolve(), ms));

/**
 * Make API request with retry logic and better error handling
 */
export const apiRequest = async (
  endpoint: string,
  options: RequestInit = {},
  retries: number = MAX_RETRIES
): Promise<Response> => {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      if (attempt > 0) {
        console.log(`API Request retry ${attempt}/${retries} for:`, endpoint);
        await sleep(RETRY_DELAY * attempt); // Exponential backoff
      } else {
        console.log('API Request:', endpoint, options.method || 'GET');
      }

      const response = await fetchWithTimeout(endpoint, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          ...options.headers,
        },
      });

      // Log response status for debugging
      console.log('API Response:', {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
        url: endpoint,
      });

      return response;
    } catch (error: any) {
      lastError = error;
      console.error(`API Request Error (attempt ${attempt + 1}/${retries + 1}):`, error.message);
      
      // Don't retry on the last attempt
      if (attempt === retries) {
        break;
      }
    }
  }

  // If we get here, all retries failed
  throw lastError || new Error('API request failed after all retries');
};


