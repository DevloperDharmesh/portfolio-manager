// Constants and module imports
const STORAGE_KEY = 'tradingFinanceManager.trades';
const SETTINGS_KEY = 'tradingFinanceManager.settings';
const THEME_KEY = 'tradingFinanceManager.theme';

import { calculateRiskReward } from './modules/riskReward.js';
import { calculatePositionSize } from './modules/positionSize.js';
import { compareBrokerages } from './modules/brokerageCompare.js';
import { loadJournal, addJournalEntry, deleteJournalEntry } from './modules/journal.js';
import { loadWatchlist, addWatch, removeWatch, toggleFav } from './modules/watchlist.js';

// Cache commonly used DOM elements (guarded for missing elements)
const $ = (id) => document.getElementById(id);
const tradeForm = $('tradeForm');
const tradeTableBody = $('tradeTableBody');
const totalBalanceEl = $('totalBalance');
const totalProfitEl = $('totalProfit');
const positionCountEl = $('positionCount');

const tradeSymbolInput = $('tradeSymbol');
const tradeTypeInput = $('tradeType');
const sessionTypeInput = $('tradeSessionType');
const tradeQuantityInput = $('tradeQuantity');
const tradeBuyPriceInput = $('tradeBuyPrice') || $('tradePrice');
const tradeSellPriceInput = $('tradeSellPrice');
const tradeDateInput = $('tradeDate');
const tradeNotesInput = $('tradeNotes');

const tradeSearchInput = $('tradeSearch');
const sortDateBtn = $('sortDateBtn');
const sortPnlBtn = $('sortPnlBtn');
const paginationControls = $('paginationControls');
const displayCountEl = $('displayCount');
const summaryChargesEl = $('summaryCharges');
const summaryPnlEl = $('summaryPnl');
const clearTradeBtn = $('clearTradeBtn');
const cancelEditBtn = $('cancelEditBtn');
const tradeSubmitBtn = $('tradeSubmitBtn');
const applyFilterBtn = $('applyFilterBtn');
const resetFilterBtn = $('resetFilterBtn');
const filterTodayBtn = $('filterToday');
const filterWeeklyBtn = $('filterWeekly');
const filterMonthlyBtn = $('filterMonthly');
const filterYearlyBtn = $('filterYearly');
const filterCustomBtn = $('filterCustom');

// Filter inputs
const filterSymbolInput = $('filterSymbol');
const filterTypeInput = $('filterType');
const filterFromInput = $('filterFrom');
const filterToInput = $('filterTo');
const filterMinInput = $('filterMin');
const filterMaxInput = $('filterMax');
const exportCsvBtn = $('exportCsvBtn');
const exportExcelBtn = $('exportXlsxBtn') || $('downloadReportBtn');
const printReportBtn = $('printReportBtn') || $('downloadReportBtn');

// Optional preview elements (may be absent)
const tradeValueEl = $('tradeValue');
const investmentAmountEl = $('investmentAmount');
const grossProfitEl = $('grossProfit');
const grossLossEl = $('grossLoss');
const brokerageChargesEl = $('brokerageCharges');
const exchangeChargesEl = $('exchangeCharges');
const gstChargesEl = $('gstCharges');
const sttChargesEl = $('sttCharges');
const stampDutyEl = $('stampDuty');
const otherChargesEl = $('otherCharges');
const totalChargesEl = $('totalCharges');
const netProfitEl = $('netProfit');
const returnPercentageEl = $('returnPercentage');
const breakEvenPriceEl = $('breakEvenPrice');

// Settings modal elements
const settingsModal = $('settingsModal');
const openSettingsBtn = $('openSettingsBtn');
const openSettingsBtnSecondary = $('openSettingsBtnSecondary');
const closeSettingsBtn = $('closeSettingsBtn');
const closeSettingsBtnAction = $('closeSettingsBtnAction');
const saveSettingsBtn = $('saveSettingsBtn');
const resetSettingsBtn = $('resetSettingsBtn');
const settingsForm = $('settingsForm');

const brokerageInput = $('brokerageRate');
const sttInput = $('sttRate');
const gstInput = $('gstRate');
const exchangeInput = $('exchangeChargeRate');
const stampDutyInput = $('stampDutyRate');
const slippageInput = $('slippageRate');
const currencySymbolInput = $('currencySymbol');
const decimalPrecisionInput = $('decimalPrecision');

// Theme handling
const themeToggleBtn = $('themeToggle');

/**
 * Read saved theme from LocalStorage. Returns 'dark' or 'light' or null.
 */
function getSavedTheme() {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t || null;
  } catch (e) {
    return null;
  }
}

/**
 * Apply a theme by toggling `light-theme` class on body and updating the toggle icon.
 */
function applyTheme(theme) {
  const body = document.body;
  if (theme === 'light') {
    body.classList.add('light-theme');
    if (themeToggleBtn) themeToggleBtn.textContent = '☀️';
    try { localStorage.setItem(THEME_KEY, 'light'); } catch (e) {}
  } else {
    body.classList.remove('light-theme');
    if (themeToggleBtn) themeToggleBtn.textContent = '🌙';
    try { localStorage.setItem(THEME_KEY, 'dark'); } catch (e) {}
  }
}

/**
 * Toggle theme (dark <-> light)
 */
function toggleTheme() {
  const isLight = document.body.classList.contains('light-theme');
  applyTheme(isLight ? 'dark' : 'light');
}

let trades = [];
let currentSettings = getSettings();
let currentSearchQuery = '';
let currentSortField = 'tradeDate';
let currentSortDirection = 'desc';
let currentPage = 1;
const rowsPerPage = 7;
let editingIndex = null;
// Active filter state
const filterState = {
  quick: null, // 'today'|'weekly'|'monthly'|'yearly'|'custom'
  from: null,
  to: null,
  symbol: '',
  type: '',
  minValue: null,
  maxValue: null,
};

/**
 * Load the trade settings from LocalStorage and merge defaults.
 */
function getSettings() {
  const defaults = {
    brokerageRate: 0.03, // brokerage percentage per trade value
    exchangeChargeRate: 0.004, // exchange fee percentage
    gstRate: 18, // GST percentage on brokerage + exchange charges
    sttRate: 0.1, // STT percentage on trade value
    stampDutyRate: 0.015, // stamp duty percentage on trade value
    slippageRate: 0.2, // slippage percentage
    currencySymbol: '$', // default currency symbol
    decimalPrecision: 2, // default decimal precision
    otherCharges: 5, // flat other charges per trade
  };

  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (!saved) {
      return defaults;
    }

    const settings = JSON.parse(saved);
    return {
      ...defaults,
      ...settings,
    };
  } catch (error) {
    console.error('Unable to load settings:', error);
    return defaults;
  }
}

/**
 * Convert a value to a safe number. Prevents NaN results.
 */
function parseNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Prevent division by zero by returning zero when denominator is invalid.
 */
function safeDivide(numerator, denominator) {
  const divisor = Number(denominator);
  return divisor === 0 ? 0 : numerator / divisor;
}

/**
 * Format a numeric value using current settings.
 */
function formatCurrency(value) {
  const symbol = currentSettings.currencySymbol || '$';
  const precision = Number.isInteger(currentSettings.decimalPrecision)
    ? currentSettings.decimalPrecision
    : 2;
  return `${symbol}${Number(value || 0).toFixed(precision)}`;
}

/**
 * Save updated settings to LocalStorage.
 */
function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    currentSettings = { ...currentSettings, ...settings };
  } catch (error) {
    console.error('Unable to save settings:', error);
  }
}

/**
 * Reset settings back to defaults and update form.
 */
function resetSettings() {
  localStorage.removeItem(SETTINGS_KEY);
  currentSettings = getSettings();
  loadSettingsToForm();
  calculateLiveTradeMetrics();
}

/**
 * Load settings into the modal form fields.
 */
function loadSettingsToForm() {
  const settings = currentSettings;

  if (!settingsForm) {
    return;
  }

  if (brokerageInput) brokerageInput.value = settings.brokerageRate;
  if (sttInput) sttInput.value = settings.sttRate;
  if (gstInput) gstInput.value = settings.gstRate;
  if (exchangeInput) exchangeInput.value = settings.exchangeChargeRate;
  if (stampDutyInput) stampDutyInput.value = settings.stampDutyRate;
  if (slippageInput) slippageInput.value = settings.slippageRate;
  if (currencySymbolInput) currencySymbolInput.value = settings.currencySymbol;
  if (decimalPrecisionInput) decimalPrecisionInput.value = settings.decimalPrecision;
}

/**
 * Gather settings values from the form.
 */
function getFormSettings() {
  return {
    brokerageRate: parseNumber(brokerageInput?.value),
    sttRate: parseNumber(sttInput?.value),
    gstRate: parseNumber(gstInput?.value),
    exchangeChargeRate: parseNumber(exchangeInput?.value),
    stampDutyRate: parseNumber(stampDutyInput?.value),
    slippageRate: parseNumber(slippageInput?.value),
    currencySymbol: currencySymbolInput?.value.trim() || '$',
    decimalPrecision: Math.max(0, Math.min(6, parseInt(decimalPrecisionInput?.value, 10) || 2)),
  };
}

/**
 * Open the settings modal.
 */
function openSettings() {
  if (settingsModal) {
    settingsModal.classList.add('open');
  }
}

/**
 * Close the settings modal.
 */
function closeSettings() {
  if (settingsModal) {
    settingsModal.classList.remove('open');
  }
}

/**
 * Handle save settings button click.
 */
function handleSaveSettings() {
  const settings = getFormSettings();
  saveSettings(settings);
  loadSettingsToForm();
  calculateLiveTradeMetrics();
  updateDashboardMetrics();
  closeSettings();
}

/**
 * Attach settings modal listeners.
 */
function attachSettingsListeners() {
  if (openSettingsBtn) {
    openSettingsBtn.addEventListener('click', openSettings);
  }

  if (openSettingsBtnSecondary) {
    openSettingsBtnSecondary.addEventListener('click', openSettings);
  }

  if (closeSettingsBtn) {
    closeSettingsBtn.addEventListener('click', closeSettings);
  }

  if (closeSettingsBtnAction) {
    closeSettingsBtnAction.addEventListener('click', closeSettings);
  }

  if (saveSettingsBtn) {
    saveSettingsBtn.addEventListener('click', handleSaveSettings);
  }

  if (resetSettingsBtn) {
    resetSettingsBtn.addEventListener('click', () => {
      resetSettings();
      alert('Settings have been reset to defaults.');
    });
  }

  if (settingsModal) {
    settingsModal.querySelector('.modal-backdrop')?.addEventListener('click', closeSettings);
  }
}

/**
 * Generate a reusable trade ID with timestamp and random suffix.
 */
function generateTradeId() {
  const timestamp = Date.now();
  const suffix = Math.floor(Math.random() * 900) + 100;
  return `TR-${timestamp}-${suffix}`;
}

/**
 * Read trade data from the form and normalize missing fields.
 */
function getTradeFormData() {
  return {
    stockName: tradeSymbolInput?.value.trim() || document.getElementById('tradeStockName')?.value.trim() || '',
    buySellType: tradeTypeInput?.value || '',
    sessionType: sessionTypeInput?.value || 'Delivery',
    quantity: parseNumber(tradeQuantityInput?.value),
    buyPrice: parseNumber(tradeBuyPriceInput?.value),
    sellPrice: parseNumber(tradeSellPriceInput?.value),
    tradeDate: tradeDateInput?.value || '',
    notes: tradeNotesInput?.value.trim() || '',
  };
}

/**
 * Validate trade form values before saving.
 */
function validateTradeData(trade) {
  if (!trade.stockName) {
    return { isValid: false, message: 'Stock Name is required.' };
  }

  if (!trade.buySellType) {
    return { isValid: false, message: 'Buy/Sell Type is required.' };
  }

  if (!trade.sessionType) {
    return { isValid: false, message: 'Trade session type is required.' };
  }

  if (!trade.tradeDate) {
    return { isValid: false, message: 'Trade Date is required.' };
  }

  if (!trade.quantity || trade.quantity <= 0) {
    return { isValid: false, message: 'Quantity must be greater than zero.' };
  }

  if (!trade.buyPrice || trade.buyPrice <= 0) {
    return { isValid: false, message: 'Buy Price must be greater than zero.' };
  }

  if (trade.sellPrice && trade.sellPrice <= 0) {
    return { isValid: false, message: 'Sell Price must be greater than zero if entered.' };
  }

  return { isValid: true, message: '' };
}

/**
 * Calculate all trade charges based on trade value and settings.
 */
function calculateCharges(tradeValue, settings) {
  const brokerage = tradeValue * (settings.brokerageRate / 100); // Brokerage is % of trade value
  const exchangeCharges = tradeValue * (settings.exchangeChargeRate / 100); // Exchange charges are % of trade value
  const gst = (brokerage + exchangeCharges) * (settings.gstRate / 100); // GST is charged on brokerage+exchange fees
  const stt = tradeValue * (settings.sttRate / 100); // STT is % of trade value
  const stampDuty = tradeValue * (settings.stampDutyRate / 100); // Stamp duty is % of trade value
  const slippage = tradeValue * (settings.slippageRate / 100); // Slippage is calculated as a percentage of trade value
  const otherCharges = parseNumber(settings.otherCharges); // Other charges are a flat amount
  const totalCharges = brokerage + exchangeCharges + gst + stt + stampDuty + slippage + otherCharges; // Sum of all charges

  return {
    brokerage,
    exchangeCharges,
    gst,
    stt,
    stampDuty,
    slippage,
    otherCharges,
    totalCharges,
  };
}

/**
 * Calculate the trade metrics using the entered trade values.
 */
function calculateTradeMetrics(trade, settings) {
  const tradeValue = trade.quantity * trade.buyPrice; // Trade value uses buy price as total investment
  const investmentAmount = trade.quantity * trade.buyPrice; // Investment amount is the total money required to buy

  const grossResult = trade.sellPrice
    ? trade.quantity * (trade.sellPrice - trade.buyPrice)
    : 0; // Gross result is difference between sell price and buy price

  const grossProfit = grossResult > 0 ? grossResult : 0; // Gross profit only if result is positive
  const grossLoss = grossResult < 0 ? Math.abs(grossResult) : 0; // Gross loss only if result is negative

  const charges = calculateCharges(tradeValue, settings); // Calculate all charges from settings
  const netProfitLoss = grossResult - charges.totalCharges; // Net result after subtracting charges

  const returnPercentage = safeDivide(netProfitLoss, investmentAmount) * 100; // Return % based on investment amount
  const breakEvenPrice = trade.buyPrice + safeDivide(charges.totalCharges, trade.quantity); // Price required to cover charges

  return {
    tradeValue,
    investmentAmount,
    grossProfit,
    grossLoss,
    brokerageCharges: charges.brokerage,
    exchangeCharges: charges.exchangeCharges,
    gst: charges.gst,
    stt: charges.stt,
    stampDuty: charges.stampDuty,
    otherCharges: charges.otherCharges,
    totalCharges: charges.totalCharges,
    netProfitLoss,
    returnPercentage,
    breakEvenPrice,
  };
}

/**
 * Create the trade object to save to LocalStorage.
 */
function buildTradeObject(tradeData) {
  const settings = getSettings();
  const metrics = calculateTradeMetrics(tradeData, settings);

  return {
    tradeId: generateTradeId(),
    createdAt: new Date().toISOString(),
    stockName: tradeData.stockName,
    buySellType: tradeData.buySellType,
    sessionType: tradeData.sessionType,
    quantity: tradeData.quantity,
    buyPrice: tradeData.buyPrice,
    sellPrice: tradeData.sellPrice || null,
    tradeDate: tradeData.tradeDate,
    notes: tradeData.notes,
    metrics,
  };
}

/**
 * Update live output fields if they exist in the DOM.
 */
function updateLiveMetrics(metrics) {
  if (tradeValueEl) {
    tradeValueEl.textContent = formatCurrency(metrics.tradeValue);
  }
  if (investmentAmountEl) {
    investmentAmountEl.textContent = formatCurrency(metrics.investmentAmount);
  }
  if (grossProfitEl) {
    grossProfitEl.textContent = formatCurrency(metrics.grossProfit);
  }
  if (grossLossEl) {
    grossLossEl.textContent = formatCurrency(metrics.grossLoss);
  }
  if (brokerageChargesEl) {
    brokerageChargesEl.textContent = formatCurrency(metrics.brokerageCharges);
  }
  if (exchangeChargesEl) {
    exchangeChargesEl.textContent = formatCurrency(metrics.exchangeCharges);
  }
  if (gstChargesEl) {
    gstChargesEl.textContent = formatCurrency(metrics.gst);
  }
  if (sttChargesEl) {
    sttChargesEl.textContent = formatCurrency(metrics.stt);
  }
  if (stampDutyEl) {
    stampDutyEl.textContent = formatCurrency(metrics.stampDuty);
  }
  if (otherChargesEl) {
    otherChargesEl.textContent = formatCurrency(metrics.otherCharges);
  }
  if (totalChargesEl) {
    totalChargesEl.textContent = formatCurrency(metrics.totalCharges);
  }
  if (netProfitEl) {
    netProfitEl.textContent = formatCurrency(metrics.netProfitLoss);
  }
  if (returnPercentageEl) {
    returnPercentageEl.textContent = `${metrics.returnPercentage.toFixed(2)} %`;
  }
  if (breakEvenPriceEl) {
    breakEvenPriceEl.textContent = formatCurrency(metrics.breakEvenPrice);
  }
}

/**
 * Calculate the current trade preview metrics while typing.
 */
function calculateLiveTradeMetrics() {
  const tradeData = getTradeFormData();
  const settings = getSettings();
  const metrics = calculateTradeMetrics(tradeData, settings);
  updateLiveMetrics(metrics);
}

/**
 * Render trade rows inside the ledger table.
 */
function saveTrades() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trades));
    try {
      renderAnalytics();
    } catch (e) {
      // swallow: analytics may not be initialized yet
    }
  } catch (error) {
    console.error('Unable to save trades:', error);
  }
}

function getFilteredTrades() {
  const search = currentSearchQuery.trim().toLowerCase();
  const filtered = trades.filter((trade) => {
    if (!search) return true;

    // Ensure every field is converted to string safely
    const fields = [
      trade.tradeId,
      trade.tradeDate,
      trade.stockName,
      trade.sessionType,
      trade.buySellType,
      trade.notes,
      trade.sellPrice ? String(trade.sellPrice) : '',
      String(trade.buyPrice),
    ].map((f) => String(f || '').toLowerCase());

    return fields.some((field) => field.includes(search));
  });

  return filtered.sort((a, b) => {
    let aValue = 0;
    let bValue = 0;

    if (currentSortField === 'tradeDate') {
      aValue = new Date(a.tradeDate).getTime();
      bValue = new Date(b.tradeDate).getTime();
    } else if (currentSortField === 'netProfitLoss') {
      aValue = a.metrics.netProfitLoss;
      bValue = b.metrics.netProfitLoss;
    }

    const sortDirection = currentSortDirection === 'asc' ? 1 : -1;
    return sortDirection * (aValue - bValue);
  });
}

/**
 * Apply currently configured filters to a trade list and return filtered trades.
 * This is used by table rendering, charts, and summary calculations.
 */
function applyFiltersToList(tradeList) {
  return tradeList.filter((trade) => {
    // Symbol filter
    if (filterState.symbol) {
      if (!trade.stockName.toLowerCase().includes(filterState.symbol.toLowerCase())) return false;
    }

    // Type filter
    if (filterState.type) {
      if (trade.buySellType !== filterState.type) return false;
    }

    // Value filters (based on buy price * qty)
    const value = (trade.quantity || 0) * (trade.buyPrice || 0);
    if (filterState.minValue !== null && value < filterState.minValue) return false;
    if (filterState.maxValue !== null && value > filterState.maxValue) return false;

    // Date range
    if (filterState.from || filterState.to) {
      const tradeDate = new Date(trade.tradeDate + 'T00:00:00');
      if (filterState.from) {
        const from = new Date(filterState.from + 'T00:00:00');
        if (tradeDate < from) return false;
      }
      if (filterState.to) {
        const to = new Date(filterState.to + 'T23:59:59');
        if (tradeDate > to) return false;
      }
    }

    return true;
  });
}

function getPagedTrades() {
  const filteredTrades = getFilteredTrades();
  // apply UI filters to the already searched/sorted set
  const afterFilters = applyFiltersToList(filteredTrades);
  const totalRows = filteredTrades.length;
  const totalRowsFiltered = afterFilters.length;
  const totalPages = Math.max(1, Math.ceil(totalRowsFiltered / rowsPerPage));

  if (currentPage > totalPages) {
    currentPage = totalPages;
  }

  const start = (currentPage - 1) * rowsPerPage;
  const pageTrades = afterFilters.slice(start, start + rowsPerPage);

  return { pageTrades, totalRows: totalRowsFiltered, totalPages, filteredTrades: afterFilters };
}

function formatPnl(value) {
  const formatted = formatCurrency(value);
  return value > 0 ? `+${formatted}` : formatted;
}

function updateTableSummary(filteredTrades) {
  const totals = filteredTrades.reduce(
    (acc, trade) => {
      acc.totalCharges += trade.metrics.totalCharges;
      acc.totalNetPnl += trade.metrics.netProfitLoss;
      return acc;
    },
    { totalCharges: 0, totalNetPnl: 0 }
  );

  if (displayCountEl) {
    displayCountEl.textContent = filteredTrades.length;
  }

  if (summaryChargesEl) {
    summaryChargesEl.textContent = formatCurrency(totals.totalCharges);
  }

  if (summaryPnlEl) {
    summaryPnlEl.textContent = formatPnl(totals.totalNetPnl);
  }
}

function renderPagination(totalPages) {
  if (!paginationControls) {
    return;
  }

  if (totalPages <= 1) {
    paginationControls.innerHTML = '';
    return;
  }

  const pages = [];
  for (let page = 1; page <= totalPages; page += 1) {
    pages.push(
      `<button data-page="${page}" class="${page === currentPage ? 'active' : ''}">${page}</button>`
    );
  }

  paginationControls.innerHTML = `
    <button data-page="${Math.max(1, currentPage - 1)}">Prev</button>
    ${pages.join('')}
    <button data-page="${Math.min(totalPages, currentPage + 1)}">Next</button>
  `;
}

function updateSortButtons() {
  if (sortDateBtn) {
    const direction = sortDateBtn.dataset.direction === 'asc' ? '↑' : '↓';
    sortDateBtn.textContent = `Sort by Date ${direction}`;
  }

  if (sortPnlBtn) {
    const direction = sortPnlBtn.dataset.direction === 'asc' ? '↑' : '↓';
    sortPnlBtn.textContent = `Sort by P/L ${direction}`;
  }
}

function handleSearchInput() {
  currentSearchQuery = tradeSearchInput?.value || '';
  currentPage = 1;
  renderTradeTable();
}

function handleSortClick(event) {
  const button = event.currentTarget;
  const field = button?.dataset.field;
  if (!field) {
    return;
  }

  currentSortField = field;
  currentSortDirection = button.dataset.direction === 'asc' ? 'desc' : 'asc';
  button.dataset.direction = currentSortDirection;
  currentPage = 1;
  updateSortButtons();
  renderTradeTable();
}

function handlePaginationClick(event) {
  const button = event.target.closest('button[data-page]');
  if (!button) {
    return;
  }

  const page = Number(button.dataset.page);
  if (Number.isNaN(page)) {
    return;
  }

  currentPage = page;
  renderTradeTable();
}

function handleClearTradeForm() {
  clearTradeForm();
  calculateLiveTradeMetrics();
}

/**
 * Convert a Date to yyyy-mm-dd string
 */
function toYMD(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Get date range for quick filters (today, weekly, monthly, yearly)
 */
function getQuickRange(range) {
  const now = new Date();
  if (range === 'today') {
    const d = toYMD(now);
    return { from: d, to: d };
  }

  if (range === 'weekly') {
    const to = toYMD(now);
    const fromDate = new Date(now);
    fromDate.setDate(now.getDate() - 6);
    return { from: toYMD(fromDate), to };
  }

  if (range === 'monthly') {
    const from = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const to = toYMD(now);
    return { from, to };
  }

  if (range === 'yearly') {
    const from = `${now.getFullYear()}-01-01`;
    const to = toYMD(now);
    return { from, to };
  }

  return { from: null, to: null };
}

/**
 * Apply UI filters from `filterState` and refresh table, charts and summaries.
 */
function applyFilters() {
  // sync filterState from inputs if custom
  filterState.symbol = filterSymbolInput?.value?.trim() || '';
  filterState.type = filterTypeInput?.value || '';
  filterState.from = filterFromInput?.value || null;
  filterState.to = filterToInput?.value || null;
  filterState.minValue = filterMinInput?.value ? parseFloat(filterMinInput.value) : null;
  filterState.maxValue = filterMaxInput?.value ? parseFloat(filterMaxInput.value) : null;

  currentPage = 1;
  renderTradeTable();

  // Compute the filtered dataset once and reuse for updates/rendering
  try {
    const searched = getFilteredTrades();
    const filtered = applyFiltersToList(searched);
    updateDashboardMetrics(filtered);
    renderAnalytics(filtered);
  } catch (e) {
    console.error('applyFilters -> analytics error', e);
    // Fall back to global metrics
    updateDashboardMetrics();
    try { renderAnalytics(); } catch (err) {}
  }
}

/**
 * Reset all filters back to defaults and refresh views.
 */
function resetFilters() {
  filterState.quick = null;
  filterState.from = null;
  filterState.to = null;
  filterState.symbol = '';
  filterState.type = '';
  filterState.minValue = null;
  filterState.maxValue = null;

  if (filterSymbolInput) filterSymbolInput.value = '';
  if (filterTypeInput) filterTypeInput.value = '';
  if (filterFromInput) filterFromInput.value = '';
  if (filterToInput) filterToInput.value = '';
  if (filterMinInput) filterMinInput.value = '';
  if (filterMaxInput) filterMaxInput.value = '';

  currentPage = 1;
  renderTradeTable();
  updateDashboardMetrics();
  try { renderAnalytics(); } catch (e) {}
}

/**
 * Helper: set quick filter and update the from/to inputs accordingly
 */
function setQuickFilter(range) {
  filterState.quick = range;
  const r = getQuickRange(range);
  filterState.from = r.from;
  filterState.to = r.to;
  if (filterFromInput) filterFromInput.value = r.from || '';
  if (filterToInput) filterToInput.value = r.to || '';
  applyFilters();
}

function handleCancelEdit() {
  clearTradeForm();
}

function renderTradeTable() {
  if (!tradeTableBody) {
    return;
  }

  const { pageTrades, totalPages, filteredTrades } = getPagedTrades();

  if (pageTrades.length === 0) {
    tradeTableBody.innerHTML = `
      <tr>
        <td colspan="11" class="empty-state">No trades match your search.</td>
      </tr>
    `;
    renderPagination(totalPages);
    updateTableSummary(filteredTrades);
    return;
  }

  tradeTableBody.innerHTML = pageTrades
    .map((trade, index) => {
      const rowIndex = (currentPage - 1) * rowsPerPage + index;
      const pnlValue = trade.metrics.netProfitLoss;
      const tradeStatus = pnlValue >= 0 ? 'profit-pill' : 'loss-pill';

      return `
        <tr>
          <td>${trade.tradeId}</td>
          <td>${trade.tradeDate}</td>
          <td>${trade.stockName}</td>
          <td>${trade.sessionType}</td>
          <td>${trade.quantity}</td>
          <td>${formatCurrency(trade.buyPrice)}</td>
          <td>${trade.sellPrice ? formatCurrency(trade.sellPrice) : '-'}</td>
          <td>${formatCurrency(trade.metrics.totalCharges)}</td>
          <td class="${tradeStatus}">${formatPnl(pnlValue)}</td>
          <td>${trade.notes || '-'}</td>
          <td class="action-buttons">
            <button class="secondary-btn" data-action="edit" data-index="${rowIndex}">Edit</button>
            <button class="secondary-btn danger-btn" data-action="delete" data-index="${rowIndex}">Delete</button>
          </td>
        </tr>
      `;
    })
    .join('');

  renderPagination(totalPages);
  updateTableSummary(filteredTrades);
}

/**
 * Update the dashboard metrics to reflect current trades.
 */
/**
 * Update dashboard totals. Accepts an optional trade list to compute metrics on
 * (useful for filtered views). If omitted, uses the full `trades` array.
 */
function updateDashboardMetrics(list) {
  try {
    const source = Array.isArray(list) ? list : trades;
    const totalBuyValue = source.reduce((sum, trade) => sum + (Number(trade.quantity) || 0) * (Number(trade.buyPrice) || 0), 0);
    const totalSellValue = source.reduce((sum, trade) => sum + ((Number(trade.sellPrice) || 0) * (Number(trade.quantity) || 0)), 0);

    const profitLoss = totalSellValue - totalBuyValue;

    if (totalBalanceEl) totalBalanceEl.textContent = formatCurrency(profitLoss);
    if (totalProfitEl) totalProfitEl.textContent = formatCurrency(profitLoss);
    if (positionCountEl) positionCountEl.textContent = source.length;
  } catch (e) {
    console.error('updateDashboardMetrics error', e);
  }
}

function applyTradeEdit(tradeData) {
  if (editingIndex === null || editingIndex < 0 || editingIndex >= trades.length) {
    return;
  }

  const existing = trades[editingIndex];
  const updatedTrade = {
    ...buildTradeObject(tradeData),
    tradeId: existing.tradeId,
    createdAt: existing.createdAt,
  };

  trades[editingIndex] = updatedTrade;
  editingIndex = null;
  if (tradeSubmitBtn) {
    tradeSubmitBtn.textContent = 'Save Trade';
  }
  if (cancelEditBtn) {
    cancelEditBtn.classList.add('hidden');
  }
}

/**
 * Handle trade submission and append the trade to storage.
 */
function handleTradeSubmit(event) {
  event.preventDefault();

  const tradeData = getTradeFormData();
  const validation = validateTradeData(tradeData);

  if (!validation.isValid) {
    alert(validation.message);
    return;
  }

  if (editingIndex !== null) {
    applyTradeEdit(tradeData);
  } else {
    const trade = buildTradeObject(tradeData);
    trades.push(trade);
  }

  saveTrades();
  renderTradeTable();
  updateDashboardMetrics();
  clearTradeForm();
  calculateLiveTradeMetrics();
}

/**
 * Clear values in the trade form.
 */
function clearTradeForm() {
  if (!tradeForm) {
    return;
  }

  tradeForm.reset();
  editingIndex = null;
  if (tradeSubmitBtn) {
    tradeSubmitBtn.textContent = 'Save Trade';
  }
  if (cancelEditBtn) {
    cancelEditBtn.classList.add('hidden');
  }
}

function populateTradeForm(trade, index) {
  if (!tradeForm) {
    return;
  }

  tradeSymbolInput.value = trade.stockName;
  tradeTypeInput.value = trade.buySellType;
  sessionTypeInput.value = trade.sessionType;
  tradeQuantityInput.value = trade.quantity;
  tradeBuyPriceInput.value = trade.buyPrice;
  tradeSellPriceInput.value = trade.sellPrice || '';
  tradeDateInput.value = trade.tradeDate;
  tradeNotesInput.value = trade.notes || '';

  editingIndex = index;
  if (tradeSubmitBtn) {
    tradeSubmitBtn.textContent = 'Update Trade';
  }
  if (cancelEditBtn) {
    cancelEditBtn.classList.remove('hidden');
  }
}

function beginEditTrade(index) {
  const trade = trades[index];
  if (!trade) {
    return;
  }

  populateTradeForm(trade, index);
  calculateLiveTradeMetrics();
}

/**
 * Delete a trade from the ledger.
 */
function handleTableAction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) {
    return;
  }

  const action = button.dataset.action;
  const index = Number(button.dataset.index);

  if (Number.isNaN(index) || index < 0 || index >= trades.length) {
    return;
  }

  if (action === 'delete') {
    trades.splice(index, 1);
    saveTrades();
    renderTradeTable();
    updateDashboardMetrics();
    return;
  }

  if (action === 'edit') {
    beginEditTrade(index);
  }
}

/**
 * Attach listeners for live calculation while typing.
 */
function attachLiveCalculationListeners() {
  const inputs = [
    tradeSymbolInput,
    tradeTypeInput,
    sessionTypeInput,
    tradeQuantityInput,
    tradeBuyPriceInput,
    tradeSellPriceInput,
    tradeDateInput,
  ].filter(Boolean);

  inputs.forEach((input) => {
    input.addEventListener('input', calculateLiveTradeMetrics);
  });
}

/**
 * Load trades from storage and initialize the ledger.
 */
function loadTrades() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    trades = saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.error('Unable to load trades:', error);
    trades = [];
  }
}

/**
 * Ensure trades loaded from LocalStorage have numeric fields and metrics
 */
function sanitizeTrades() {
  try {
    trades = (Array.isArray(trades) ? trades : []).map((t) => {
      const tr = { ...t };
      tr.quantity = Number(tr.quantity) || 0;
      tr.buyPrice = Number(tr.buyPrice) || 0;
      tr.sellPrice = tr.sellPrice == null ? null : Number(tr.sellPrice) || 0;
      tr.metrics = tr.metrics || calculateTradeMetrics({
        stockName: tr.stockName || '',
        buySellType: tr.buySellType || '',
        sessionType: tr.sessionType || '',
        quantity: tr.quantity,
        buyPrice: tr.buyPrice,
        sellPrice: tr.sellPrice,
        tradeDate: tr.tradeDate || toYMD(new Date()),
        notes: tr.notes || '',
      }, getSettings());
      return tr;
    });
  } catch (e) {
    console.error('sanitizeTrades error', e);
    trades = [];
  }
}

// Chart instances registry to avoid duplicates
const chartInstances = {};

function destroyChart(id) {
  try {
    if (chartInstances[id]) {
      chartInstances[id].destroy();
      delete chartInstances[id];
    }
  } catch (e) {
    // ignore
  }
}

function groupBy(list, keyFn) {
  return list.reduce((acc, item) => {
    const key = keyFn(item);
    acc[key] = (acc[key] || 0) + (item.metrics?.netProfitLoss || 0);
    return acc;
  }, {});
}

function getWeekKey(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  const onejan = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil(((d - onejan) / 86400000 + onejan.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

function aggregateTimeseries(type) {
  // accept optional trades list via second argument
  const usingTrades = arguments.length > 1 && Array.isArray(arguments[1]) ? arguments[1] : trades;
  if (!usingTrades || usingTrades.length === 0) return { labels: [], data: [] };

  let grouped = {};
  if (type === 'daily') {
    grouped = groupBy(usingTrades, (t) => t.tradeDate || 'unknown');
  } else if (type === 'weekly') {
    grouped = groupBy(usingTrades, (t) => getWeekKey(t.tradeDate || ''));
  } else if (type === 'monthly') {
    grouped = groupBy(usingTrades, (t) => {
      const d = new Date(t.tradeDate + 'T00:00:00');
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    });
  }

  const entries = Object.keys(grouped)
    .sort()
    .map((k) => ({ k, v: grouped[k] }));

  return { labels: entries.map((e) => e.k), data: entries.map((e) => e.v) };
}

function renderLineChart(id, labels, data, label) {
  try {
    destroyChart(id);
    if (!window.Chart) return;
    const canvas = document.getElementById(id);
    if (!canvas) return;
    chartInstances[id] = new Chart(canvas.getContext('2d'), {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label,
            data,
            borderColor: 'rgba(79,140,255,0.9)',
            backgroundColor: 'rgba(79,140,255,0.12)',
            tension: 0.2,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
      },
    });
  } catch (e) {
    console.error('renderLineChart error', e);
  }
}

function renderBarChart(id, labels, data, label) {
  try {
    destroyChart(id);
    if (!window.Chart) return;
    const canvas = document.getElementById(id);
    if (!canvas) return;
    chartInstances[id] = new Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label,
            data,
            backgroundColor: labels.map((l) => (l ? 'rgba(79,140,255,0.9)' : 'rgba(255,99,132,0.8)')),
          },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false },
    });
  } catch (e) {
    console.error('renderBarChart error', e);
  }
}

function renderPieChart(id, labels, data) {
  try {
    destroyChart(id);
    if (!window.Chart) return;
    const canvas = document.getElementById(id);
    if (!canvas) return;
    chartInstances[id] = new Chart(canvas.getContext('2d'), {
      type: 'pie',
      data: { labels, datasets: [{ data, backgroundColor: ['#2DD4BF', '#FF6B6B'] }] },
      options: { responsive: true, maintainAspectRatio: false },
    });
  } catch (e) {
    console.error('renderPieChart error', e);
  }
}

function renderAnalytics() {
  // optionally accept filtered list
  const overrides = arguments.length > 0 && Array.isArray(arguments[0]) ? arguments[0] : null;
  const sourceTrades = overrides || trades;

  // aggregate timeseries
  const daily = aggregateTimeseries('daily', sourceTrades);
  const weekly = aggregateTimeseries('weekly', sourceTrades);
  const monthly = aggregateTimeseries('monthly', sourceTrades);

  renderLineChart('chartDaily', daily.labels, daily.data, 'Daily P/L');
  renderLineChart('chartWeekly', weekly.labels, weekly.data, 'Weekly P/L');
  renderLineChart('chartMonthly', monthly.labels, monthly.data, 'Monthly P/L');

  // profit vs loss
  const totals = sourceTrades.reduce(
    (acc, t) => {
      const v = t.metrics?.netProfitLoss || 0;
      if (v >= 0) acc.profit += v;
      else acc.loss += Math.abs(v);
      return acc;
    },
    { profit: 0, loss: 0 }
  );

  renderPieChart('chartPnlPie', ['Profit', 'Loss'], [totals.profit, totals.loss]);

  // segment performance
  const segMap = sourceTrades.reduce((acc, t) => {
    const k = t.sessionType || 'Unknown';
    acc[k] = (acc[k] || 0) + (t.metrics?.netProfitLoss || 0);
    return acc;
  }, {});
  const segLabels = Object.keys(segMap);
  const segData = segLabels.map((l) => segMap[l]);
  renderBarChart('chartSegment', segLabels, segData, 'Segment Performance');

  // summary cards
  const totalProfit = totals.profit;
  const totalLoss = totals.loss;
  const net = totalProfit - totalLoss;
  const finishedTrades = trades.filter((t) => typeof t.metrics?.netProfitLoss === 'number');
  const wins = finishedTrades.filter((t) => t.metrics.netProfitLoss > 0).length;
  const losses = finishedTrades.filter((t) => t.metrics.netProfitLoss < 0).length;
  const winRate = finishedTrades.length ? Math.round((wins / finishedTrades.length) * 100) : 0;
  const lossRate = finishedTrades.length ? Math.round((losses / finishedTrades.length) * 100) : 0;

  const best = finishedTrades.reduce((acc, t) => (t.metrics.netProfitLoss > acc.metrics.netProfitLoss ? t : acc), finishedTrades[0] || null);
  const worst = finishedTrades.reduce((acc, t) => (t.metrics.netProfitLoss < acc.metrics.netProfitLoss ? t : acc), finishedTrades[0] || null);

  document.getElementById('cardTotalProfit')?.replaceChildren(document.createTextNode(formatCurrency(totalProfit)));
  document.getElementById('cardTotalLoss')?.replaceChildren(document.createTextNode(formatCurrency(totalLoss)));
  document.getElementById('cardNetPnl')?.replaceChildren(document.createTextNode(formatCurrency(net)));
  document.getElementById('cardWinRate')?.replaceChildren(document.createTextNode(`${winRate}%`));
  document.getElementById('cardLossRate')?.replaceChildren(document.createTextNode(`${lossRate}%`));
  document.getElementById('cardBestTrade')?.replaceChildren(
    document.createTextNode(best ? `${best.tradeId} (${formatCurrency(best.metrics.netProfitLoss)})` : '-')
  );
  document.getElementById('cardWorstTrade')?.replaceChildren(
    document.createTextNode(worst ? `${worst.tradeId} (${formatCurrency(worst.metrics.netProfitLoss)})` : '-')
  );
}

/**
 * Prepare rows for export (filteredTrades should be an array of trade objects)
 */
function prepareExportRows(filteredTrades) {
  return filteredTrades.map((t) => ({
    'Trade ID': t.tradeId,
    Date: t.tradeDate,
    Stock: t.stockName,
    Segment: t.sessionType,
    Quantity: t.quantity,
    'Buy Price': t.buyPrice,
    'Sell Price': t.sellPrice ?? '',
    'Charges': t.metrics?.totalCharges ?? 0,
    'Net P/L': t.metrics?.netProfitLoss ?? 0,
    Notes: t.notes || '',
  }));
}

/**
 * Export an array of objects to CSV and trigger download.
 */
function exportToCSV(rows, filename = 'trades.csv') {
  if (!rows || rows.length === 0) {
    alert('No data to export.');
    return;
  }

  const keys = Object.keys(rows[0]);
  const lines = [keys.join(',')];
  rows.forEach((r) => {
    const vals = keys.map((k) => {
      const v = r[k];
      if (v === null || v === undefined) return '';
      const s = String(v).replace(/"/g, '""');
      return `"${s}"`;
    });
    lines.push(vals.join(','));
  });

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Export trades and summary to an Excel workbook using XLSX.js
 */
function exportToExcel(filteredTrades) {
  if (!window.XLSX) {
    alert('XLSX library not loaded.');
    return;
  }

  const rows = prepareExportRows(filteredTrades);
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Trades');

  // summary sheet
  const totals = filteredTrades.reduce(
    (acc, t) => {
      const v = t.metrics?.netProfitLoss || 0;
      if (v >= 0) acc.profit += v;
      else acc.loss += Math.abs(v);
      acc.count += 1;
      if (v > (acc.bestValue ?? -Infinity)) { acc.best = t.tradeId; acc.bestValue = v; }
      if (v < (acc.worstValue ?? Infinity)) { acc.worst = t.tradeId; acc.worstValue = v; }
      return acc;
    },
    { profit: 0, loss: 0, count: 0, best: null, worst: null }
  );

  const summaryRows = [
    { Metric: 'Total Profit', Value: totals.profit },
    { Metric: 'Total Loss', Value: totals.loss },
    { Metric: 'Net P&L', Value: totals.profit - totals.loss },
    { Metric: 'Trades', Value: totals.count },
    { Metric: 'Best Trade', Value: totals.best || '-' },
    { Metric: 'Worst Trade', Value: totals.worst || '-' },
  ];
  const ws2 = XLSX.utils.json_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, ws2, 'Summary');

  // charts summary (time series)
  const daily = aggregateTimeseries('daily', filteredTrades);
  const chartRows = daily.labels.map((lbl, i) => ({ Period: lbl, 'Daily P/L': daily.data[i] }));
  const ws3 = XLSX.utils.json_to_sheet(chartRows);
  XLSX.utils.book_append_sheet(wb, ws3, 'DailySeries');

  XLSX.writeFile(wb, `trades_export_${toYMD(new Date())}.xlsx`);
}

/**
 * Print a formatted report page including charts (renders chart images).
 */
function printReport(filteredTrades) {
  const doc = window.open('', '_blank', 'toolbar=0,scrollbars=1,resizable=1,width=1000,height=800');
  if (!doc) { alert('Pop-up blocked. Allow pop-ups for printing.'); return; }

  const summaryHtml = (() => {
    const totals = filteredTrades.reduce(
      (acc, t) => {
        const v = t.metrics?.netProfitLoss || 0;
        if (v >= 0) acc.profit += v;
        else acc.loss += Math.abs(v);
        acc.count += 1;
        return acc;
      },
      { profit: 0, loss: 0, count: 0 }
    );
    return `<div style="display:flex;gap:16px;flex-wrap:wrap">` +
      `<div><strong>Total Profit:</strong> ${formatCurrency(totals.profit)}</div>` +
      `<div><strong>Total Loss:</strong> ${formatCurrency(totals.loss)}</div>` +
      `<div><strong>Net P&L:</strong> ${formatCurrency(totals.profit - totals.loss)}</div>` +
      `<div><strong>Trades:</strong> ${totals.count}</div>` +
      `</div>`;
  })();

  const chartImgs = ['chartDaily','chartWeekly','chartMonthly','chartPnlPie','chartSegment'].map(id => {
    const ch = chartInstances[id];
    if (ch && typeof ch.toBase64Image === 'function') {
      return `<div style="margin:12px 0"><h4>${id}</h4><img src="${ch.toBase64Image()}" style="max-width:100%;height:auto;"/></div>`;
    }
    return `<div style="margin:12px 0"><h4>${id}</h4><div style="color:#999">Chart not available</div></div>`;
  }).join('\n');

  const tableRows = filteredTrades.map(t => `<tr><td>${t.tradeId}</td><td>${t.tradeDate}</td><td>${t.stockName}</td><td>${t.quantity}</td><td>${formatCurrency(t.metrics?.netProfitLoss||0)}</td></tr>`).join('');

  const html = `
    <html><head><title>Trading Report</title>
    <style>body{font-family:Inter,Arial,Helvetica,sans-serif;padding:20px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #ddd;padding:8px}</style>
    </head><body>
    <h1>Trading Report</h1>
    ${summaryHtml}
    <h3>Charts</h3>
    ${chartImgs}
    <h3>Trades</h3>
    <table><thead><tr><th>Trade ID</th><th>Date</th><th>Stock</th><th>Qty</th><th>Net P/L</th></tr></thead><tbody>${tableRows}</tbody></table>
    <script>window.onload = function(){ window.print(); }</script>
    </body></html>`;

  doc.document.open();
  doc.document.write(html);
  doc.document.close();
}

/**
 * Initialize the calculation engine and trade system.
 */
function initializeTradeSystem() {
  // Apply saved theme early to avoid flash
  const savedTheme = getSavedTheme();
  if (savedTheme) applyTheme(savedTheme);
  else {
    // default to system preference
    const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    applyTheme(prefersLight ? 'light' : 'dark');
  }

  if (themeToggleBtn) themeToggleBtn.addEventListener('click', toggleTheme);

  loadTrades();
  sanitizeTrades();
  renderTradeTable();
  updateDashboardMetrics();
  calculateLiveTradeMetrics();

  loadSettingsToForm();
  attachSettingsListeners();

  if (tradeForm) {
    tradeForm.addEventListener('submit', handleTradeSubmit);
  }

  if (clearTradeBtn) {
    clearTradeBtn.addEventListener('click', handleClearTradeForm);
  }

  if (cancelEditBtn) {
    cancelEditBtn.addEventListener('click', handleCancelEdit);
  }

  if (tradeSearchInput) {
    tradeSearchInput.addEventListener('input', handleSearchInput);
  }

  if (sortDateBtn) {
    sortDateBtn.addEventListener('click', handleSortClick);
  }

  if (sortPnlBtn) {
    sortPnlBtn.addEventListener('click', handleSortClick);
  }

  if (paginationControls) {
    paginationControls.addEventListener('click', handlePaginationClick);
  }

  if (tradeTableBody) {
    tradeTableBody.addEventListener('click', handleTableAction);
  }

  // filter controls
  if (applyFilterBtn) applyFilterBtn.addEventListener('click', (e) => { e.preventDefault(); applyFilters(); });
  if (resetFilterBtn) resetFilterBtn.addEventListener('click', (e) => { e.preventDefault(); resetFilters(); });
  if (filterTodayBtn) filterTodayBtn.addEventListener('click', (e) => { e.preventDefault(); setQuickFilter('today'); });
  if (filterWeeklyBtn) filterWeeklyBtn.addEventListener('click', (e) => { e.preventDefault(); setQuickFilter('weekly'); });
  if (filterMonthlyBtn) filterMonthlyBtn.addEventListener('click', (e) => { e.preventDefault(); setQuickFilter('monthly'); });
  if (filterYearlyBtn) filterYearlyBtn.addEventListener('click', (e) => { e.preventDefault(); setQuickFilter('yearly'); });
  if (filterCustomBtn) filterCustomBtn.addEventListener('click', (e) => { e.preventDefault(); filterFromInput?.focus(); });
  if (exportCsvBtn) exportCsvBtn.addEventListener('click', (e) => { e.preventDefault(); const data = applyFiltersToList(getFilteredTrades()); exportToCSV(prepareExportRows(data), `trades_${toYMD(new Date())}.csv`); });
  if (exportExcelBtn) exportExcelBtn.addEventListener('click', (e) => { e.preventDefault(); const data = applyFiltersToList(getFilteredTrades()); exportToExcel(data); });
  if (printReportBtn) printReportBtn.addEventListener('click', (e) => { e.preventDefault(); const data = applyFiltersToList(getFilteredTrades()); printReport(data); });

  attachLiveCalculationListeners();
  updateSortButtons();
  try { renderAnalytics(); } catch (e) { /* ignore if charts not ready */ }
}

initializeTradeSystem();

// ---------------------- Tools UI & Logic ----------------------
function switchToolTab(tool) {
  document.querySelectorAll('.tool-tab').forEach(btn => btn.classList.toggle('active', btn.dataset.tool === tool));
  document.querySelectorAll('.tool-panel').forEach(p => p.classList.toggle('hidden', p.dataset.panel !== tool));
}

function renderJournal() {
  const list = loadJournal();
  const ul = document.getElementById('journalList');
  if (!ul) return;
  ul.innerHTML = list.map(item => `
    <li class="journal-item"><div>${item.text}</div><div><small>${new Date(item.createdAt).toLocaleString()}</small></div>
      <div><button data-id="${item.id}" class="secondary-btn delete-journal">Delete</button></div></li>
  `).join('');
  ul.querySelectorAll('.delete-journal').forEach(btn => btn.addEventListener('click', (e) => {
    const id = btn.dataset.id;
    deleteJournalEntry(id);
    renderJournal();
  }));
}

function renderWatchlistUI() {
  const list = loadWatchlist();
  const ul = document.getElementById('watchlist');
  if (!ul) return;
  ul.innerHTML = list.map(item => `
    <li class="watchlist-item"><div>${item.symbol}${item.fav? ' ★':''}</div>
      <div><button data-symbol="${item.symbol}" class="secondary-btn fav-watch">Fav</button>
      <button data-symbol="${item.symbol}" class="secondary-btn del-watch">Remove</button></div></li>
  `).join('');
  ul.querySelectorAll('.del-watch').forEach(b => b.addEventListener('click',(e)=>{ removeWatch(b.dataset.symbol); renderWatchlistUI(); }));
  ul.querySelectorAll('.fav-watch').forEach(b => b.addEventListener('click',(e)=>{ toggleFav(b.dataset.symbol); renderWatchlistUI(); }));
}

function wireTools() {
  // tabs
  document.querySelectorAll('.tool-tab').forEach(btn => btn.addEventListener('click', () => switchToolTab(btn.dataset.tool)));

  // Risk/Reward
  const rrInputs = ['rrEntry','rrStop','rrTarget','rrQty'].map(id=>document.getElementById(id)).filter(Boolean);
  const rrResultEl = document.getElementById('rrResult');
  function updateRr() {
    const entry = parseNumber(document.getElementById('rrEntry')?.value);
    const stop = parseNumber(document.getElementById('rrStop')?.value);
    const target = parseNumber(document.getElementById('rrTarget')?.value);
    const qty = parseNumber(document.getElementById('rrQty')?.value);
    const out = calculateRiskReward({entryPrice: entry, stopLoss: stop, target: target, quantity: qty});
    if (rrResultEl) rrResultEl.innerHTML = `<div>Risk per unit: ${formatCurrency(out.riskPerUnit)}<br/>Reward per unit: ${formatCurrency(out.rewardPerUnit)}<br/>Total Risk: ${formatCurrency(out.risk)}<br/>Total Reward: ${formatCurrency(out.reward)}<br/>R:R: ${out.rrRatio.toFixed(2)}</div>`;
  }
  rrInputs.forEach(i=>i.addEventListener('input', updateRr));
  document.getElementById('calcRrBtn')?.addEventListener('click', (e)=>{ e.preventDefault(); updateRr(); });

  // Position Size
  document.getElementById('calcPsBtn')?.addEventListener('click', (e)=>{
    e.preventDefault();
    const bal = parseNumber(document.getElementById('psBalance')?.value);
    const pct = parseNumber(document.getElementById('psRiskPct')?.value);
    const entry = parseNumber(document.getElementById('psEntry')?.value);
    const stop = parseNumber(document.getElementById('psStop')?.value);
    const out = calculatePositionSize({accountBalance: bal, riskPercent: pct, entryPrice: entry, stopLoss: stop});
    const el = document.getElementById('psResult');
    if (el) el.innerHTML = `Position Size: <strong>${out.positionSize}</strong><br/>Risk Amount: ${formatCurrency(out.riskAmount)}<br/>Risk/Unit: ${formatCurrency(out.riskPerUnit)}`;
  });

  // Brokerage Compare
  document.getElementById('calcBcBtn')?.addEventListener('click', (e)=>{
    e.preventDefault();
    const tv = parseNumber(document.getElementById('bcTradeValue')?.value);
    const a = parseNumber(document.getElementById('bcA')?.value);
    const b = parseNumber(document.getElementById('bcB')?.value);
    const c = parseNumber(document.getElementById('bcC')?.value);
    const results = compareBrokerages([{name:'Broker A', rate:a},{name:'Broker B', rate:b},{name:'Broker C', rate:c}], tv);
    const el = document.getElementById('bcResult');
    if (el) el.innerHTML = '<ul>' + results.map(r=>`<li>${r.name}: ${formatCurrency(r.fees)} (${r.rate}%)</li>`).join('') + '</ul>';
  });

  // Journal
  document.getElementById('addJournalBtn')?.addEventListener('click', (e)=>{
    e.preventDefault();
    const input = document.getElementById('journalNoteInput');
    if (!input || !input.value.trim()) return;
    addJournalEntry(input.value.trim());
    input.value = '';
    renderJournal();
  });
  renderJournal();

  // Watchlist
  document.getElementById('addWatchBtn')?.addEventListener('click', (e)=>{
    e.preventDefault();
    const input = document.getElementById('watchSymbolInput');
    if (!input || !input.value.trim()) return;
    addWatch(input.value.trim());
    input.value = '';
    renderWatchlistUI();
  });
  renderWatchlistUI();
}

// Initialize tools UI after DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  try { wireTools(); } catch (e) { /* ignore during early load */ }
});

// Also attempt to wire tools immediately (script is module-loaded late)
try { wireTools(); } catch (e) {}

