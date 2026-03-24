import OpenAI from 'openai';

/**
 * OpenAI client configured for browser usage
 */
const openai = new OpenAI({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true,
});

/**
 * Enhanced error handling for OpenAI API errors
 * @param {Error} error - The error object from OpenAI
 * @returns {Object} Enhanced error information
 */
const handleOpenAIError = (error) => {
  const errorInfo = {
    originalError: error,
    type: 'unknown',
    message: error?.message || 'An unknown error occurred',
    isRetryable: false,
    suggestedAction: 'Please try again later',
    code: null
  };

  // Handle specific OpenAI error types
  if (error?.status) {
    errorInfo.code = error?.status;

    switch (error?.status) {
      case 429:
        errorInfo.type = 'quota_exceeded';
        errorInfo.message = 'API quota exceeded. You have reached your current usage limit.';
        errorInfo.suggestedAction = 'Please check your OpenAI billing and upgrade your plan if needed';
        errorInfo.isRetryable = false;
        errorInfo.helpUrl = 'https://platform.openai.com/docs/guides/error-codes/api-errors';
        break;

      case 401:
        errorInfo.type = 'authentication_failed';
        errorInfo.message = 'Invalid API key or authentication failed';
        errorInfo.suggestedAction = 'Please check your OpenAI API key configuration';
        errorInfo.isRetryable = false;
        break;

      case 403:
        errorInfo.type = 'permission_denied';
        errorInfo.message = 'Access denied. Your API key may not have sufficient permissions';
        errorInfo.suggestedAction = 'Please verify your API key permissions and billing status';
        errorInfo.isRetryable = false;
        break;

      case 400:
        errorInfo.type = 'invalid_request';
        errorInfo.message = 'Invalid request format or parameters';
        errorInfo.suggestedAction = 'Please check the audio file format and try again';
        errorInfo.isRetryable = true;
        break;

      case 500:
      case 502:
      case 503:
      case 504:
        errorInfo.type = 'server_error';
        errorInfo.message = 'OpenAI server error. The service is temporarily unavailable';
        errorInfo.suggestedAction = 'Please wait a moment and try again';
        errorInfo.isRetryable = true;
        break;

      case 408:
        errorInfo.type = 'timeout';
        errorInfo.message = 'Request timed out';
        errorInfo.suggestedAction = 'The request took too long. Please try with a shorter audio file';
        errorInfo.isRetryable = true;
        break;

      default:
        errorInfo.type = 'api_error';
        errorInfo.message = `OpenAI API error (${error?.status}): ${error?.message}`;
        errorInfo.suggestedAction = 'Please try again or contact support if the issue persists';
        errorInfo.isRetryable = true;
    }
  }

  // Handle network errors
  if (error?.name === 'TypeError' && error?.message?.includes('fetch')) {
    errorInfo.type = 'network_error';
    errorInfo.message = 'Network connection failed';
    errorInfo.suggestedAction = 'Please check your internet connection and try again';
    errorInfo.isRetryable = true;
  }

  return errorInfo;
};

/**
 * Retry mechanism with exponential backoff
 * @param {Function} fn - Function to retry
 * @param {number} maxRetries - Maximum number of retries
 * @param {number} baseDelay - Base delay in milliseconds
 * @returns {Promise} Result of the function
 */
const retryWithBackoff = async (fn, maxRetries = 3, baseDelay = 1000) => {
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const errorInfo = handleOpenAIError(error);

      // Don't retry if it's not a retryable error
      if (!errorInfo?.isRetryable || attempt === maxRetries) {
        throw errorInfo;
      }

      // Calculate delay with exponential backoff
      const delay = baseDelay * Math.pow(2, attempt);
      console.warn(`API call failed (attempt ${attempt + 1}/${maxRetries + 1}). Retrying in ${delay}ms...`);
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw handleOpenAIError(lastError);
};

/**
 * Transcribes audio blob using OpenAI Whisper API with enhanced error handling
 * @param {Blob} audioBlob - Audio blob from recording
 * @param {Object} options - Transcription options
 * @returns {Promise<string>} Transcribed text
 */
export async function transcribeAudio(audioBlob, options = {}) {
  try {
    // Validate inputs
    if (!audioBlob || audioBlob?.size === 0) {
      throw new Error('No audio data provided for transcription');
    }

    if (!import.meta.env?.VITE_OPENAI_API_KEY) {
      throw new Error('OpenAI API key is not configured');
    }

    // Check file size (OpenAI limit is 25MB)
    const maxSize = 25 * 1024 * 1024; // 25MB
    if (audioBlob?.size > maxSize) {
      throw new Error(`Audio file too large (${(audioBlob.size / 1024 / 1024).toFixed(1)}MB). Maximum size is 25MB`);
    }

    const audioFile = new File([audioBlob], 'recording.webm', {
      type: audioBlob.type,
    });

    const transcriptionFn = async () => {
      const response = await openai?.audio?.transcriptions?.create({
        model: 'whisper-1',
        file: audioFile,
        language: options?.language || 'en',
        response_format: 'json',
        temperature: 0.0,
      });

      return response?.text;
    };

    return await retryWithBackoff(transcriptionFn, 2, 1000);

  } catch (error) {
    console.error('Error transcribing audio:', error);
    
    // If it's already an enhanced error, throw it
    if (error?.type) {
      throw error;
    }

    // Otherwise, enhance the error
    throw handleOpenAIError(error);
  }
}

/**
 * Generates AI summary using GPT-4o-mini with enhanced error handling
 * @param {string} transcriptionText - Text to summarize
 * @param {string} summaryType - Type of summary (summary, keypoints, actions, insights)
 * @returns {Promise<Object>} Generated summary data
 */
export async function generateAISummary(transcriptionText, summaryType = 'summary') {
  try {
    if (!transcriptionText || transcriptionText?.trim()?.length === 0) {
      throw new Error('No transcription text provided');
    }

    if (!import.meta.env?.VITE_OPENAI_API_KEY) {
      throw new Error('OpenAI API key is not configured');
    }

    const systemPrompts = {
      summary: 'You are an expert at creating comprehensive summaries. Analyze the transcription and create a detailed summary that captures the main topics, key discussions, and important conclusions.',
      keypoints: 'You are an expert at extracting key points. Analyze the transcription and extract the most important points, insights, and takeaways as a JSON array of strings.',
      actions: 'You are an expert at identifying action items. Analyze the transcription and extract specific action items, tasks, and next steps as a JSON array of strings.',
      insights: 'You are an expert at generating insights. Analyze the transcription and provide valuable insights, observations, and strategic thoughts as a JSON array of strings.'
    };

    const responseFormats = {
      summary: {
        type: 'json_schema',
        json_schema: {
          name: 'summary_response',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string', description: 'Comprehensive summary of the transcription' }
            },
            required: ['summary'],
            additionalProperties: false,
          },
        },
      },
      keypoints: {
        type: 'json_schema',
        json_schema: {
          name: 'keypoints_response',
          schema: {
            type: 'object',
            properties: {
              keypoints: { 
                type: 'array', 
                items: { type: 'string' },
                description: 'Array of key points from the transcription'
              }
            },
            required: ['keypoints'],
            additionalProperties: false,
          },
        },
      },
      actions: {
        type: 'json_schema',
        json_schema: {
          name: 'actions_response',
          schema: {
            type: 'object',
            properties: {
              actions: { 
                type: 'array', 
                items: { type: 'string' },
                description: 'Array of action items from the transcription'
              }
            },
            required: ['actions'],
            additionalProperties: false,
          },
        },
      },
      insights: {
        type: 'json_schema',
        json_schema: {
          name: 'insights_response',
          schema: {
            type: 'object',
            properties: {
              insights: { 
                type: 'array', 
                items: { type: 'string' },
                description: 'Array of insights from the transcription'
              }
            },
            required: ['insights'],
            additionalProperties: false,
          },
        },
      }
    };

    const summaryFn = async () => {
      const response = await openai?.chat?.completions?.create({
        model: 'gpt-4o-mini',
        messages: [
          { 
            role: 'system', 
            content: systemPrompts?.[summaryType] || systemPrompts?.summary
          },
          { 
            role: 'user', 
            content: `Please analyze the following transcription:\n\n${transcriptionText}` 
          },
        ],
        response_format: responseFormats?.[summaryType] || responseFormats?.summary,
        max_tokens: 1000,
        temperature: 0.3,
      });

      const result = JSON.parse(response?.choices?.[0]?.message?.content);
      return result;
    };

    return await retryWithBackoff(summaryFn, 2, 1000);

  } catch (error) {
    console.error('Error generating AI summary:', error);
    
    // If it's already an enhanced error, throw it
    if (error?.type) {
      throw error;
    }

    // Otherwise, enhance the error
    throw handleOpenAIError(error);
  }
}

/**
 * Generates comprehensive AI analysis of transcription with enhanced error handling
 * @param {string} transcriptionText - Text to analyze
 * @returns {Promise<Object>} Complete analysis with all summary types
 */
export async function generateCompleteSummary(transcriptionText) {
  try {
    const [summaryResult, keypointsResult, actionsResult, insightsResult] = await Promise.allSettled([
      generateAISummary(transcriptionText, 'summary'),
      generateAISummary(transcriptionText, 'keypoints'),
      generateAISummary(transcriptionText, 'actions'),
      generateAISummary(transcriptionText, 'insights'),
    ]);

    const result = {};
    const errors = [];

    // Process summary
    if (summaryResult?.status === 'fulfilled') {
      result.summary = summaryResult?.value?.summary;
    } else {
      errors?.push({ type: 'summary', error: summaryResult?.reason });
    }

    // Process keypoints
    if (keypointsResult?.status === 'fulfilled') {
      result.keypoints = keypointsResult?.value?.keypoints;
    } else {
      errors?.push({ type: 'keypoints', error: keypointsResult?.reason });
    }

    // Process actions
    if (actionsResult?.status === 'fulfilled') {
      result.actions = actionsResult?.value?.actions;
    } else {
      errors?.push({ type: 'actions', error: actionsResult?.reason });
    }

    // Process insights
    if (insightsResult?.status === 'fulfilled') {
      result.insights = insightsResult?.value?.insights;
    } else {
      errors?.push({ type: 'insights', error: insightsResult?.reason });
    }

    // If we have partial results, return them with error info
    if (Object.keys(result)?.length > 0) {
      if (errors?.length > 0) {
        result._partialResults = true;
        result._errors = errors;
      }
      return result;
    }

    // If all failed, throw the first error
    if (errors?.length > 0) {
      throw errors?.[0]?.error;
    }

    return result;
  } catch (error) {
    console.error('Error generating complete summary:', error);
    throw error;
  }
}

export default openai;