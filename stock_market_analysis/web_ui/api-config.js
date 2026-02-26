// ===================================
// API Configuration for Stock Market Analysis
// ===================================

const API_CONFIG = {
    // Backend Flask Server - Dynamically detect hostname for local network access
    BACKEND_URL: (function () {
        const hostname = window.location.hostname;
        const port = '5000';

        // If local environment
        if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.')) {
            return `http://${hostname}:${port}`;
        }

        // If production (Netlify), use relative origin for proxy
        return window.location.origin;
    })(),

    // API Endpoints
    ENDPOINTS: {
        ANALYZE: '/api/analyze',
        TICKER: '/api/ticker',
        ADMIN_LOGS: '/api/admin/logs',
        AUTH_LOG: '/api/auth/log',
        HEALTH: '/api/health'
    },

    // Refresh Intervals (in milliseconds)
    INTERVALS: {
        TICKER_REFRESH: 60000,      // 60 seconds - Real ticker data refresh
        PRICE_ANIMATION: 4000,       // 4 seconds - UI price animation
        DASHBOARD_REFRESH: 120000    // 2 minutes - Full dashboard refresh
    },

    // Cache Settings
    CACHE: {
        TICKER_KEY: 'proton_ticker_cache',
        WATCHLIST_KEY: 'proton_watchlist',
        THEME_KEY: 'theme',
        TICKER_EXPIRY: 120000 // 2 minutes
    }
};

// Helper function to build API URL
function getApiUrl(endpoint, params = {}) {
    const url = new URL(API_CONFIG.BACKEND_URL + API_CONFIG.ENDPOINTS[endpoint]);
    Object.keys(params).forEach(key => url.searchParams.append(key, params[key]));
    return url.toString();
}

// Helper function to check if backend is running
async function checkBackendStatus() {
    try {
        const response = await fetch(API_CONFIG.BACKEND_URL + '/api/ticker', {
            method: 'GET',
            signal: AbortSignal.timeout(5000) // 5 second timeout
        });
        return response.ok;
    } catch (error) {
        return false;
    }
}

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { API_CONFIG, getApiUrl, checkBackendStatus };
}
