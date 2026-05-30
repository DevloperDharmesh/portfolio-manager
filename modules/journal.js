const JOURNAL_KEY = 'tradingFinanceManager.journal';

export function loadJournal() {
  try {
    const raw = localStorage.getItem(JOURNAL_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) { return []; }
}

export function saveJournal(list) {
  try { localStorage.setItem(JOURNAL_KEY, JSON.stringify(list)); } catch (e) {}
}

export function addJournalEntry(text) {
  const list = loadJournal();
  const entry = { id: `J-${Date.now()}`, text: String(text), createdAt: new Date().toISOString() };
  list.unshift(entry);
  saveJournal(list);
  return entry;
}

export function deleteJournalEntry(id) {
  const list = loadJournal().filter(e => e.id !== id);
  saveJournal(list);
  return list;
}
