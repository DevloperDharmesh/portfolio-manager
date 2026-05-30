const WATCH_KEY = 'tradingFinanceManager.watchlist';

export function loadWatchlist() {
  try { const raw = localStorage.getItem(WATCH_KEY); return raw ? JSON.parse(raw) : []; } catch (e) { return []; }
}

export function saveWatchlist(list) { try { localStorage.setItem(WATCH_KEY, JSON.stringify(list)); } catch (e) {} }

export function addWatch(symbol) {
  const list = loadWatchlist();
  const s = String(symbol).trim().toUpperCase();
  if (!s) return list;
  if (list.find(x => x.symbol === s)) return list;
  list.unshift({ symbol: s, fav: false, addedAt: new Date().toISOString() });
  saveWatchlist(list);
  return list;
}

export function removeWatch(symbol) {
  const list = loadWatchlist().filter(x => x.symbol !== symbol);
  saveWatchlist(list);
  return list;
}

export function toggleFav(symbol) {
  const list = loadWatchlist().map(x => {
    if (x.symbol === symbol) x.fav = !x.fav;
    return x;
  });
  saveWatchlist(list);
  return list;
}
