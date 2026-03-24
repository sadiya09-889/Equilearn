import React, { useState, useEffect, useRef } from 'react';
import { useAudioRecording } from '../../hooks/useAudiorecording';
import { generateCompleteSummary } from './services/openai';
import { saveTranscript, saveSummary } from '../../utils/storage';
import Header from '../../header';
import Icon from '../../appIcon';

// ─── Waveform Visualizer ───────────────────────────────────────────────────
const WaveformVisualizer = ({ audioLevel, isRecording, isPaused }) => {
  const BAR_COUNT = 32;
  const bars = Array.from({ length: BAR_COUNT }, (_, i) => i);

  return (
    <div className="flex items-center justify-center gap-[3px] h-20 w-full">
      {bars.map((i) => {
        const seed = Math.sin(i * 0.6) * 0.5 + 0.5;
        const active = isRecording && !isPaused;
        const height = active
          ? Math.max(4, seed * audioLevel * 70 + Math.random() * audioLevel * 20 + 4)
          : 4;
        return (
          <div
            key={i}
            className="rounded-full transition-all duration-75"
            style={{
              width: '4px',
              height: `${height}px`,
              background: active
                ? `linear-gradient(to top, #6366F1, #8B5CF6)`
                : 'rgba(99,102,241,0.25)',
              minHeight: '4px',
              maxHeight: '72px',
            }}
          />
        );
      })}
    </div>
  );
};

// ─── Timer ─────────────────────────────────────────────────────────────────
const useTimer = (isRecording, isPaused) => {
  const [seconds, setSeconds] = useState(0);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (isRecording && !isPaused) {
      intervalRef.current = setInterval(() => setSeconds(s => s + 1), 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [isRecording, isPaused]);

  useEffect(() => {
    if (!isRecording) setSeconds(0);
  }, [isRecording]);

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
};

// ─── Connection Status Badge ────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const config = {
    connected: { label: 'Connected', color: 'text-emerald-400', dot: 'bg-emerald-400' },
    connecting: { label: 'Connecting…', color: 'text-amber-400', dot: 'bg-amber-400 animate-pulse' },
    processing: { label: 'Processing…', color: 'text-indigo-400', dot: 'bg-indigo-400 animate-pulse' },
    error: { label: 'Error', color: 'text-red-400', dot: 'bg-red-400' },
  };
  const c = config[status] || config.connected;
  return (
    <div className={`flex items-center gap-1.5 text-xs font-medium ${c.color}`}>
      <span className={`w-2 h-2 rounded-full ${c.dot}`} />
      {c.label}
    </div>
  );
};

// ─── Error Banner ──────────────────────────────────────────────────────────
const ErrorBanner = ({ error, onRetry, onDismiss }) => {
  if (!error) return null;
  return (
    <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-sm">
      <Icon name="AlertCircle" size={18} className="text-red-400 mt-0.5 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="font-medium text-red-300">{error.message}</p>
        {error.suggestedAction && (
          <p className="text-red-400/80 mt-0.5">{error.suggestedAction}</p>
        )}
        {error.helpUrl && (
          <a href={error.helpUrl} target="_blank" rel="noopener noreferrer"
            className="text-indigo-400 hover:text-indigo-300 underline mt-1 inline-block">
            Learn more ↗
          </a>
        )}
      </div>
      <div className="flex flex-col gap-1 flex-shrink-0">
        {error.isRetryable && onRetry && (
          <button onClick={onRetry}
            className="text-xs px-2 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-lg transition-colors">
            Retry
          </button>
        )}
        <button onClick={onDismiss}
          className="text-xs px-2 py-1 bg-white/5 hover:bg-white/10 text-gray-400 rounded-lg transition-colors">
          Dismiss
        </button>
      </div>
    </div>
  );
};

// ─── AI Summary Panel ──────────────────────────────────────────────────────
const TABS = [
  { id: 'summary', label: 'Summary', icon: 'FileText' },
  { id: 'keypoints', label: 'Key Points', icon: 'List' },
  { id: 'actions', label: 'Actions', icon: 'CheckSquare' },
  { id: 'insights', label: 'Insights', icon: 'Lightbulb' },
];

const AISummaryPanel = ({ transcriptionText }) => {
  const [activeTab, setActiveTab] = useState('summary');
  const [isGenerating, setIsGenerating] = useState(false);
  const [summaryData, setSummaryData] = useState(null);
  const [summaryError, setSummaryError] = useState(null);
  const [language, setLanguage] = useState('en');

  const LANGUAGES = [
    { code: 'en', label: 'English' },
    { code: 'hi', label: 'Hindi' },
    { code: 'fr', label: 'French' },
    { code: 'es', label: 'Spanish' },
    { code: 'de', label: 'German' },
    { code: 'ar', label: 'Arabic' },
    { code: 'zh', label: 'Chinese' },
    { code: 'ja', label: 'Japanese' },
  ];

  const handleGenerate = async () => {
    if (!transcriptionText?.trim()) return;
    setIsGenerating(true);
    setSummaryError(null);
    try {
      const result = await generateCompleteSummary(transcriptionText);
      setSummaryData(result);
      // Auto-save summary to localStorage
      saveSummary(result, transcriptionText);
    } catch (err) {
      setSummaryError(err?.message || 'Failed to generate summary. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  }

  const renderTabContent = () => {
    if (!summaryData) return null;
    if (activeTab === 'summary') {
      return (
        <p className="text-muted-foreground leading-relaxed text-sm whitespace-pre-wrap">
          {summaryData.summary || 'No summary available.'}
        </p>
      );
    }
    const listData = summaryData[activeTab];
    if (!listData?.length) return <p className="text-muted-foreground text-sm">No {activeTab} found.</p>;
    return (
      <ul className="space-y-2">
        {listData.map((item, idx) => (
          <li key={idx} className="flex items-start gap-2.5 text-sm text-muted-foreground">
            <span className="w-5 h-5 rounded-full bg-primary/20 text-primary text-xs flex items-center justify-center flex-shrink-0 mt-0.5 font-semibold">
              {idx + 1}
            </span>
            <span className="leading-relaxed">{item}</span>
          </li>
        ))}
      </ul>
    );
  };

  const copyTabContent = () => {
    if (!summaryData) return;
    let text = '';
    if (activeTab === 'summary') text = summaryData.summary || '';
    else text = (summaryData[activeTab] || []).map((item, i) => `${i + 1}. ${item}`).join('\n');
    navigator.clipboard.writeText(text).catch(() => {});
  };

  return (
    <div className="glass-card rounded-2xl overflow-hidden">
      {/* Panel Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-brand flex items-center justify-center">
            <Icon name="Brain" size={14} color="white" />
          </div>
          <span className="font-semibold text-sm text-foreground">AI Analysis</span>
        </div>
        <div className="flex items-center gap-2">
          {/* Language selector */}
          <select
            value={language}
            onChange={e => setLanguage(e.target.value)}
            className="text-xs bg-muted border border-border rounded-lg px-2 py-1 text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            title="Transcription language"
          >
            {LANGUAGES.map(l => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>

          <button
            onClick={handleGenerate}
            disabled={isGenerating || !transcriptionText?.trim()}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-brand text-white text-xs font-medium rounded-lg disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
          >
            {isGenerating
              ? <><Icon name="Loader" size={12} className="ai-processing" /> Generating…</>
              : <><Icon name="Sparkles" size={12} /> Generate</>
            }
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border px-5">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-3 py-3 text-xs font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Icon name={tab.icon} size={12} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Body */}
      <div className="p-5 min-h-[160px]">
        {summaryError && (
          <div className="flex items-center gap-2 text-red-400 text-sm mb-3">
            <Icon name="AlertCircle" size={14} />
            {summaryError}
          </div>
        )}
        {isGenerating ? (
          <div className="flex flex-col items-center justify-center h-32 gap-3">
            <div className="flex gap-1">
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  className="w-2 h-2 rounded-full bg-primary"
                  style={{ animation: `bounce 1s ease-in-out ${i * 0.15}s infinite` }}
                />
              ))}
            </div>
            <p className="text-xs text-muted-foreground">Generating AI analysis…</p>
          </div>
        ) : summaryData ? (
          <div className="transcription-flow">
            {renderTabContent()}
            <div className="flex justify-end mt-4">
              <button
                onClick={copyTabContent}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <Icon name="Copy" size={12} />
                Copy {TABS.find(t => t.id === activeTab)?.label}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-32 gap-2 text-center">
            <Icon name="Sparkles" size={28} className="text-muted-foreground/40" />
            <p className="text-xs text-muted-foreground">
              {transcriptionText?.trim()
                ? 'Click "Generate" to analyze your transcription'
                : 'Record audio first, then generate AI insights'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Main Dashboard ────────────────────────────────────────────────────────
const LiveRecordingDashboard = () => {
  const {
    isRecording, isPaused, transcriptionText, audioLevel,
    isTranscribing, error, connectionStatus,
    startRecording, stopRecording, pauseRecording,
    resumeRecording, clearTranscription, clearError, retryTranscription,
  } = useAudioRecording();

  const timer = useTimer(isRecording, isPaused);
  const transcriptionRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const prevIsTranscribingRef = useRef(false);

  // Auto-save transcript when transcription finishes
  useEffect(() => {
    if (prevIsTranscribingRef.current && !isTranscribing && transcriptionText?.trim()) {
      saveTranscript(transcriptionText);
    }
    prevIsTranscribingRef.current = isTranscribing;
  }, [isTranscribing, transcriptionText]);

  // Auto-scroll transcription
  useEffect(() => {
    if (transcriptionRef.current) {
      transcriptionRef.current.scrollTop = transcriptionRef.current.scrollHeight;
    }
  }, [transcriptionText]);

  const copyTranscription = async () => {
    if (!transcriptionText) return;
    await navigator.clipboard.writeText(transcriptionText).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadTranscription = () => {
    if (!transcriptionText) return;
    const blob = new Blob([transcriptionText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `equilearn-transcript-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const wordCount = transcriptionText
    ? transcriptionText.trim().split(/\s+/).filter(Boolean).length
    : 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 pt-20 pb-10 px-4 md:px-6 max-w-6xl mx-auto w-full">
        {/* Page Title */}
        <div className="mb-8 mt-4">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">
            Live Recording Dashboard
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Record audio, transcribe with Whisper, and generate AI summaries in seconds
          </p>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mb-6">
            <ErrorBanner
              error={error}
              onRetry={error.isRetryable ? retryTranscription : null}
              onDismiss={clearError}
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* LEFT — Recording Panel */}
          <div className="lg:col-span-2 flex flex-col gap-6">

            {/* Recording Card */}
            <div className="glass-card rounded-2xl p-6 flex flex-col gap-5">
              {/* Status Row */}
              <div className="flex items-center justify-between">
                <StatusBadge status={connectionStatus} />
                {isRecording && (
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                    <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
                      {timer}
                    </span>
                  </div>
                )}
              </div>

              {/* Waveform */}
              <div className="bg-muted/40 rounded-xl p-4 flex items-center justify-center min-h-[100px]">
                {isRecording || audioLevel > 0 ? (
                  <WaveformVisualizer
                    audioLevel={audioLevel}
                    isRecording={isRecording}
                    isPaused={isPaused}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-muted-foreground/50">
                    <Icon name="Mic" size={32} />
                    <span className="text-xs">Press Record to start</span>
                  </div>
                )}
              </div>

              {/* Controls */}
              <div className="flex items-center justify-center gap-3 flex-wrap">
                {!isRecording ? (
                  <button
                    onClick={startRecording}
                    className="flex items-center gap-2 px-6 py-3 bg-gradient-brand text-white font-semibold rounded-xl shadow-lg hover:opacity-90 active:scale-95 transition-all duration-150"
                    id="start-recording-btn"
                  >
                    <span className="w-3 h-3 rounded-full bg-white animate-pulse" />
                    Start Recording
                  </button>
                ) : (
                  <>
                    <button
                      onClick={isPaused ? resumeRecording : pauseRecording}
                      className="flex items-center gap-2 px-4 py-2.5 bg-muted hover:bg-muted/80 text-foreground font-medium rounded-xl transition-all duration-150 text-sm"
                    >
                      <Icon name={isPaused ? 'Play' : 'Pause'} size={16} />
                      {isPaused ? 'Resume' : 'Pause'}
                    </button>
                    <button
                      onClick={stopRecording}
                      className="flex items-center gap-2 px-4 py-2.5 bg-red-500/90 hover:bg-red-500 text-white font-medium rounded-xl transition-all duration-150 text-sm"
                    >
                      <Icon name="Square" size={16} />
                      Stop
                    </button>
                  </>
                )}
              </div>

              {/* Transcribing indicator */}
              {isTranscribing && (
                <div className="flex items-center justify-center gap-2 text-xs text-indigo-400">
                  <Icon name="Loader" size={13} className="ai-processing" />
                  Transcribing with Whisper…
                </div>
              )}
            </div>

            {/* Stats Card */}
            <div className="glass-card rounded-2xl p-5 grid grid-cols-2 gap-4">
              {[
                { label: 'Words', value: wordCount, icon: 'AlignLeft' },
                { label: 'Characters', value: transcriptionText?.length || 0, icon: 'Type' },
                { label: 'Status', value: isRecording ? (isPaused ? 'Paused' : 'Recording') : 'Idle', icon: 'Activity' },
                { label: 'AI Model', value: 'Whisper-1', icon: 'Brain' },
              ].map(stat => (
                <div key={stat.label} className="flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Icon name={stat.icon} size={12} />
                    <span className="text-xs">{stat.label}</span>
                  </div>
                  <span className="text-lg font-bold text-foreground tabular-nums">
                    {stat.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT — Transcription + AI Summary */}
          <div className="lg:col-span-3 flex flex-col gap-6">

            {/* Transcription Panel */}
            <div className="glass-card rounded-2xl overflow-hidden flex flex-col">
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <div className="flex items-center gap-2">
                  <Icon name="FileText" size={15} className="text-muted-foreground" />
                  <span className="font-semibold text-sm text-foreground">Live Transcription</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={copyTranscription}
                    disabled={!transcriptionText}
                    className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors px-2 py-1.5 rounded-lg hover:bg-muted"
                    title="Copy transcription"
                  >
                    <Icon name={copied ? 'Check' : 'Copy'} size={13} />
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                  <button
                    onClick={downloadTranscription}
                    disabled={!transcriptionText}
                    className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors px-2 py-1.5 rounded-lg hover:bg-muted"
                    title="Download as .txt"
                  >
                    <Icon name="Download" size={13} />
                    Export
                  </button>
                  <button
                    onClick={clearTranscription}
                    disabled={!transcriptionText}
                    className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-red-400 disabled:opacity-30 transition-colors px-2 py-1.5 rounded-lg hover:bg-red-500/10"
                    title="Clear transcription"
                  >
                    <Icon name="Trash2" size={13} />
                    Clear
                  </button>
                </div>
              </div>

              <div
                ref={transcriptionRef}
                className="p-5 h-64 overflow-y-auto font-mono text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap"
              >
                {transcriptionText ? (
                  <span className="transcription-flow">{transcriptionText}</span>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
                    <Icon name="Mic" size={36} className="text-muted-foreground/25" />
                    <div>
                      <p className="text-muted-foreground/60 text-sm">Transcription will appear here</p>
                      <p className="text-muted-foreground/40 text-xs mt-1">
                        Start recording and speak clearly into your microphone
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* AI Summary */}
            <AISummaryPanel transcriptionText={transcriptionText} />
          </div>
        </div>
      </main>
    </div>
  );
};

export default LiveRecordingDashboard;
