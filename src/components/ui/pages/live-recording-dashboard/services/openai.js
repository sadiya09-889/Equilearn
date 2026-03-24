import Groq from 'groq-sdk';
import OpenAI from 'openai';

/**
 * Groq client for Whisper transcription (fast + free-tier friendly)
 */
const groq = new Groq({
  apiKey: import.meta.env.VITE_GROQ_API_KEY,
  dangerouslyAllowBrowser: true,
});

/**
 * OpenAI client for GPT-4o-mini summaries
 */
const openai = new OpenAI({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true,
});

const handleAPIError = (error) => {
  const info = {
    originalError: error,
    type: 'unknown',
    message: error?.message || 'An unknown error occurred',
    isRetryable: false,
    suggestedAction: 'Please try again later',
    code: null,
  };

  if (error?.status) {
    info.code = error.status;
    switch (error.status) {
      case 429:
        info.type = 'quota_exceeded';
        info.message = 'API rate limit reached. Please wait a moment.';
        info.suggestedAction = 'Wait a moment and try again';
        info.isRetryable = true;
        break;
      case 401:
        info.type = 'authentication_failed';
        info.message = 'Invalid API key or authentication failed';
        info.suggestedAction = 'Check your API key in Settings';
        info.isRetryable = false;
        break;
      case 403:
        info.type = 'permission_denied';
        info.message = 'Access denied. API key may lack permissions';
        info.suggestedAction = 'Verify your API key permissions';
        info.isRetryable = false;
        break;
      case 400:
        info.type = 'invalid_request';
        info.message = 'Invalid request — check audio file format';
        info.suggestedAction = 'Try again with a shorter recording';
        info.isRetryable = true;
        break;
      case 500: case 502: case 503: case 504:
        info.type = 'server_error';
        info.message = 'Server error. Service temporarily unavailable';
        info.suggestedAction = 'Wait a moment and retry';
        info.isRetryable = true;
        break;
      default:
        info.type = 'api_error';
        info.message = `API error (${error.status}): ${error.message}`;
        info.isRetryable = true;
    }
  }

  if (error?.name === 'TypeError' && error?.message?.includes('fetch')) {
    info.type = 'network_error';
    info.message = 'Network connection failed';
    info.suggestedAction = 'Check your internet connection';
    info.isRetryable = true;
  }

  return info;
};

const retryWithBackoff = async (fn, maxRetries = 2, baseDelay = 1000) => {
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const errInfo = handleAPIError(error);
      if (!errInfo.isRetryable || attempt === maxRetries) throw errInfo;
      const delay = baseDelay * Math.pow(2, attempt);
      await new Promise((res) => setTimeout(res, delay));
    }
  }
  throw handleAPIError(lastError);
};

/**
 * Transcribes audio using Groq Whisper (whisper-large-v3-turbo)
 * @param {Blob} audioBlob
 * @param {Object} options - { language: 'en' }
 */
export async function transcribeAudio(audioBlob, options = {}) {
  try {
    if (!audioBlob || audioBlob.size === 0) throw new Error('No audio data provided');

    const apiKey = localStorage.getItem('eq_groq_key') || import.meta.env.VITE_GROQ_API_KEY;
    if (!apiKey) throw new Error('Groq API key is not configured. Add it in Settings.');

    const maxSize = 25 * 1024 * 1024; // 25MB
    if (audioBlob.size > maxSize) throw new Error('Audio file too large. Max 25MB.');

    // Use the correct client with potentially overridden key
    const client = new Groq({ apiKey, dangerouslyAllowBrowser: true });
    const audioFile = new File([audioBlob], 'recording.webm', { type: audioBlob.type });

    const fn = async () => {
      const response = await client.audio.transcriptions.create({
        model: 'whisper-large-v3-turbo',
        file: audioFile,
        language: options.language || 'en',
        response_format: 'json',
        temperature: 0.0,
      });
      return response.text;
    };

    return await retryWithBackoff(fn, 2, 1000);
  } catch (error) {
    console.error('Groq transcription error:', error);
    if (error?.type) throw error;
    throw handleAPIError(error);
  }
}

// ─── AI Summary via GPT-4o-mini ──────────────────────────────────────────────

const SYSTEM_PROMPTS = {
  summary: 'You are an expert summarizer. Create a detailed summary covering main topics, key discussions, and conclusions.',
  keypoints: 'Extract the most important key points as a JSON array of strings.',
  actions: 'Extract specific action items and next steps as a JSON array of strings.',
  insights: 'Provide valuable insights and strategic observations as a JSON array of strings.',
};

const RESPONSE_FORMATS = {
  summary: {
    type: 'json_schema',
    json_schema: { name: 'summary_response', schema: { type: 'object', properties: { summary: { type: 'string' } }, required: ['summary'], additionalProperties: false } },
  },
  keypoints: {
    type: 'json_schema',
    json_schema: { name: 'keypoints_response', schema: { type: 'object', properties: { keypoints: { type: 'array', items: { type: 'string' } } }, required: ['keypoints'], additionalProperties: false } },
  },
  actions: {
    type: 'json_schema',
    json_schema: { name: 'actions_response', schema: { type: 'object', properties: { actions: { type: 'array', items: { type: 'string' } } }, required: ['actions'], additionalProperties: false } },
  },
  insights: {
    type: 'json_schema',
    json_schema: { name: 'insights_response', schema: { type: 'object', properties: { insights: { type: 'array', items: { type: 'string' } } }, required: ['insights'], additionalProperties: false } },
  },
};

export async function generateAISummary(transcriptionText, summaryType = 'summary') {
  try {
    if (!transcriptionText?.trim()) throw new Error('No transcription text provided');

    const openaiKey = localStorage.getItem('eq_openai_key') || import.meta.env.VITE_OPENAI_API_KEY;
    if (!openaiKey) throw new Error('OpenAI API key is not configured. Add it in Settings.');

    const client = new OpenAI({ apiKey: openaiKey, dangerouslyAllowBrowser: true });

    const fn = async () => {
      const response = await client.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: SYSTEM_PROMPTS[summaryType] || SYSTEM_PROMPTS.summary },
          { role: 'user', content: `Analyze this transcription:\n\n${transcriptionText}` },
        ],
        response_format: RESPONSE_FORMATS[summaryType] || RESPONSE_FORMATS.summary,
        max_tokens: 1000,
        temperature: 0.3,
      });
      return JSON.parse(response.choices[0].message.content);
    };

    return await retryWithBackoff(fn, 2, 1000);
  } catch (error) {
    console.error('AI summary error:', error);
    if (error?.type) throw error;
    throw handleAPIError(error);
  }
}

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

    if (summaryResult.status === 'fulfilled') result.summary = summaryResult.value?.summary;
    else errors.push({ type: 'summary', error: summaryResult.reason });

    if (keypointsResult.status === 'fulfilled') result.keypoints = keypointsResult.value?.keypoints;
    else errors.push({ type: 'keypoints', error: keypointsResult.reason });

    if (actionsResult.status === 'fulfilled') result.actions = actionsResult.value?.actions;
    else errors.push({ type: 'actions', error: actionsResult.reason });

    if (insightsResult.status === 'fulfilled') result.insights = insightsResult.value?.insights;
    else errors.push({ type: 'insights', error: insightsResult.reason });

    if (Object.keys(result).length > 0) {
      if (errors.length > 0) { result._partialResults = true; result._errors = errors; }
      return result;
    }
    if (errors.length > 0) throw errors[0].error;
    return result;
  } catch (error) {
    console.error('Complete summary error:', error);
    throw error;
  }
}

export default openai;
