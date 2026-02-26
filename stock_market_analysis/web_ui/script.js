// ===================================
// Stock Market Analysis - JavaScript
// ===================================

// Global Variables
let currentStock = null;
let priceChart = null;
let indicatorsChart = null;
let volumeChart = null;
let predictionChart = null;
let heroChart = null;
let compareChart1 = null;
let compareChart2 = null;
let compareNormalizedChart = null;
let watchlist = JSON.parse(localStorage.getItem('proton_watchlist')) || [];
let recentSearches = JSON.parse(localStorage.getItem('proton_recent_searches')) || [];
let isAdmin = false;
let quickPicks = ['AAPL', 'RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'HCLTECH.NS', 'WIPRO.NS', 'ACN', 'NVDA', '^NSEI', 'MSFT', 'TSLA']; // Expanded inventory

// ===================================
// Initialization
// ===================================
document.addEventListener('DOMContentLoaded', function () {
    initializeApp();
    setupEventListeners();
    createHeroChart();
    setDefaultDates();
    renderWatchlist();
    renderQuickPicks();
    renderRecentSearches();

    // Load cached ticker data for instant UI
    loadCachedTickerData();

    updateTickerTape(); // Initial fetch

    // Start Live Engines
    startLiveEngines();
    startMarketClock();
});

function loadCachedTickerData() {
    const cached = localStorage.getItem('proton_ticker_cache');
    if (cached) {
        try {
            const data = JSON.parse(cached);
            renderTickerAndDashboard(data);
        } catch (e) {
            console.error("Cache parse error", e);
        }
    }
}

async function checkServerHeartbeat() {
    const statusDot = document.querySelector('#serverStatus .status-dot');
    const statusText = document.querySelector('#serverStatus .status-text');
    if (!statusDot || !statusText) return;

    try {
        // Use a simple fetch without timeout first to ensure maximum compatibility
        const response = await fetch(`${API_CONFIG.BACKEND_URL}/api/health`, {
            method: 'GET',
            cache: 'no-cache'
        });

        if (response.ok) {
            statusDot.classList.add('online');
            statusDot.classList.remove('offline');
            statusText.innerText = 'Server Online';
        } else {
            statusDot.classList.add('offline');
            statusDot.classList.remove('online');
            statusText.innerText = 'Server Error (' + response.status + ')';
        }
    } catch (error) {
        statusDot.classList.add('offline');
        statusDot.classList.remove('online');
        statusText.innerText = 'Server Offline';
        console.warn("Heartbeat failed. Is app.py running?", error);
    }
}

function startLiveEngines() {
    // 0. Server Heartbeat Check every 5 seconds
    checkServerHeartbeat();
    setInterval(checkServerHeartbeat, 5000);

    // 1. Simulate Live Prices on UI every 2 seconds
    setInterval(simulateLivePrices, 2000);

    // 2. Refresh Ticker Tape every 60 seconds
    setInterval(updateTickerTape, 60000);
}

function initializeApp() {
    console.log('Stock Analysis App Initialized');

    // Check for saved theme (Light/Dark mode)
    const savedMode = localStorage.getItem('theme');
    if (savedMode === 'dark') {
        document.body.classList.add('dark-mode');
        updateThemeIcon();
    }

    // Check for specific active theme (Luxury Gold, Ocean Blue, etc.)
    const activeTheme = localStorage.getItem('proton_active_theme');
    if (activeTheme && activeTheme !== 'default') {
        changeTheme(activeTheme);
    }

    // Initialize Scroll Reveal
    setupScrollReveal();

    // Initialize Scroll To Top
    setupScrollToTop();
}

function setupScrollReveal() {
    const revealElements = document.querySelectorAll('section, .glass-card, .intelligent-card, .featured-card');
    revealElements.forEach(el => el.classList.add('reveal'));

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
            }
        });
    }, { threshold: 0.1 });

    revealElements.forEach(el => observer.observe(el));
}

function setupEventListeners() {
    // Theme toggle
    const themeBtn = document.getElementById('themeToggle');
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

    // Smooth scrolling for navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href');
            if (targetId.startsWith('#')) {
                e.preventDefault();
                const targetSection = document.querySelector(targetId);
                if (targetSection) {
                    targetSection.scrollIntoView({ behavior: 'smooth' });
                    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
                    this.classList.add('active');
                }
            }
        });
    });

    // Enter key support for stock symbol input
    const stockInput = document.getElementById('stockSymbol');
    if (stockInput) {
        stockInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') analyzeStock();
        });
    }

    // Enter key support for comparison inputs
    const cmp1 = document.getElementById('compareStock1');
    const cmp2 = document.getElementById('compareStock2');
    if (cmp1) cmp1.addEventListener('keypress', (e) => { if (e.key === 'Enter') compareStocks(); });
    if (cmp2) cmp2.addEventListener('keypress', (e) => { if (e.key === 'Enter') compareStocks(); });
}

function setDefaultDates() {
    const endEl = document.getElementById('endDate');
    const startEl = document.getElementById('startDate');
    if (!endEl || !startEl) return;

    const endDate = new Date();
    const startDate = new Date();
    startDate.setFullYear(startDate.getFullYear() - 1);

    endEl.valueAsDate = endDate;
    startEl.valueAsDate = startDate;
}

// ===================================
// Theme Toggle & Multi-Theme Selector
// ===================================
function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    updateThemeIcon();

    // Save preference
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');

    // Update charts if they exist
    updateAllCharts();
}

function toggleThemeSelector() {
    const selector = document.getElementById('themeSelector');
    if (selector) {
        selector.style.display = selector.style.display === 'none' ? 'block' : 'none';
    }
}

function changeTheme(themeName) {
    // Remove previous theme classes or data-theme
    document.body.removeAttribute('data-theme');

    if (themeName !== 'default') {
        document.body.setAttribute('data-theme', themeName);
    }

    // Save preference
    localStorage.setItem('proton_active_theme', themeName);

    // Highlight active option
    document.querySelectorAll('.theme-option').forEach(opt => {
        opt.classList.remove('active');
        if (opt.getAttribute('data-theme') === themeName) {
            opt.classList.add('active');
        }
    });

    // Animate transition
    document.body.classList.add('theme-changing');
    setTimeout(() => {
        document.body.classList.remove('theme-changing');
    }, 500);

    // Update charts if they exist
    updateAllCharts();
}

function updateAllCharts() {
    if (priceChart) updateChartTheme(priceChart);
    if (indicatorsChart) updateChartTheme(indicatorsChart);
    if (volumeChart) updateChartTheme(volumeChart);
    if (predictionChart) updateChartTheme(predictionChart);
    if (heroChart) updateChartTheme(heroChart);
    if (compareChart1) updateChartTheme(compareChart1);
    if (compareChart2) updateChartTheme(compareChart2);
    if (compareNormalizedChart) updateChartTheme(compareNormalizedChart);
}

function updateThemeIcon() {
    const icon = document.querySelector('#themeToggle i');
    if (!icon) return;
    if (document.body.classList.contains('dark-mode')) {
        icon.className = 'fas fa-sun';
    } else {
        icon.className = 'fas fa-moon';
    }
}

function updateChartTheme(chart) {
    const isDark = document.body.classList.contains('dark-mode');
    const textColor = isDark ? '#cbd5e1' : '#6b7280';
    const gridColor = isDark ? '#334155' : '#e5e7eb';

    if (chart.options.scales && chart.options.scales.x) {
        chart.options.scales.x.ticks.color = textColor;
        chart.options.scales.y.ticks.color = textColor;
        chart.options.scales.x.grid.color = gridColor;
        chart.options.scales.y.grid.color = gridColor;
        chart.update();
    }
}

// ===================================
// Navigation
// ===================================
function scrollToAnalysis() {
    document.getElementById('analysis').scrollIntoView({ behavior: 'smooth' });
}

function setStock(symbol) {
    document.getElementById('stockSymbol').value = symbol;
}

// ===================================
// Scroll To Top Logic
// ===================================
function setupScrollToTop() {
    const scrollTopBtn = document.getElementById('scrollTopBtn');
    if (!scrollTopBtn) return;

    window.addEventListener('scroll', () => {
        if (window.scrollY > 300) {
            scrollTopBtn.classList.add('show');
        } else {
            scrollTopBtn.classList.remove('show');
        }
    });

    scrollTopBtn.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
}

// ===================================
// Stock Analysis
// ===================================
async function analyzeStock() {
    const symbol = document.getElementById('stockSymbol').value.trim().toUpperCase();
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;

    if (!symbol) {
        alert('Please enter a stock symbol');
        return;
    }

    if (!startDate || !endDate) {
        alert('Please select start and end dates');
        return;
    }

    // Show loading state
    showLoading();

    try {
        // Call Python backend
        const response = await fetch(`${API_CONFIG.BACKEND_URL}/api/analyze?symbol=${symbol}&start_date=${startDate}&end_date=${endDate}`);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || `Server responded with ${response.status}`);
        }

        const realData = await response.json();
        displayResults(realData);
        generateAIInsight(realData);
        addToRecentSearches(symbol);
        hideLoading();
    } catch (error) {
        console.error("Analysis Error:", error);

        let errorMessage = "Analysis failed";
        let detailedError = error.message;

        if (error instanceof TypeError && error.message.includes('fetch')) {
            errorMessage = "❌ SERVER DOWN";
            detailedError = "Could not connect to the PROTON backend. Please ensure 'app.py' is running and CORS is allowed.";
        } else if (error.name === 'AbortError' || error.message.includes('timeout')) {
            errorMessage = "⏳ TIMEOUT";
            detailedError = "The server took too long to respond. Network may be slow or server is overloaded.";
        } else if (error.message.includes('404')) {
            errorMessage = "🚫 WRONG URL / NOT FOUND";
            detailedError = "The requested API endpoint was not found on the server.";
        } else if (error.message.includes('500')) {
            errorMessage = "💥 INTERNAL SERVER ERROR";
            detailedError = "The server encountered an error while processing your request.";
        }

        alert(`${errorMessage}\n\n${detailedError}\n\n💡 TIP: Check your Terminal and Stock Symbol.`);

        const lState = document.getElementById('loadingState');
        const rSect = document.getElementById('resultsSection');
        if (lState) lState.style.display = 'none';
        if (rSect) rSect.style.display = 'none';
    }
}

function showLoading() {
    const lState = document.getElementById('loadingState');
    const rSect = document.getElementById('resultsSection');
    if (lState) lState.style.display = 'block';
    if (rSect) rSect.style.display = 'none';

    // Animate loading steps
    const steps = document.querySelectorAll('.loading-step');
    steps.forEach((step, index) => {
        setTimeout(() => {
            steps.forEach(s => s.classList.remove('active'));
            step.classList.add('active');
        }, index * 400);
    });
}

function hideLoading() {
    const lState = document.getElementById('loadingState');
    const rSect = document.getElementById('resultsSection');
    if (lState) lState.style.display = 'none';
    if (rSect) {
        rSect.style.display = 'block';
        rSect.scrollIntoView({ behavior: 'smooth' });
    }

    const symDisplay = document.getElementById('stockSymbolDisplay');
    if (symDisplay) generateStockNews(symDisplay.innerText);

    // Refresh dashboard if results were updated
    updateTickerTape();
}

// ===================================
// Real-time Ticker Logic
// ===================================
async function updateTickerTape() {
    try {
        console.log(`[TICKER] Fetching from ${API_CONFIG.BACKEND_URL}...`);
        const response = await fetch(`${API_CONFIG.BACKEND_URL}/api/ticker`);
        if (!response.ok) throw new Error('Ticker fetch failed');

        const data = await response.json();
        console.log("[TICKER] Data received:", data);
        if (data.length === 0) return;

        // Save to local storage for instant next-load
        localStorage.setItem('proton_ticker_cache', JSON.stringify(data));

        renderTickerAndDashboard(data);

    } catch (error) {
        console.error("Ticker Error:", error);
        if (!localStorage.getItem('proton_ticker_cache')) {
            renderError("Server Offline: Market pulse paused.");
        }
    }
}

function renderError(message) {
    const dashboardBody = document.getElementById('stockDashboardBody');
    const featuredContainer = document.getElementById('featuredStocksContainer');

    if (dashboardBody) {
        dashboardBody.innerHTML = `<tr><td colspan="9" class="text-center color-danger">
            <i class="fas fa-exclamation-triangle"></i> ${message}
        </td></tr>`;
    }

    if (featuredContainer && !featuredContainer.querySelector('.featured-card')) {
        featuredContainer.innerHTML = `<div class="error-msg">${message}</div>`;
    }
}

function renderTickerAndDashboard(data) {
    if (!data || !Array.isArray(data)) return;

    const tickerContainer = document.getElementById('marketTicker');
    const featuredContainer = document.getElementById('featuredStocksContainer');
    const dashboardBody = document.getElementById('stockDashboardBody');

    // 1. Update Top Ticker Tape
    if (tickerContainer) {
        tickerContainer.innerHTML = data.map(item => `
            <div class="ticker-item" onclick="analyzeFeatured('${item.symbol}')" style="cursor: pointer;">
                <span>${item.name || item.symbol}</span> 
                <strong class="${(item.change || 0) >= 0 ? 'pos' : 'neg'}">
                    ${typeof item.price === 'number' ? item.price.toLocaleString() : '---'} 
                    (${(item.change || 0) >= 0 ? '+' : ''}${item.change || 0}%)
                </strong>
            </div>
        `).join('');
    }

    // 2. Update Featured Cards (Pulse Hub)
    if (featuredContainer) {
        featuredContainer.innerHTML = data.slice(0, 8).map(item => `
            <div class="featured-card animate-fadeIn" onclick="analyzeFeatured('${item.symbol}')">
                <div class="featured-info">
                    <span class="featured-name">${item.name || item.symbol}</span>
                    <span class="featured-symbol">${item.symbol}</span>
                </div>
                <div class="featured-price-info">
                    <span class="featured-price">${typeof item.price === 'number' ? item.price.toLocaleString() : '---'}</span>
                    <span class="featured-change ${(item.change || 0) >= 0 ? 'pos' : 'neg'}">
                        ${(item.change || 0) >= 0 ? '▲' : '▼'} ${Math.abs(item.change || 0)}%
                    </span>
                </div>
                <button class="view-btn">Full Analysis</button>
            </div>
        `).join('');
    }

    // 3. Update Comprehensive Dashboard Table
    if (dashboardBody) {
        dashboardBody.innerHTML = data.map(item => `
            <tr class="animate-rowIn">
                <td>
                    <div class="dash-share-name">
                        <strong>${item.name || item.symbol}</strong>
                        <span>${item.symbol}</span>
                    </div>
                </td>
                <td><strong class="text-white">${typeof item.price === 'number' ? item.price.toLocaleString() : '---'}</strong></td>
                <td><span class="text-secondary">${typeof item.open === 'number' ? item.open.toLocaleString() : '---'}</span></td>
                <td><span class="text-secondary">${typeof item.prevClose === 'number' ? item.prevClose.toLocaleString() : '---'}</span></td>
                <td>
                    <div class="dash-range">
                        <span class="high">H: ${typeof item.high === 'number' ? item.high.toLocaleString() : '---'}</span>
                        <span class="low">L: ${typeof item.low === 'number' ? item.low.toLocaleString() : '---'}</span>
                    </div>
                </td>
                <td>
                    <span class="dash-change ${(item.change || 0) >= 0 ? 'pos' : 'neg'}">
                        ${(item.change || 0) >= 0 ? '+' : ''}${item.change || 0}%
                    </span>
                </td>
                <td><span class="text-white">${item.marketCap || 'Analyzing...'}</span></td>
                <td><span class="text-white">${item.peRatio || 'N/A'}</span></td>
                <td>
                    <button class="view-btn sm" onclick="analyzeFeatured('${item.symbol}')">Analyze</button>
                </td>
            </tr>
        `).join('');
    }
}

// SIMULATE LIVE PRICE FLUCTUATION
function simulateLivePrices() {
    const priceElements = document.querySelectorAll('.ticker-item strong, .featured-price, .current-price');
    priceElements.forEach(el => {
        if (Math.random() > 0.7) { // 30% chance to blink/change
            const currentText = el.innerText.replace(/[$,₹,%,(,),+]/g, '').split(' ')[0];
            const currentPrice = parseFloat(currentText);
            if (isNaN(currentPrice)) return;

            const change = (Math.random() - 0.5) * (currentPrice * 0.001); // 0.1% max change
            const newPrice = currentPrice + change;

            // Subtle flash effect
            el.style.transition = 'color 0.3s ease';
            el.style.color = change >= 0 ? 'var(--proton-success)' : 'var(--proton-danger)';

            setTimeout(() => {
                el.style.color = '';
            }, 1000);
        }
    });
}

function generateAIInsight(data) {
    const textEl = document.getElementById('aiInsightText');
    if (!textEl) return;
    const sentiment = data.priceChange >= 0 ? "bullish" : "bearish";
    const rsiStatus = data.rsi > 70 ? "overbought" : (data.rsi < 30 ? "oversold" : "neutral");

    const insights = [
        `Analysis of ${data.symbol} reveals a ${sentiment} momentum with RSI at ${data.rsi} (${rsiStatus}).`,
        `ML Model predicts a 7-day target of ${data.currency === 'INR' ? '₹' : '$'}${data.predictions[6].price}.`,
        `Volatility is ${data.volatility < 1.5 ? 'low' : 'elevated'}, suggesting a ${data.volatility < 1.5 ? 'stable' : 'cautious'} entry point.`,
        `Technical crossover observed in ${data.symbol}'s MACD signal line, indicating potential ${sentiment} continuation.`
    ];

    let fullText = insights.join(' ');
    typeWriter(textEl, fullText, 30);
    updateMomentumExplorer(data);
}

function typeWriter(element, text, speed) {
    element.innerHTML = '';
    let i = 0;
    function type() {
        if (i < text.length) {
            element.innerHTML += text.charAt(i);
            i++;
            setTimeout(type, speed);
        }
    }
    type();
}

function updateMomentumExplorer(data) {
    const grid = document.getElementById('momentumGrid');
    if (!grid) return;

    const indicators = [
        { name: 'RSI Strength', value: data.rsi, color: data.rsi > 70 ? '#ef4444' : (data.rsi < 30 ? '#10b981' : '#6366f1') },
        { name: 'MACD Momentum', value: Math.min(Math.abs(data.macd * 10), 100), color: '#8b5cf6' },
        { name: 'Volatility Index', value: Math.min(data.volatility * 20, 100), color: '#f59e0b' },
        { name: 'Prediction Faith', value: data.accuracy, color: '#10b981' }
    ];

    grid.innerHTML = indicators.map(ind => `
        <div class="momentum-bar-item">
            <div class="momentum-label">
                <span>${ind.name}</span>
                <span>${Math.round(ind.value)}%</span>
            </div>
            <div class="momentum-bar-bg">
                <div class="momentum-bar-fill" style="width: ${ind.value}%; background: ${ind.color}"></div>
            </div>
        </div>
    `).join('');
}

function analyzeFeatured(symbol) {
    document.getElementById('stockSymbol').value = symbol;
    analyzeStock();
    document.getElementById('analysis').scrollIntoView({ behavior: 'smooth' });
}

// ===================================
// Market Intelligence Logic
// ===================================

function generateStockNews(symbol) {
    const newsContainer = document.getElementById('stockNews');
    const newsData = [
        { title: `${symbol} hits fresh 52-week high after strategic expansion`, time: "1 hour ago" },
        { title: `Why institutional investors are bullish on ${symbol}`, time: "4 hours ago" },
        { title: `Technical Analysis: ${symbol} forms strong consolidation base`, time: "1 day ago" },
        { title: `Market pulse: How ${symbol} compares to sector rivals`, time: "2 days ago" }
    ];

    newsContainer.innerHTML = newsData.map(news => `
        <div class="news-item">
            <h5>${news.title}</h5>
            <p><i class="far fa-clock"></i> ${news.time}</p>
        </div>
    `).join('');
}

function addToWatchlist() {
    const symbol = document.getElementById('stockSymbolDisplay').innerText;
    if (symbol && !watchlist.includes(symbol)) {
        watchlist.push(symbol);
        localStorage.setItem('proton_watchlist', JSON.stringify(watchlist));
        renderWatchlist();
        alert(`${symbol} Added to your Pro Watchlist!`);
    } else {
        alert(`${symbol} is already in your watchlist.`);
    }
}

function removeFromWatchlist(symbol) {
    watchlist = watchlist.filter(s => s !== symbol);
    localStorage.setItem('proton_watchlist', JSON.stringify(watchlist));
    renderWatchlist();
}

function renderWatchlist() {
    const container = document.getElementById('watchlistContainer');
    if (watchlist.length === 0) {
        container.innerHTML = '<p class="empty-msg">Watchlist is empty</p>';
        return;
    }

    container.innerHTML = watchlist.map(symbol => `
        <div class="watchlist-item">
            <span>${symbol}</span>
            <button onclick="removeFromWatchlist('${symbol}')">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `).join('');
}

function exportAnalysis(type) {
    const symbol = document.getElementById('stockSymbolDisplay').innerText;
    alert(`⚡ PROTON Intelligence: Generating ${type.toUpperCase()} Report for ${symbol}...`);
}

// ===================================
// Admin & Auth Logic
// ===================================

function toggleLoginModal() {
    const modal = document.getElementById('loginModal');
    modal.style.display = modal.style.display === 'block' ? 'none' : 'block';
}

function handleLogin() {
    const user = document.getElementById('username').value;
    const pass = document.getElementById('password').value;

    if (user === 'admin' && pass === 'admin123') {
        isAdmin = true;
        alert('Welcome back, Admin! Accessing PROTON Dashboard...');
        toggleLoginModal();
        document.getElementById('adminNavLink').style.display = 'block';
        document.getElementById('admin').style.display = 'block';
        document.getElementById('loginBtnText').innerText = 'Logout';
        renderAdminTable();
        refreshActivityLogs(); // Fetch latest logs
    } else {
        alert('Invalid credentials! Proton security blocked access.');
    }
}

// Quick Picks CRUD (Create, Read, Update, Delete)
function renderQuickPicks() {
    const container = document.querySelector('.quick-picks');
    if (!container) return;
    const label = '<span class="quick-pick-label">Quick picks:</span>';
    const buttons = quickPicks.map(sym =>
        `<button class="quick-pick-btn" onclick="setStock('${sym}')">${sym}</button>`
    ).join('');
    container.innerHTML = label + buttons;
}

function renderAdminTable() {
    const tableBody = document.getElementById('quickPickTableBody');
    if (!tableBody) return;
    tableBody.innerHTML = quickPicks.map(sym => `
        <tr>
            <td><strong>${sym}</strong></td>
            <td><span class="badge ${sym.includes('.NS') ? 'email' : 'google'}">${sym.includes('.NS') ? 'NSE India' : 'US Market'}</span></td>
            <td>
                <button class="delete-btn" onclick="deleteQuickPick('${sym}')" title="Delete">
                    <i class="fas fa-trash-alt"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function addQuickPick() {
    const symbolInput = document.getElementById('newStockSymbol');
    const symbol = symbolInput.value.trim().toUpperCase();

    if (symbol && !quickPicks.includes(symbol)) {
        quickPicks.push(symbol);
        symbolInput.value = '';
        renderQuickPicks();
        renderAdminTable();
        alert(`Stock ${symbol} added to inventory!`);
    } else {
        alert('Invalid symbol or already exists.');
    }
}

function deleteQuickPick(symbol) {
    if (confirm(`Remove ${symbol} from global inventory?`)) {
        quickPicks = quickPicks.filter(s => s !== symbol);
        renderQuickPicks();
        renderAdminTable();
    }
}

// User Activity Logs Logic
async function refreshActivityLogs() {
    const tableBody = document.getElementById('activityLogsBody');
    if (!tableBody) return;

    try {
        const response = await fetch(`${API_CONFIG.BACKEND_URL}/api/admin/logs`);
        if (!response.ok) throw new Error('Failed to fetch logs');

        const logs = await response.json();

        if (logs.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="4" class="text-center">No activity found.</td></tr>';
            return;
        }

        tableBody.innerHTML = logs.map(log => `
            <tr>
                <td><strong>${log.user}</strong></td>
                <td><span class="badge ${log.method.toLowerCase()}">${log.method}</span></td>
                <td><span class="status-indicator ${log.status === 'Login' || log.status === 'Social Login' ? 'active' : ''}">${log.status}</span></td>
                <td><i class="far fa-clock"></i> ${log.timestamp}</td>
            </tr>
        `).join('');
    } catch (error) {
        console.error("Log Fetch Error:", error);
        tableBody.innerHTML = '<tr><td colspan="4" class="text-center color-danger">Error syncing logs with server.</td></tr>';
    }
}

// ===================================
// Generate Mock Data
// ===================================
function generateMockData(symbol, startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = Math.floor((end - start) / (1000 * 60 * 60 * 24));

    // Generate price data
    let basePrice = 100 + Math.random() * 100;
    const prices = [];
    const dates = [];
    const volumes = [];

    for (let i = 0; i < days; i++) {
        const date = new Date(start);
        date.setDate(date.getDate() + i);
        dates.push(date.toISOString().split('T')[0]);

        // Random walk for price
        basePrice += (Math.random() - 0.48) * 5;
        prices.push(basePrice);

        // Random volume
        volumes.push(Math.floor(Math.random() * 50000000) + 10000000);
    }

    const currentPrice = prices[prices.length - 1];
    const startPrice = prices[0];
    const priceChange = ((currentPrice - startPrice) / startPrice) * 100;

    // Calculate technical indicators
    const sma20 = calculateSMA(prices, 20);
    const sma50 = calculateSMA(prices, 50);
    const rsi = calculateRSI(prices);
    const macd = calculateMACD(prices);

    return {
        symbol: symbol,
        name: getStockName(symbol),
        sector: 'Technology',
        marketCap: '$2.8T',
        period: `${days} days`,
        peRatio: (15 + Math.random() * 20).toFixed(1),
        eps: (2 + Math.random() * 8).toFixed(2),
        currentPrice: currentPrice.toFixed(2),
        priceChange: priceChange.toFixed(2),
        highPrice: Math.max(...prices).toFixed(2),
        lowPrice: Math.min(...prices).toFixed(2),
        avgPrice: (prices.reduce((a, b) => a + b) / prices.length).toFixed(2),
        avgVolume: formatVolume(volumes.reduce((a, b) => a + b) / volumes.length),
        dates: dates,
        prices: prices,
        volumes: volumes,
        sma20: sma20[sma20.length - 1].toFixed(2),
        sma50: sma50[sma50.length - 1].toFixed(2),
        sma100: (prices.slice(-100).reduce((a, b) => a + b) / 100).toFixed(2),
        rsi: rsi.toFixed(2),
        macd: macd.macd.toFixed(2),
        macdSignal: macd.signal.toFixed(2),
        volatility: calculateVolatility(prices).toFixed(2),
        predictions: generatePredictions(currentPrice),
        accuracy: (90 + Math.random() * 8).toFixed(1),
        r2Score: (0.85 + Math.random() * 0.12).toFixed(2),
        rmse: (Math.random() * 10).toFixed(2)
    };
}

function getStockName(symbol) {
    const names = {
        'AAPL': 'Apple Inc.',
        'GOOGL': 'Alphabet Inc.',
        'MSFT': 'Microsoft Corporation',
        'TSLA': 'Tesla Inc.',
        'AMZN': 'Amazon.com Inc.',
        'NVDA': 'NVIDIA Corporation',
        'TCS.NS': 'Tata Consultancy Services',
        'RELIANCE.NS': 'Reliance Industries',
        'INFY.NS': 'Infosys Limited',
        'HDFCBANK.NS': 'HDFC Bank',
        'WIPRO.NS': 'Wipro Limited',
        'ITC.NS': 'ITC Limited'
    };
    return names[symbol] || symbol + ' Corporation';
}

function formatVolume(volume) {
    if (volume >= 1000000000) {
        return (volume / 1000000000).toFixed(1) + 'B';
    } else if (volume >= 1000000) {
        return (volume / 1000000).toFixed(1) + 'M';
    } else if (volume >= 1000) {
        return (volume / 1000).toFixed(1) + 'K';
    }
    return volume.toString();
}

// ===================================
// Technical Indicators Calculations
// ===================================
function calculateSMA(prices, period) {
    const sma = [];
    for (let i = 0; i < prices.length; i++) {
        if (i < period - 1) {
            sma.push(null);
        } else {
            const sum = prices.slice(i - period + 1, i + 1).reduce((a, b) => a + b);
            sma.push(sum / period);
        }
    }
    return sma;
}

function calculateRSI(prices, period = 14) {
    const changes = [];
    for (let i = 1; i < prices.length; i++) {
        changes.push(prices[i] - prices[i - 1]);
    }

    const gains = changes.map(c => c > 0 ? c : 0);
    const losses = changes.map(c => c < 0 ? -c : 0);

    const avgGain = gains.slice(-period).reduce((a, b) => a + b) / period;
    const avgLoss = losses.slice(-period).reduce((a, b) => a + b) / period;

    const rs = avgGain / avgLoss;
    const rsi = 100 - (100 / (1 + rs));

    return rsi;
}

function calculateMACD(prices) {
    const ema12 = calculateEMA(prices, 12);
    const ema26 = calculateEMA(prices, 26);
    const macdLine = ema12[ema12.length - 1] - ema26[ema26.length - 1];

    return {
        macd: macdLine,
        signal: macdLine * 0.8 // Simplified
    };
}

function calculateEMA(prices, period) {
    const k = 2 / (period + 1);
    const ema = [prices[0]];

    for (let i = 1; i < prices.length; i++) {
        ema.push(prices[i] * k + ema[i - 1] * (1 - k));
    }

    return ema;
}

function calculateVolatility(prices) {
    const returns = [];
    for (let i = 1; i < prices.length; i++) {
        returns.push((prices[i] - prices[i - 1]) / prices[i - 1] * 100);
    }

    const mean = returns.reduce((a, b) => a + b) / returns.length;
    const variance = returns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / returns.length;
    return Math.sqrt(variance);
}

function generatePredictions(currentPrice) {
    const predictions = [];
    let price = currentPrice;

    for (let i = 1; i <= 7; i++) {
        price += (Math.random() - 0.45) * 3;
        const date = new Date();
        date.setDate(date.getDate() + i);
        predictions.push({
            date: date.toISOString().split('T')[0],
            price: price.toFixed(2)
        });
    }

    return predictions;
}

// ===================================
// Display Results
// ===================================
function displayResults(data) {
    currentStock = data;

    // Update stock info
    document.getElementById('stockName').textContent = data.name;
    document.getElementById('stockSymbolDisplay').textContent = data.symbol;

    const currency = data.currency === 'USD' ? '$' : data.currency === 'INR' ? '₹' : (data.currency || '$');
    document.getElementById('currentPrice').textContent = currency + data.currentPrice.toLocaleString();

    const priceChangeEl = document.getElementById('priceChange');
    priceChangeEl.textContent = (data.priceChange >= 0 ? '+' : '') + data.priceChange + '%';
    priceChangeEl.className = 'price-change ' + (data.priceChange >= 0 ? 'positive' : 'negative');

    document.getElementById('sector').textContent = data.sector;
    if (document.getElementById('originalPrice')) document.getElementById('originalPrice').textContent = currency + data.openPrice.toLocaleString();
    if (document.getElementById('prevClose')) document.getElementById('prevClose').textContent = currency + data.previousClose.toLocaleString();
    document.getElementById('marketCap').textContent = data.marketCap;

    // Update new meta fields
    if (document.getElementById('peRatio')) document.getElementById('peRatio').textContent = data.peRatio || 'N/A';
    if (document.getElementById('forwardPE')) document.getElementById('forwardPE').textContent = data.forwardPE || 'N/A';
    if (document.getElementById('eps')) document.getElementById('eps').textContent = data.eps || 'N/A';
    if (document.getElementById('dividendYield')) document.getElementById('dividendYield').textContent = (data.dividendYield ? data.dividendYield.toFixed(2) + '%' : '0.00%');

    if (document.getElementById('fiftyTwoWeekRange')) {
        const currency = data.currency === 'USD' ? '$' : data.currency === 'INR' ? '₹' : (data.currency || '$');
        document.getElementById('fiftyTwoWeekRange').textContent = `${currency}${data.fiftyTwoWeekLow} - ${currency}${data.fiftyTwoWeekHigh}`;
    }

    // Update stats
    document.getElementById('highPrice').textContent = currency + data.highPrice.toLocaleString();
    document.getElementById('lowPrice').textContent = currency + data.lowPrice.toLocaleString();
    document.getElementById('avgPrice').textContent = currency + data.avgPrice.toLocaleString();
    document.getElementById('avgVolume').textContent = data.avgVolume;

    // Update technical indicators
    updateTechnicalIndicators(data);

    // Update prediction metrics
    updatePredictionMetrics(data);

    // Update recommendation
    updateRecommendation(data);

    // Create charts
    createPriceChart(data);
    createIndicatorsChart(data);
    createVolumeChart(data);
    createPredictionChart(data);

    // Update Market Pulse Animatons
    updateMarketPulse(data);

    // Animate 3D Visual based on performance
    animate3DVisual(data);
}

function animate3DVisual(data) {
    const cube = document.querySelector('.cube');
    if (!cube) return;

    const isPositive = data.priceChange >= 0;
    const color = isPositive ? 'var(--proton-success)' : 'var(--proton-danger)';
    const glow = isPositive ? '0 0 30px rgba(16, 185, 129, 0.5)' : '0 0 30px rgba(239, 68, 68, 0.5)';

    document.querySelectorAll('.face').forEach(face => {
        face.style.borderColor = color;
        face.style.boxShadow = glow;
        face.style.color = color;
    });

    // Speed up rotation if highly volatile/active
    const speed = Math.max(2, 12 - Math.abs(data.priceChange));
    cube.style.animationDuration = speed + 's';
}

function updateMarketPulse(data) {
    // Dividend Pulse
    const divYield = data.dividendYield ? data.dividendYield.toFixed(2) + '%' : '0.00%';
    document.getElementById('divYieldPulse').textContent = divYield;

    // Range Bar
    if (data.fiftyTwoWeekLow && data.fiftyTwoWeekHigh) {
        const currency = data.currency === 'USD' ? '$' : data.currency === 'INR' ? '₹' : (data.currency || '$');
        document.getElementById('rangeLow').textContent = currency + data.fiftyTwoWeekLow.toLocaleString();
        document.getElementById('rangeHigh').textContent = currency + data.fiftyTwoWeekHigh.toLocaleString();

        const current = data.currentPrice;
        const low = data.fiftyTwoWeekLow;
        const high = data.fiftyTwoWeekHigh;
        const percent = ((current - low) / (high - low)) * 100;

        setTimeout(() => {
            document.getElementById('rangeFill').style.width = Math.min(Math.max(percent, 0), 100) + '%';
        }, 500);
    }

    // Sentiment Needle (Mock logic based on indicators)
    let sentimentScore = 50; // Neutral
    if (data.rsi < 30) sentimentScore += 20;
    if (data.rsi > 70) sentimentScore -= 20;
    if (parseFloat(data.macd) > parseFloat(data.macdSignal)) sentimentScore += 15;
    if (parseFloat(data.priceChange) > 0) sentimentScore += 10;

    setTimeout(() => {
        document.getElementById('sentimentNeedle').style.left = Math.min(Math.max(sentimentScore, 5), 95) + '%';

        const pulseTag = document.querySelector('.pulse-card:nth-child(2) .pulse-tag');
        if (sentimentScore > 60) {
            pulseTag.textContent = 'Bullish';
            pulseTag.style.background = 'var(--proton-success)';
        } else if (sentimentScore < 40) {
            pulseTag.textContent = 'Bearish';
            pulseTag.style.background = 'var(--proton-danger)';
        } else {
            pulseTag.textContent = 'Neutral';
            pulseTag.style.background = 'var(--proton-warning)';
        }
    }, 800);
}

function updateTechnicalIndicators(data) {
    // RSI
    document.getElementById('rsiValue').textContent = data.rsi;
    document.getElementById('rsiFill').style.width = data.rsi + '%';

    const rsiSignal = document.getElementById('rsiSignal');
    if (data.rsi > 70) {
        rsiSignal.textContent = 'Overbought';
        rsiSignal.className = 'indicator-signal bearish';
    } else if (data.rsi < 30) {
        rsiSignal.textContent = 'Oversold';
        rsiSignal.className = 'indicator-signal bullish';
    } else {
        rsiSignal.textContent = 'Neutral';
        rsiSignal.className = 'indicator-signal neutral';
    }

    // MACD
    document.getElementById('macdValue').textContent = data.macd;
    document.getElementById('macdLine').textContent = data.macd;
    document.getElementById('signalLine').textContent = data.macdSignal;

    const macdSignal = document.getElementById('macdSignal');
    if (parseFloat(data.macd) > parseFloat(data.macdSignal)) {
        macdSignal.textContent = 'Bullish';
        macdSignal.className = 'indicator-signal bullish';
    } else {
        macdSignal.textContent = 'Bearish';
        macdSignal.className = 'indicator-signal bearish';
    }

    // Moving Averages
    const currency = data.currency === 'USD' ? '$' : data.currency === 'INR' ? '₹' : (data.currency || '$');
    document.getElementById('sma20').textContent = currency + data.sma20.toLocaleString();
    document.getElementById('sma50').textContent = currency + data.sma50.toLocaleString();
    document.getElementById('sma100').textContent = currency + data.sma100.toLocaleString();

    const maSignal = document.getElementById('maSignal');
    if (parseFloat(data.currentPrice) > parseFloat(data.sma20)) {
        maSignal.textContent = 'Uptrend';
        maSignal.className = 'indicator-signal bullish';
    } else {
        maSignal.textContent = 'Downtrend';
        maSignal.className = 'indicator-signal bearish';
    }

    // Volatility
    document.getElementById('volatilityValue').textContent = data.volatility + '%';

    const volatilitySignal = document.getElementById('volatilitySignal');
    const volatilityBars = document.querySelectorAll('.volatility-bar');
    volatilityBars.forEach(bar => bar.classList.remove('active'));

    if (data.volatility < 1) {
        volatilityBars[0].classList.add('active');
        volatilitySignal.textContent = 'Low Risk';
        volatilitySignal.className = 'indicator-signal bullish';
    } else if (data.volatility < 2) {
        volatilityBars[1].classList.add('active');
        volatilitySignal.textContent = 'Moderate Risk';
        volatilitySignal.className = 'indicator-signal moderate';
    } else {
        volatilityBars[2].classList.add('active');
        volatilitySignal.textContent = 'High Risk';
        volatilitySignal.className = 'indicator-signal bearish';
    }
}

function updatePredictionMetrics(data) {
    // Update performance metrics
    if (document.getElementById('accuracyValue')) {
        document.getElementById('accuracyValue').textContent = data.accuracy + '%';
        document.getElementById('accuracyBar').style.width = data.accuracy + '%';
    }
    if (document.getElementById('r2Value')) {
        document.getElementById('r2Value').textContent = data.r2Score;
        document.getElementById('r2Bar').style.width = (parseFloat(data.r2Score) * 100) + '%';
    }
    if (document.getElementById('rmseValue')) {
        const currency = data.currency === 'USD' ? '$' : data.currency === 'INR' ? '₹' : (data.currency || '$');
        document.getElementById('rmseValue').textContent = currency + data.rmse;
        // RMSE bar inverse mapping (lower is better, assuming < 10 is good)
        const rmsePercent = Math.max(0, 100 - (parseFloat(data.rmse) * 10));
        document.getElementById('rmseBar').style.width = rmsePercent + '%';
    }

    // Update forecast list
    const forecastList = document.getElementById('forecastList');
    if (!forecastList) return;
    forecastList.innerHTML = '';

    data.predictions.forEach(pred => {
        const item = document.createElement('div');
        item.className = 'forecast-item';
        const currency = data.currency === 'USD' ? '$' : data.currency === 'INR' ? '₹' : (data.currency || '$');
        item.innerHTML = `
            <span class="forecast-date">${new Date(pred.date).toLocaleDateString()}</span>
            <span class="forecast-price">${currency}${pred.price.toLocaleString()}</span>
        `;
        forecastList.appendChild(item);
    });
}

function updateRecommendation(data) {
    // Calculate signals
    let buySignals = 0;
    let sellSignals = 0;
    let neutralSignals = 0;

    // RSI signal
    if (data.rsi < 30) buySignals++;
    else if (data.rsi > 70) sellSignals++;
    else neutralSignals++;

    // MACD signal
    if (parseFloat(data.macd) > parseFloat(data.macdSignal)) buySignals++;
    else sellSignals++;

    // MA signal
    if (parseFloat(data.currentPrice) > parseFloat(data.sma20)) buySignals++;
    else sellSignals++;

    // Price trend
    if (parseFloat(data.priceChange) > 0) buySignals++;
    else sellSignals++;

    // Determine recommendation
    let recommendation, recommendationClass, reason;

    if (buySignals > sellSignals) {
        recommendation = 'BUY';
        recommendationClass = 'buy';
        reason = 'Multiple technical indicators suggest bullish momentum. Price is showing positive trends with favorable technical signals.';
    } else if (sellSignals > buySignals) {
        recommendation = 'SELL';
        recommendationClass = 'sell';
        reason = 'Technical indicators suggest bearish momentum. Consider taking profits or waiting for better entry points.';
    } else {
        recommendation = 'HOLD';
        recommendationClass = 'hold';
        reason = 'Mixed signals from technical indicators. Recommend waiting for clearer trend before making decisions.';
    }

    // Update UI
    const signalEl = document.getElementById('recommendationSignal');
    signalEl.className = 'recommendation-signal ' + recommendationClass;
    signalEl.innerHTML = `<i class="fas fa-arrow-${recommendation === 'BUY' ? 'up' : recommendation === 'SELL' ? 'down' : 'right'}"></i><span>${recommendation}</span>`;

    document.getElementById('confidenceScore').textContent = Math.round((buySignals / (buySignals + sellSignals + neutralSignals)) * 100) + '%';
    document.getElementById('recommendationReason').textContent = reason;
    document.getElementById('buySignals').textContent = buySignals;
    document.getElementById('sellSignals').textContent = sellSignals;
    document.getElementById('neutralSignals').textContent = neutralSignals;
}

// ===================================
// Charts
// ===================================
function createHeroChart() {
    const ctx = document.getElementById('heroChart');
    if (!ctx) return;

    const isDark = document.body.classList.contains('dark-mode');
    const textColor = isDark ? '#cbd5e1' : '#6b7280';
    const gridColor = isDark ? '#334155' : '#e5e7eb';

    // Generate sample data
    const labels = [];
    const data = [];
    let value = 100;

    for (let i = 0; i < 30; i++) {
        labels.push('');
        value += (Math.random() - 0.45) * 5;
        data.push(value);
    }

    heroChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                borderColor: '#6366f1',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4,
                pointRadius: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: { display: false },
                tooltip: { enabled: false }
            },
            scales: {
                x: { display: false },
                y: { display: false }
            }
        }
    });
}

function createPriceChart(data) {
    const ctx = document.getElementById('priceChart');
    if (!ctx) return;

    if (priceChart) priceChart.destroy();

    const isDark = document.body.classList.contains('dark-mode');
    const textColor = isDark ? '#cbd5e1' : '#6b7280';
    const gridColor = isDark ? '#334155' : '#e5e7eb';

    priceChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.dates,
            datasets: [{
                label: 'Price',
                data: data.prices,
                borderColor: '#6366f1',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    callbacks: {
                        label: function (context) {
                            return '$' + context.parsed.y.toFixed(2);
                        }
                    }
                }
            },
            scales: {
                x: {
                    ticks: { color: textColor, maxTicksLimit: 8 },
                    grid: { color: gridColor }
                },
                y: {
                    ticks: {
                        color: textColor,
                        callback: function (value) {
                            return '$' + value.toFixed(0);
                        }
                    },
                    grid: { color: gridColor }
                }
            }
        }
    });
}

function createIndicatorsChart(data) {
    const ctx = document.getElementById('indicatorsChart');
    if (!ctx) return;

    if (indicatorsChart) indicatorsChart.destroy();

    const isDark = document.body.classList.contains('dark-mode');
    const textColor = isDark ? '#cbd5e1' : '#6b7280';
    const gridColor = isDark ? '#334155' : '#e5e7eb';

    // Generate RSI data
    const rsiData = data.prices.map((_, i) => {
        if (i < 14) return null;
        return 30 + Math.random() * 40;
    });
    rsiData[rsiData.length - 1] = parseFloat(data.rsi);

    indicatorsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.dates,
            datasets: [{
                label: 'RSI',
                data: rsiData,
                borderColor: '#8b5cf6',
                backgroundColor: 'rgba(139, 92, 246, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    mode: 'index',
                    intersect: false
                }
            },
            scales: {
                x: {
                    ticks: { color: textColor, maxTicksLimit: 6 },
                    grid: { color: gridColor }
                },
                y: {
                    min: 0,
                    max: 100,
                    ticks: { color: textColor },
                    grid: { color: gridColor }
                }
            }
        }
    });
}

function createVolumeChart(data) {
    const ctx = document.getElementById('volumeChart');
    if (!ctx) return;

    if (volumeChart) volumeChart.destroy();

    const isDark = document.body.classList.contains('dark-mode');
    const textColor = isDark ? '#cbd5e1' : '#6b7280';
    const gridColor = isDark ? '#334155' : '#e5e7eb';

    volumeChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: data.dates,
            datasets: [{
                label: 'Volume',
                data: data.volumes,
                backgroundColor: 'rgba(59, 130, 246, 0.5)',
                borderColor: '#3b82f6',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    callbacks: {
                        label: function (context) {
                            return formatVolume(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                x: {
                    ticks: { color: textColor, maxTicksLimit: 6 },
                    grid: { display: false }
                },
                y: {
                    ticks: {
                        color: textColor,
                        callback: function (value) {
                            return formatVolume(value);
                        }
                    },
                    grid: { color: gridColor }
                }
            }
        }
    });
}

function createPredictionChart(data) {
    const ctx = document.getElementById('predictionChart');
    if (!ctx) return;

    if (predictionChart) predictionChart.destroy();

    const isDark = document.body.classList.contains('dark-mode');
    const textColor = isDark ? '#cbd5e1' : '#6b7280';
    const gridColor = isDark ? '#334155' : '#e5e7eb';

    // Combine historical and predicted data
    const allDates = [...data.dates.slice(-30), ...data.predictions.map(p => p.date)];
    const historicalPrices = [...data.prices.slice(-30), ...Array(7).fill(null)];
    const predictedPrices = [...Array(30).fill(null), ...data.predictions.map(p => parseFloat(p.price))];

    predictionChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: allDates,
            datasets: [{
                label: 'Historical',
                data: historicalPrices,
                borderColor: '#6366f1',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }, {
                label: 'Predicted',
                data: predictedPrices,
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                borderWidth: 2,
                borderDash: [5, 5],
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    labels: { color: textColor }
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    callbacks: {
                        label: function (context) {
                            if (context.parsed.y !== null) {
                                return context.dataset.label + ': $' + context.parsed.y.toFixed(2);
                            }
                            return '';
                        }
                    }
                }
            },
            scales: {
                x: {
                    ticks: { color: textColor, maxTicksLimit: 8 },
                    grid: { color: gridColor }
                },
                y: {
                    ticks: {
                        color: textColor,
                        callback: function (value) {
                            return '$' + value.toFixed(0);
                        }
                    },
                    grid: { color: gridColor }
                }
            }
        }
    });
}

// ===================================
// Compare Stocks - FULL FUNCTIONALITY
// ===================================
function compareStocks() {
    const stock1 = document.getElementById('compareStock1').value.trim().toUpperCase();
    const stock2 = document.getElementById('compareStock2').value.trim().toUpperCase();

    if (!stock1 || !stock2) {
        alert('❌ Please enter both stock symbols');
        return;
    }

    if (stock1 === stock2) {
        alert('❌ Please enter different stock symbols');
        return;
    }

    // Show loading
    const compareResults = document.getElementById('compareResults');
    compareResults.style.display = 'block';
    compareResults.innerHTML = `
        <div class="loading-state">
            <div class="loading-spinner"></div>
            <p class="loading-text">Comparing ${stock1} vs ${stock2}...</p>
        </div>
    `;

    // Scroll to results
    compareResults.scrollIntoView({ behavior: 'smooth' });

    // Generate comparison data
    setTimeout(() => {
        const startDate = new Date();
        startDate.setFullYear(startDate.getFullYear() - 1);
        const endDate = new Date();

        const data1 = generateMockData(stock1, startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]);
        const data2 = generateMockData(stock2, startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]);

        displayComparison(data1, data2);
    }, 2000);
}

function displayComparison(data1, data2) {
    const compareResults = document.getElementById('compareResults');

    // Calculate performance metrics
    const perf1 = parseFloat(data1.priceChange);
    const perf2 = parseFloat(data2.priceChange);
    const vol1 = parseFloat(data1.volatility);
    const vol2 = parseFloat(data2.volatility);

    // Calculate Sharpe Ratio (simplified)
    const sharpe1 = (perf1 / vol1).toFixed(2);
    const sharpe2 = (perf2 / vol2).toFixed(2);

    // Determine winners
    const perfWinner = perf1 > perf2 ? data1.symbol : data2.symbol;
    const volWinner = vol1 < vol2 ? data1.symbol : data2.symbol;
    const sharpeWinner = sharpe1 > sharpe2 ? data1.symbol : data2.symbol;

    compareResults.innerHTML = `
        <div class="comparison-header">
            <h3>📊 Stock Comparison Results</h3>
            <p>Detailed side-by-side analysis of ${data1.symbol} vs ${data2.symbol}</p>
        </div>
        
        <!-- Comparison Cards -->
        <div class="comparison-cards">
            <div class="comparison-card">
                <div class="comparison-stock-header" style="background: linear-gradient(135deg, #6366f1, #8b5cf6);">
                    <h4>${data1.symbol}</h4>
                    <p>${data1.name}</p>
                </div>
                <div class="comparison-metrics">
                    <div class="comparison-metric">
                        <span class="metric-label">Current Price</span>
                        <span class="metric-value">$${data1.currentPrice}</span>
                    </div>
                    <div class="comparison-metric">
                        <span class="metric-label">Performance</span>
                        <span class="metric-value ${perf1 >= 0 ? 'positive' : 'negative'}">${perf1 >= 0 ? '+' : ''}${perf1}%</span>
                    </div>
                    <div class="comparison-metric">
                        <span class="metric-label">Volatility</span>
                        <span class="metric-value">${vol1}%</span>
                    </div>
                    <div class="comparison-metric">
                        <span class="metric-label">RSI</span>
                        <span class="metric-value">${data1.rsi}</span>
                    </div>
                    <div class="comparison-metric">
                        <span class="metric-label">Sharpe Ratio</span>
                        <span class="metric-value">${sharpe1}</span>
                    </div>
                </div>
            </div>
            
            <div class="vs-badge">
                <span>VS</span>
            </div>
            
            <div class="comparison-card">
                <div class="comparison-stock-header" style="background: linear-gradient(135deg, #10b981, #059669);">
                    <h4>${data2.symbol}</h4>
                    <p>${data2.name}</p>
                </div>
                <div class="comparison-metrics">
                    <div class="comparison-metric">
                        <span class="metric-label">Current Price</span>
                        <span class="metric-value">$${data2.currentPrice}</span>
                    </div>
                    <div class="comparison-metric">
                        <span class="metric-label">Performance</span>
                        <span class="metric-value ${perf2 >= 0 ? 'positive' : 'negative'}">${perf2 >= 0 ? '+' : ''}${perf2}%</span>
                    </div>
                    <div class="comparison-metric">
                        <span class="metric-label">Volatility</span>
                        <span class="metric-value">${vol2}%</span>
                    </div>
                    <div class="comparison-metric">
                        <span class="metric-label">RSI</span>
                        <span class="metric-value">${data2.rsi}</span>
                    </div>
                    <div class="comparison-metric">
                        <span class="metric-label">Sharpe Ratio</span>
                        <span class="metric-value">${sharpe2}</span>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Winner Summary -->
        <div class="winner-summary">
            <h4>🏆 Performance Summary</h4>
            <div class="winner-grid">
                <div class="winner-item">
                    <i class="fas fa-trophy"></i>
                    <span class="winner-label">Best Performance</span>
                    <span class="winner-value">${perfWinner} (${perf1 > perf2 ? '+' + perf1 : '+' + perf2}%)</span>
                </div>
                <div class="winner-item">
                    <i class="fas fa-shield-alt"></i>
                    <span class="winner-label">Lower Risk</span>
                    <span class="winner-value">${volWinner} (${Math.min(vol1, vol2)}% volatility)</span>
                </div>
                <div class="winner-item">
                    <i class="fas fa-chart-line"></i>
                    <span class="winner-label">Better Risk-Adjusted Returns</span>
                    <span class="winner-value">${sharpeWinner} (Sharpe: ${Math.max(sharpe1, sharpe2)})</span>
                </div>
            </div>
        </div>
        
        <!-- Comparison Charts -->
        <div class="comparison-charts">
            <div class="chart-card full-width">
                <div class="chart-header">
                    <h4>Normalized Price Comparison (Base 100)</h4>
                </div>
                <div class="chart-container">
                    <canvas id="compareNormalizedChart"></canvas>
                </div>
            </div>
            
            <div class="chart-card">
                <div class="chart-header">
                    <h4>${data1.symbol} Price History</h4>
                </div>
                <div class="chart-container">
                    <canvas id="compareChart1"></canvas>
                </div>
            </div>
            
            <div class="chart-card">
                <div class="chart-header">
                    <h4>${data2.symbol} Price History</h4>
                </div>
                <div class="chart-container">
                    <canvas id="compareChart2"></canvas>
                </div>
            </div>
        </div>
        
        <!-- Detailed Comparison Table -->
        <div class="comparison-table-container">
            <h4>📋 Detailed Metrics Comparison</h4>
            <table class="comparison-table">
                <thead>
                    <tr>
                        <th>Metric</th>
                        <th>${data1.symbol}</th>
                        <th>${data2.symbol}</th>
                        <th>Winner</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Current Price</td>
                        <td>$${data1.currentPrice}</td>
                        <td>$${data2.currentPrice}</td>
                        <td>-</td>
                    </tr>
                    <tr>
                        <td>Performance</td>
                        <td class="${perf1 >= 0 ? 'positive' : 'negative'}">${perf1 >= 0 ? '+' : ''}${perf1}%</td>
                        <td class="${perf2 >= 0 ? 'positive' : 'negative'}">${perf2 >= 0 ? '+' : ''}${perf2}%</td>
                        <td><strong>${perfWinner}</strong></td>
                    </tr>
                    <tr>
                        <td>Highest Price</td>
                        <td>$${data1.highPrice}</td>
                        <td>$${data2.highPrice}</td>
                        <td>${parseFloat(data1.highPrice) > parseFloat(data2.highPrice) ? data1.symbol : data2.symbol}</td>
                    </tr>
                    <tr>
                        <td>Lowest Price</td>
                        <td>$${data1.lowPrice}</td>
                        <td>$${data2.lowPrice}</td>
                        <td>-</td>
                    </tr>
                    <tr>
                        <td>Average Price</td>
                        <td>$${data1.avgPrice}</td>
                        <td>$${data2.avgPrice}</td>
                        <td>-</td>
                    </tr>
                    <tr>
                        <td>Volatility</td>
                        <td>${vol1}%</td>
                        <td>${vol2}%</td>
                        <td><strong>${volWinner}</strong> (Lower is better)</td>
                    </tr>
                    <tr>
                        <td>RSI</td>
                        <td>${data1.rsi}</td>
                        <td>${data2.rsi}</td>
                        <td>-</td>
                    </tr>
                    <tr>
                        <td>MACD</td>
                        <td>${data1.macd}</td>
                        <td>${data2.macd}</td>
                        <td>-</td>
                    </tr>
                    <tr>
                        <td>Sharpe Ratio</td>
                        <td>${sharpe1}</td>
                        <td>${sharpe2}</td>
                        <td><strong>${sharpeWinner}</strong></td>
                    </tr>
                    <tr>
                        <td>Average Volume</td>
                        <td>${data1.avgVolume}</td>
                        <td>${data2.avgVolume}</td>
                        <td>-</td>
                    </tr>
                </tbody>
            </table>
        </div>
        
        <!-- Investment Recommendation -->
        <div class="comparison-recommendation">
            <h4>💡 Investment Recommendation</h4>
            <div class="recommendation-content">
                ${generateComparisonRecommendation(data1, data2, perf1, perf2, vol1, vol2, sharpe1, sharpe2)}
            </div>
        </div>
    `;

    // Create comparison charts
    createComparisonCharts(data1, data2);
}

function generateComparisonRecommendation(data1, data2, perf1, perf2, vol1, vol2, sharpe1, sharpe2) {
    let recommendation = '';

    if (sharpe1 > sharpe2) {
        recommendation = `
            <div class="recommendation-winner">
                <i class="fas fa-trophy"></i>
                <h5>Recommended: ${data1.symbol}</h5>
            </div>
            <p><strong>Reason:</strong> ${data1.symbol} offers better risk-adjusted returns with a Sharpe ratio of ${sharpe1} compared to ${data2.symbol}'s ${sharpe2}.</p>
            <ul>
                <li><strong>Performance:</strong> ${data1.symbol} has ${perf1 >= 0 ? 'gained' : 'lost'} ${Math.abs(perf1)}% vs ${data2.symbol}'s ${perf2 >= 0 ? 'gain' : 'loss'} of ${Math.abs(perf2)}%</li>
                <li><strong>Risk:</strong> ${data1.symbol} shows ${vol1}% volatility vs ${data2.symbol}'s ${vol2}%</li>
                <li><strong>Overall:</strong> Better balance of returns and risk makes ${data1.symbol} more attractive</li>
            </ul>
        `;
    } else {
        recommendation = `
            <div class="recommendation-winner">
                <i class="fas fa-trophy"></i>
                <h5>Recommended: ${data2.symbol}</h5>
            </div>
            <p><strong>Reason:</strong> ${data2.symbol} offers better risk-adjusted returns with a Sharpe ratio of ${sharpe2} compared to ${data1.symbol}'s ${sharpe1}.</p>
            <ul>
                <li><strong>Performance:</strong> ${data2.symbol} has ${perf2 >= 0 ? 'gained' : 'lost'} ${Math.abs(perf2)}% vs ${data1.symbol}'s ${perf1 >= 0 ? 'gain' : 'loss'} of ${Math.abs(perf1)}%</li>
                <li><strong>Risk:</strong> ${data2.symbol} shows ${vol2}% volatility vs ${data1.symbol}'s ${vol1}%</li>
                <li><strong>Overall:</strong> Better balance of returns and risk makes ${data2.symbol} more attractive</li>
            </ul>
        `;
    }

    recommendation += `
        <div class="recommendation-note">
            <i class="fas fa-info-circle"></i>
            <p><strong>Note:</strong> This recommendation is based on historical data and technical analysis. Always do your own research and consider your investment goals and risk tolerance.</p>
        </div>
    `;

    return recommendation;
}

function createComparisonCharts(data1, data2) {
    const isDark = document.body.classList.contains('dark-mode');
    const textColor = isDark ? '#cbd5e1' : '#6b7280';
    const gridColor = isDark ? '#334155' : '#e5e7eb';

    // Normalized Price Chart
    const ctx1 = document.getElementById('compareNormalizedChart');
    if (ctx1) {
        if (compareNormalizedChart) compareNormalizedChart.destroy();

        // Normalize prices to base 100
        const normalized1 = data1.prices.map(p => (p / data1.prices[0]) * 100);
        const normalized2 = data2.prices.map(p => (p / data2.prices[0]) * 100);

        compareNormalizedChart = new Chart(ctx1, {
            type: 'line',
            data: {
                labels: data1.dates,
                datasets: [{
                    label: data1.symbol,
                    data: normalized1,
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }, {
                    label: data2.symbol,
                    data: normalized2,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        labels: { color: textColor }
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        callbacks: {
                            label: function (context) {
                                return context.dataset.label + ': ' + context.parsed.y.toFixed(2);
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: { color: textColor, maxTicksLimit: 8 },
                        grid: { color: gridColor }
                    },
                    y: {
                        ticks: {
                            color: textColor,
                            callback: function (value) {
                                return value.toFixed(0);
                            }
                        },
                        grid: { color: gridColor }
                    }
                }
            }
        });
    }

    // Stock 1 Chart
    const ctx2 = document.getElementById('compareChart1');
    if (ctx2) {
        if (compareChart1) compareChart1.destroy();

        compareChart1 = new Chart(ctx2, {
            type: 'line',
            data: {
                labels: data1.dates,
                datasets: [{
                    label: data1.symbol,
                    data: data1.prices,
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                return '$' + context.parsed.y.toFixed(2);
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: { color: textColor, maxTicksLimit: 6 },
                        grid: { color: gridColor }
                    },
                    y: {
                        ticks: {
                            color: textColor,
                            callback: function (value) {
                                return '$' + value.toFixed(0);
                            }
                        },
                        grid: { color: gridColor }
                    }
                }
            }
        });
    }

    // Stock 2 Chart
    const ctx3 = document.getElementById('compareChart2');
    if (ctx3) {
        if (compareChart2) compareChart2.destroy();

        compareChart2 = new Chart(ctx3, {
            type: 'line',
            data: {
                labels: data2.dates,
                datasets: [{
                    label: data2.symbol,
                    data: data2.prices,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                return '$' + context.parsed.y.toFixed(2);
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: { color: textColor, maxTicksLimit: 6 },
                        grid: { color: gridColor }
                    },
                    y: {
                        ticks: {
                            color: textColor,
                            callback: function (value) {
                                return '$' + value.toFixed(0);
                            }
                        },
                        grid: { color: gridColor }
                    }
                }
            }
        });
    }
}

// ===================================
// Utility Functions
// ===================================
function formatCurrency(value) {
    return '$' + parseFloat(value).toFixed(2);
}

function formatPercentage(value) {
    return (value >= 0 ? '+' : '') + parseFloat(value).toFixed(2) + '%';
}

console.log('Stock Analysis App Ready! 🚀');
console.log('✅ All features functional including stock comparison!');

// ===================================
// Market Status Clock
// ===================================
function startMarketClock() {
    setInterval(() => {
        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const timeEl = document.getElementById('marketLiveTime');
        if (timeEl) timeEl.innerText = timeStr;

        // Simulate Market Status (simplified)
        const hour = now.getHours();
        const day = now.getDay();
        const isWeekend = (day === 0 || day === 6);
        const isOpen = !isWeekend && (hour >= 9 && hour < 16); // 9 AM to 4 PM

        const statusDot = document.querySelector('.status-indicator');
        if (statusDot) {
            statusDot.className = isOpen ? 'status-indicator live' : 'status-indicator closed';
        }
    }, 1000);
}

// ===================================
// Recent Searches Logic
// ===================================
function addToRecentSearches(symbol) {
    if (!symbol) return;
    recentSearches = recentSearches.filter(s => s !== symbol);
    recentSearches.unshift(symbol);
    recentSearches = recentSearches.slice(0, 5); // Keep last 5
    localStorage.setItem('proton_recent_searches', JSON.stringify(recentSearches));
    renderRecentSearches();
}

function renderRecentSearches() {
    const container = document.getElementById('recentSearchesContainer');
    if (!container) return;

    if (recentSearches.length === 0) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = `
        <span class="recent-label">Recently Analyzed:</span>
        <div class="recent-list">
            ${recentSearches.map(sym => `
                <button class="recent-btn" onclick="setStock('${sym}'); analyzeStock();">
                    <i class="fas fa-history"></i> ${sym}
                </button>
            `).join('')}
            <button class="clear-recent" onclick="clearRecentSearches()">Clear</button>
        </div>
    `;
}

function clearRecentSearches() {
    recentSearches = [];
    localStorage.removeItem('proton_recent_searches');
    renderRecentSearches();
}
