import React, { useState, useEffect } from 'react';
import Header from '../../header';
import Icon from '../../appIcon';
import { clearAllData } from '../../utils/storage';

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

const SectionCard = ({ title, icon, children }) => (
  <div className="glass-card rounded-2xl overflow-hidden">
    <div className="flex items-center gap-2 px-5 py-4 border-b border-border">
      <div className="w-7 h-7 rounded-lg bg-gradient-brand flex items-center justify-center">
        <Icon name={icon} size={14} color="white" />
      </div>
      <span className="font-semibold text-sm text-foreground">{title}</span>
    </div>
    <div className="px-5 py-5 flex flex-col gap-4">{children}</div>
  </div>
);

const FieldLabel = ({ label, hint }) => (
  <div className="flex flex-col gap-0.5 mb-1.5">
    <label className="text-sm font-medium text-foreground">{label}</label>
    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
  </div>
);

const Toast = ({ message, type = 'success' }) => (
  <div
    className={`fixed bottom-6 right-6 flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium shadow-xl z-50 transcription-flow ${
      type === 'success' ? 'bg-accent text-white' : 'bg-red-500 text-white'
    }`}
  >
    <Icon name={type === 'success' ? 'Check' : 'AlertCircle'} size={15} />
    {message}
  </div>
);

const SettingsPage = () => {
  const [groqKey, setGroqKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [language, setLanguage] = useState('en');
  const [showGroq, setShowGroq] = useState(false);
  const [showOpenAI, setShowOpenAI] = useState(false);
  const [toast, setToast] = useState(null);
  const [clearConfirm, setClearConfirm] = useState(false);

  useEffect(() => {
    setGroqKey(localStorage.getItem('eq_groq_key') || '');
    setOpenaiKey(localStorage.getItem('eq_openai_key') || '');
    setLanguage(localStorage.getItem('eq_language') || 'en');
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const saveKeys = () => {
    if (groqKey.trim()) localStorage.setItem('eq_groq_key', groqKey.trim());
    else localStorage.removeItem('eq_groq_key');

    if (openaiKey.trim()) localStorage.setItem('eq_openai_key', openaiKey.trim());
    else localStorage.removeItem('eq_openai_key');

    localStorage.setItem('eq_language', language);
    showToast('Settings saved successfully');
  };

  const handleClearAll = () => {
    if (!clearConfirm) {
      setClearConfirm(true);
      setTimeout(() => setClearConfirm(false), 4000);
      return;
    }
    clearAllData();
    setClearConfirm(false);
    showToast('All data cleared', 'success');
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 pt-20 pb-10 px-4 md:px-6 max-w-2xl mx-auto w-full">
        <div className="mb-8 mt-4">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Settings</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Configure your API keys, language, and preferences
          </p>
        </div>

        <div className="flex flex-col gap-4">
          {/* API Keys */}
          <SectionCard title="API Keys" icon="Key">
            <div>
              <FieldLabel
                label="Groq API Key"
                hint="Used for Whisper transcription (whisper-large-v3-turbo). Get yours at console.groq.com"
              />
              <div className="relative">
                <input
                  type={showGroq ? 'text' : 'password'}
                  value={groqKey}
                  onChange={(e) => setGroqKey(e.target.value)}
                  placeholder="gsk_…"
                  className="w-full px-3 py-2.5 pr-10 text-sm bg-muted border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <button
                  onClick={() => setShowGroq(!showGroq)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Icon name={showGroq ? 'EyeOff' : 'Eye'} size={14} />
                </button>
              </div>
            </div>

            <div>
              <FieldLabel
                label="OpenAI API Key"
                hint="Used for AI summaries via GPT-4o-mini. Get yours at platform.openai.com"
              />
              <div className="relative">
                <input
                  type={showOpenAI ? 'text' : 'password'}
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                  placeholder="sk-proj-…"
                  className="w-full px-3 py-2.5 pr-10 text-sm bg-muted border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <button
                  onClick={() => setShowOpenAI(!showOpenAI)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Icon name={showOpenAI ? 'EyeOff' : 'Eye'} size={14} />
                </button>
              </div>
            </div>

            <div className="flex items-start gap-2 p-3 bg-amber-400/10 border border-amber-400/20 rounded-xl">
              <Icon name="AlertTriangle" size={14} className="text-amber-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-amber-400/90">
                Keys set here override your <code>.env</code> file and are stored in your browser only. Never share your API keys.
              </p>
            </div>
          </SectionCard>

          {/* Preferences */}
          <SectionCard title="Preferences" icon="Sliders">
            <div>
              <FieldLabel label="Default Transcription Language" />
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-muted border border-border rounded-xl text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </SectionCard>

          {/* Save button */}
          <button
            onClick={saveKeys}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-brand text-white font-semibold rounded-xl hover:opacity-90 active:scale-95 transition-all duration-150"
          >
            <Icon name="Save" size={15} />
            Save Settings
          </button>

          {/* Danger Zone */}
          <SectionCard title="Danger Zone" icon="AlertTriangle">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-foreground">Clear all saved data</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Permanently deletes all saved transcripts and summaries
                </p>
              </div>
              <button
                onClick={handleClearAll}
                className={`flex-shrink-0 px-4 py-2 text-sm font-medium rounded-xl transition-all duration-150 ${
                  clearConfirm
                    ? 'bg-red-500 text-white hover:bg-red-600'
                    : 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
                }`}
              >
                {clearConfirm ? 'Click again to confirm' : 'Clear All Data'}
              </button>
            </div>
          </SectionCard>
        </div>
      </main>

      {toast && <Toast message={toast.message} type={toast.type} />}
    </div>
  );
};

export default SettingsPage;
