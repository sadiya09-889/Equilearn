import React, { useState, useEffect } from 'react';
import Header from '../../header';
import Icon from '../../appIcon';
import { getSummaries, deleteSummary } from '../../utils/storage';

const TABS = [
  { id: 'summary', label: 'Summary', icon: 'FileText' },
  { id: 'keypoints', label: 'Key Points', icon: 'List' },
  { id: 'actions', label: 'Actions', icon: 'CheckSquare' },
  { id: 'insights', label: 'Insights', icon: 'Lightbulb' },
];

const EmptyState = () => (
  <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
    <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
      <Icon name="Brain" size={28} className="text-muted-foreground/40" />
    </div>
    <div>
      <p className="text-foreground font-semibold">No AI summaries yet</p>
      <p className="text-muted-foreground text-sm mt-1">
        Record audio and generate summaries to see them here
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

const SummaryCard = ({ summary, onDelete }) => {
  const [activeTab, setActiveTab] = useState('summary');
  const date = new Date(summary.createdAt);
  const label = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const time = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

  const renderContent = () => {
    if (activeTab === 'summary') {
      return (
        <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
          {summary.summary || 'No summary available.'}
        </p>
      );
    }
    const list = summary[activeTab];
    if (!list?.length) return <p className="text-sm text-muted-foreground">No {activeTab} found.</p>;
    return (
      <ul className="space-y-2">
        {list.map((item, idx) => (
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

  const copy = async () => {
    let text = '';
    if (activeTab === 'summary') text = summary.summary || '';
    else text = (summary[activeTab] || []).map((item, i) => `${i + 1}. ${item}`).join('\n');
    await navigator.clipboard.writeText(text).catch(() => {});
  };

  return (
    <div className="glass-card rounded-2xl overflow-hidden transcription-flow">
      {/* Card header */}
      <div className="flex items-start justify-between px-5 py-4 border-b border-border gap-3">
        <div className="flex flex-col gap-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-gradient-brand flex items-center justify-center flex-shrink-0">
              <Icon name="Brain" size={12} color="white" />
            </div>
            <span className="text-xs font-medium text-muted-foreground">{label} · {time}</span>
          </div>
          {summary.transcriptSnippet && (
            <p className="text-xs text-muted-foreground/60 line-clamp-1 mt-1 pl-8">
              "{summary.transcriptSnippet}…"
            </p>
          )}
        </div>
        <button
          onClick={() => onDelete(summary.id)}
          className="p-1.5 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition-colors flex-shrink-0"
          title="Delete"
        >
          <Icon name="Trash2" size={14} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border px-5">
        {TABS.map((tab) => (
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

      {/* Content */}
      <div className="p-5">
        {renderContent()}
        <div className="flex justify-end mt-3">
          <button
            onClick={copy}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <Icon name="Copy" size={12} />
            Copy {TABS.find((t) => t.id === activeTab)?.label}
          </button>
        </div>
      </div>
    </div>
  );
};

const SummariesPage = () => {
  const [summaries, setSummaries] = useState([]);

  useEffect(() => {
    setSummaries(getSummaries());
  }, []);

  const handleDelete = (id) => {
    deleteSummary(id);
    setSummaries((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 pt-20 pb-10 px-4 md:px-6 max-w-4xl mx-auto w-full">
        <div className="mb-8 mt-4">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">AI Summaries</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {summaries.length} saved summar{summaries.length !== 1 ? 'ies' : 'y'}
          </p>
        </div>

        {summaries.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="flex flex-col gap-4">
            {summaries.map((s) => (
              <SummaryCard key={s.id} summary={s} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default SummariesPage;
