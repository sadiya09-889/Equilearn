import React, { useState, useEffect } from 'react';
import Header from '../../header';
import Icon from '../../appIcon';
import { getTranscripts, deleteTranscript } from '../../utils/storage';

const EmptyState = () => (
  <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
    <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
      <Icon name="FileText" size={28} className="text-muted-foreground/40" />
    </div>
    <div>
      <p className="text-foreground font-semibold">No transcriptions yet</p>
      <p className="text-muted-foreground text-sm mt-1">
        Start a recording session to generate transcripts
      </p>
    </div>
    <a
      href="/live-recording-dashboard"
      className="flex items-center gap-2 px-4 py-2 bg-gradient-brand text-white text-sm font-medium rounded-xl hover:opacity-90 transition-opacity"
    >
      <Icon name="Mic" size={14} />
      Go to Recording
    </a>
  </div>
);

const TranscriptCard = ({ transcript, onDelete }) => {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const date = new Date(transcript.createdAt);
  const label = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const time = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

  const copy = async () => {
    await navigator.clipboard.writeText(transcript.text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const download = () => {
    const blob = new Blob([transcript.text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `equilearn-transcript-${transcript.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="glass-card rounded-2xl p-5 flex flex-col gap-3 transcription-flow">
      {/* Header row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">{label}</span>
            <span className="text-xs text-muted-foreground/50">·</span>
            <span className="text-xs text-muted-foreground">{time}</span>
          </div>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Icon name="AlignLeft" size={11} />
              {transcript.wordCount} words
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Icon name="Type" size={11} />
              {transcript.charCount} chars
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={copy}
            className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            title="Copy"
          >
            <Icon name={copied ? 'Check' : 'Copy'} size={14} />
          </button>
          <button
            onClick={download}
            className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            title="Download"
          >
            <Icon name="Download" size={14} />
          </button>
          <button
            onClick={() => onDelete(transcript.id)}
            className="p-1.5 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition-colors"
            title="Delete"
          >
            <Icon name="Trash2" size={14} />
          </button>
        </div>
      </div>

      {/* Text preview */}
      <p
        className={`text-sm text-muted-foreground leading-relaxed font-mono whitespace-pre-wrap ${
          !expanded ? 'line-clamp-3' : ''
        }`}
      >
        {transcript.text}
      </p>

      {transcript.text.length > 200 && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-xs text-primary hover:text-primary/80 transition-colors self-start flex items-center gap-1"
        >
          <Icon name={expanded ? 'ChevronUp' : 'ChevronDown'} size={12} />
          {expanded ? 'Show less' : 'Show full transcript'}
        </button>
      )}
    </div>
  );
};

const TranscriptionsPage = () => {
  const [transcripts, setTranscripts] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setTranscripts(getTranscripts());
  }, []);

  const handleDelete = (id) => {
    deleteTranscript(id);
    setTranscripts((prev) => prev.filter((t) => t.id !== id));
  };

  const filtered = search.trim()
    ? transcripts.filter((t) =>
        t.text.toLowerCase().includes(search.toLowerCase())
      )
    : transcripts;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 pt-20 pb-10 px-4 md:px-6 max-w-4xl mx-auto w-full">
        <div className="mb-8 mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">Transcriptions</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              {transcripts.length} saved transcript{transcripts.length !== 1 ? 's' : ''}
            </p>
          </div>
          {transcripts.length > 0 && (
            <div className="relative">
              <Icon
                name="Search"
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search transcripts…"
                className="pl-9 pr-4 py-2 text-sm bg-muted border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary w-64"
              />
            </div>
          )}
        </div>

        {transcripts.length === 0 ? (
          <EmptyState />
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-2 text-center">
            <Icon name="SearchX" size={28} className="text-muted-foreground/40" />
            <p className="text-muted-foreground text-sm">No transcripts match your search</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {filtered.map((t) => (
              <TranscriptCard key={t.id} transcript={t} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default TranscriptionsPage;
