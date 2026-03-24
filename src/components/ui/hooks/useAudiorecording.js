import { useState, useRef, useCallback } from 'react';
import { transcribeAudio } from '../pages/live-recording-dashboard/services/openai';

/**
 * Custom hook for handling audio recording with real-time transcription and enhanced error handling
 */
export const useAudioRecording = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [transcriptionText, setTranscriptionText] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [error, setError] = useState(null);
  const [apiQuotaExceeded, setApiQuotaExceeded] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('connected');

  const mediaRecorderRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const animationFrameRef = useRef(null);

  // Reset error state
  const clearError = useCallback(() => {
    setError(null);
    setApiQuotaExceeded(false);
    setConnectionStatus('connected');
  }, []);

  // Audio level monitoring
  const monitorAudioLevel = useCallback(() => {
    if (analyserRef?.current && isRecording && !isPaused) {
      const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
      analyserRef?.current?.getByteFrequencyData(dataArray);
      
      const average = dataArray?.reduce((a, b) => a + b) / dataArray?.length;
      setAudioLevel(average / 255);
      
      animationFrameRef.current = requestAnimationFrame(monitorAudioLevel);
    } else {
      setAudioLevel(0);
    }
  }, [isRecording, isPaused]);

  // Start recording
  const startRecording = useCallback(async () => {
    try {
      clearError();
      setConnectionStatus('connecting');

      const stream = await navigator.mediaDevices?.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;
      setConnectionStatus('connected');

      // Set up audio context for level monitoring
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      analyserRef.current = audioContextRef?.current?.createAnalyser();
      const source = audioContextRef?.current?.createMediaStreamSource(stream);
      source?.connect(analyserRef?.current);
      analyserRef.current.fftSize = 256;

      // Set up media recorder
      mediaRecorderRef.current = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus',
      });

      chunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event?.data?.size > 0) {
          chunksRef?.current?.push(event?.data);
        }
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        await handleTranscription(audioBlob);
      };

      mediaRecorderRef?.current?.start(1000); // Record in 1-second chunks
      setIsRecording(true);
      setIsPaused(false);
      setTranscriptionText('');
      monitorAudioLevel();
    } catch (err) {
      console.error('Error starting recording:', err);
      setConnectionStatus('error');
      
      if (err?.name === 'NotAllowedError') {
        setError({
          type: 'permission_denied',
          message: 'Microphone access denied. Please allow microphone permissions and try again.',
          suggestedAction: 'Check your browser settings and allow microphone access',
          isRetryable: true
        });
      } else if (err?.name === 'NotFoundError') {
        setError({
          type: 'device_not_found',
          message: 'No microphone found. Please connect a microphone and try again.',
          suggestedAction: 'Connect a microphone device',
          isRetryable: true
        });
      } else {
        setError({
          type: 'recording_error',
          message: 'Failed to start recording. Please check your microphone and try again.',
          suggestedAction: 'Check microphone permissions and device connections',
          isRetryable: true
        });
      }
    }
  }, [monitorAudioLevel, clearError]);

  // Stop recording
  const stopRecording = useCallback(() => {
    if (mediaRecorderRef?.current && isRecording) {
      mediaRecorderRef?.current?.stop();
      streamRef?.current?.getTracks()?.forEach(track => track?.stop());
      
      if (audioContextRef?.current) {
        audioContextRef?.current?.close();
      }
      
      if (animationFrameRef?.current) {
        cancelAnimationFrame(animationFrameRef?.current);
      }

      setIsRecording(false);
      setIsPaused(false);
      setAudioLevel(0);
    }
  }, [isRecording]);

  // Pause recording
  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef?.current && isRecording && !isPaused) {
      mediaRecorderRef?.current?.pause();
      setIsPaused(true);
    }
  }, [isRecording, isPaused]);

  // Resume recording
  const resumeRecording = useCallback(() => {
    if (mediaRecorderRef?.current && isRecording && isPaused) {
      mediaRecorderRef?.current?.resume();
      setIsPaused(false);
      monitorAudioLevel();
    }
  }, [isRecording, isPaused, monitorAudioLevel]);

  // Handle transcription with enhanced error handling
  const handleTranscription = useCallback(async (audioBlob) => {
    if (audioBlob?.size === 0) return;

    setIsTranscribing(true);
    setConnectionStatus('processing');

    try {
      const transcribedText = await transcribeAudio(audioBlob);
      if (transcribedText && transcribedText?.trim()) {
        setTranscriptionText(prev => {
          const newText = prev ? `${prev}\n\n${transcribedText}` : transcribedText;
          return newText;
        });
      }
      setConnectionStatus('connected');
      clearError();
    } catch (err) {
      console.error('Transcription error:', err);
      setConnectionStatus('error');

      // Handle specific error types from enhanced OpenAI service
      if (err?.type === 'quota_exceeded') {
        setApiQuotaExceeded(true);
        setError({
          type: 'quota_exceeded',
          message: 'OpenAI API quota exceeded. You have reached your usage limit.',
          suggestedAction: 'Please upgrade your OpenAI plan or try again later',
          isRetryable: false,
          helpUrl: 'https://platform.openai.com/account/billing',
          details: 'Your current OpenAI plan has reached its usage limit. You can upgrade to a higher tier or wait for your quota to reset.'
        });
      } else if (err?.type === 'authentication_failed') {
        setError({
          type: 'authentication_failed',
          message: 'OpenAI API authentication failed. Please check your API key.',
          suggestedAction: 'Verify your OpenAI API key configuration',
          isRetryable: false,
          details: 'The API key may be invalid, expired, or not properly configured.'
        });
      } else if (err?.type === 'network_error') {
        setError({
          type: 'network_error',
          message: 'Network connection failed. Please check your internet connection.',
          suggestedAction: 'Check your internet connection and try again',
          isRetryable: true,
          details: 'Unable to connect to OpenAI services. This may be a temporary network issue.'
        });
      } else if (err?.type === 'server_error') {
        setError({
          type: 'server_error',
          message: 'OpenAI services are temporarily unavailable.',
          suggestedAction: 'Please wait a moment and try again',
          isRetryable: true,
          details: 'OpenAI servers are experiencing issues. This is usually temporary.'
        });
      } else {
        // Fallback for unknown errors
        setError({
          type: 'transcription_error',
          message: err?.message || 'Transcription failed. Please try again.',
          suggestedAction: err?.suggestedAction || 'Check your OpenAI API key and internet connection',
          isRetryable: err?.isRetryable ?? true,
          details: 'An unexpected error occurred during transcription.'
        });
      }
    } finally {
      setIsTranscribing(false);
    }
  }, [clearError]);

  // Clear transcription
  const clearTranscription = useCallback(() => {
    setTranscriptionText('');
    clearError();
  }, [clearError]);

  // Retry transcription for the last recorded audio
  const retryTranscription = useCallback(async () => {
    if (chunksRef?.current && chunksRef?.current?.length > 0) {
      const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
      await handleTranscription(audioBlob);
    }
  }, [handleTranscription]);

  return {
    isRecording,
    isPaused,
    transcriptionText,
    audioLevel,
    isTranscribing,
    error,
    apiQuotaExceeded,
    connectionStatus,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    clearTranscription,
    clearError,
    retryTranscription,
  };
};