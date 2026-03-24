/**
 * LocalStorage persistence utility for EquiLearn
 * Keys: eq_transcripts, eq_summaries
 */

const KEYS = {
  transcripts: 'eq_transcripts',
  summaries: 'eq_summaries',
};

const readJSON = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]');
  } catch {
    return [];
  }
};

const writeJSON = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    console.warn('localStorage write failed');
  }
};

// ─── Transcripts ─────────────────────────────────────────────────────────────

export const saveTranscript = (text) => {
  if (!text?.trim()) return null;
  const transcripts = readJSON(KEYS.transcripts);
  const entry = {
    id: `t_${Date.now()}`,
    text: text.trim(),
    wordCount: text.trim().split(/\s+/).filter(Boolean).length,
    charCount: text.trim().length,
    createdAt: new Date().toISOString(),
  };
  transcripts.unshift(entry);
  writeJSON(KEYS.transcripts, transcripts.slice(0, 100)); // keep max 100
  return entry;
};

export const getTranscripts = () => readJSON(KEYS.transcripts);

export const deleteTranscript = (id) => {
  const transcripts = readJSON(KEYS.transcripts).filter((t) => t.id !== id);
  writeJSON(KEYS.transcripts, transcripts);
};

export const clearTranscripts = () => localStorage.removeItem(KEYS.transcripts);

// ─── Summaries ───────────────────────────────────────────────────────────────

export const saveSummary = (summaryData, transcriptText) => {
  if (!summaryData) return null;
  const summaries = readJSON(KEYS.summaries);
  const entry = {
    id: `s_${Date.now()}`,
    summary: summaryData.summary || '',
    keypoints: summaryData.keypoints || [],
    actions: summaryData.actions || [],
    insights: summaryData.insights || [],
    transcriptSnippet: (transcriptText || '').slice(0, 120),
    wordCount: (transcriptText || '').trim().split(/\s+/).filter(Boolean).length,
    createdAt: new Date().toISOString(),
  };
  summaries.unshift(entry);
  writeJSON(KEYS.summaries, summaries.slice(0, 50)); // keep max 50
  return entry;
};

export const getSummaries = () => readJSON(KEYS.summaries);

export const deleteSummary = (id) => {
  const summaries = readJSON(KEYS.summaries).filter((s) => s.id !== id);
  writeJSON(KEYS.summaries, summaries);
};

export const clearSummaries = () => localStorage.removeItem(KEYS.summaries);

// ─── Clear all ───────────────────────────────────────────────────────────────

export const clearAllData = () => {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
};
