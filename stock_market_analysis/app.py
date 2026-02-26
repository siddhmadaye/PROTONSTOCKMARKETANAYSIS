print("--- STARTING APP ---")
from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import yfinance as yf
import traceback
import concurrent.futures
import time
import threading

# Import custom modules
import sys
import os

# Add current directory to path to ensure utils can be imported
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

try:
    from utils.data_fetcher import get_stock_data, get_stock_info
    from utils.preprocessor import handle_missing_values, calculate_daily_returns, calculate_moving_averages, add_technical_features
    from utils.technical_indicators import add_all_indicators
    from utils.ml_predictor import StockPredictor
    from utils.financial_engines import calculate_portfolio_metrics
    from utils.strategy import generate_signals, calculate_volatility_index
except ImportError as e:
    print(f"\n[CRITICAL ERROR] Failed to import required modules: {e}")
    print("Please ensure you are running the server from the project root directory")
    print("and all files in the 'utils' folder are present.")
    sys.exit(1)

# Ticker Symbols constants - Reliable Professional Inventory
TICKER_SYMBOLS = {
    'RELIANCE.NS': 'RELIANCE',
    'TCS.NS': 'TATA CONSULTANCY',
    'INFY.NS': 'INFOSYS',
    'HDFCBANK.NS': 'HDFC BANK',
    'ICICIBANK.NS': 'ICICI BANK',
    'SBIN.NS': 'STATE BANK OF INDIA',
    'BHARTIARTL.NS': 'BHARTI AIRTEL',
    'ITC.NS': 'ITC LIMITED',
    'HCLTECH.NS': 'HCL TECHNOLOGIES',
    'WIPRO.NS': 'WIPRO LIMITED',
    'ACN': 'ACCENTURE',
    'AAPL': 'APPLE',
    'MSFT': 'MICROSOFT',
    'GOOGL': 'GOOGLE',
    'AMZN': 'AMAZON',
    'TSLA': 'TESLA',
    'NVDA': 'NVIDIA',
    'META': 'META PLATFORMS',
    '^NSEI': 'NIFTY 50'
}

app = Flask(__name__)
# Enable CORS for all routes and origins
CORS(app, resources={r"/*": {"origins": "*"}}) 


@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        "status": "online",
        "timestamp": datetime.now().isoformat(),
        "version": "1.1.0"
    })

# Simple storage for activity logs (In-memory for this demo)
activity_logs = [
    {"user": "System", "method": "Core", "status": "Online", "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S")},
    {"user": "Admin_Pro", "method": "Direct", "status": "Login", "timestamp": (datetime.now() - timedelta(hours=2)).strftime("%Y-%m-%d %H:%M:%S")}
]

@app.route('/api/auth/log', methods=['POST'])
def log_activity():
    data = request.json
    if not data:
        return jsonify({"error": "No data provided"}), 400
    
    new_log = {
        "user": data.get("user", "Anonymous"),
        "method": data.get("method", "Standard"),
        "status": data.get("status", "Activity"),
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }
    activity_logs.insert(0, new_log) # Keep newest at top
    return jsonify({"success": True}), 201

@app.route('/api/admin/logs', methods=['GET'])
def get_logs():
    return jsonify(activity_logs)

@app.route('/api/portfolio/calculate', methods=['POST'])
def portfolio_calc():
    """Python-side portfolio calculation engine"""
    data = request.json
    if not data or 'holdings' not in data:
        return jsonify({"error": "No holdings provided"}), 400
    
    result = calculate_portfolio_metrics(data['holdings'])
    return jsonify(result)

@app.route('/api/sentiment/analyze', methods=['GET'])
def analyze_sentiment():
    """Python dummy sentiment analysis engine"""
    symbol = request.args.get('symbol', 'Global')
    # In a real app, this would use NLTK or TextBlob on news headlines
    sentiment_score = np.random.uniform(-1, 1)
    label = "Bullish" if sentiment_score > 0.2 else ("Bearish" if sentiment_score < -0.2 else "Neutral")
    
    return jsonify({
        "symbol": symbol,
        "score": round(sentiment_score, 2),
        "label": label,
        "timestamp": datetime.now().isoformat()
    })

@app.route('/api/analyze', methods=['GET'])
def analyze_stock():
    symbol = request.args.get('symbol', '').upper()
    start_date = request.args.get('start_date')
    end_date = request.args.get('end_date')

    if not symbol or not start_date or not end_date:
        return jsonify({'error': 'Missing required parameters: symbol, start_date, end_date'}), 400

    print(f"[ANALYZE] Request: {symbol} | {start_date} to {end_date}")

    try:
        # 1. Fetch historical data (Fetch 150 extra days to satisfy indicator windows like MA_100)
        requested_start = start_date
        try:
            start_dt = datetime.strptime(start_date, '%Y-%m-%d')
            extended_start = (start_dt - timedelta(days=150)).strftime('%Y-%m-%d')
        except:
            extended_start = start_date

        data = get_stock_data(symbol, extended_start, end_date)
        if data is None or data.empty:
            return jsonify({'error': f'No historical data found for {symbol}. Check the symbol or date range.'}), 404

        # 2. Get stock profile info (Using Ticker object)
        ticker_obj = yf.Ticker(symbol)
        
        # We try to get info but handle the slowness/failure gracefully
        try:
            # fast_info is much faster than .info in recent yfinance
            f_info = ticker_obj.fast_info
            current_price = f_info.get('last_price', data['Close'].iloc[-1])
            currency = f_info.get('currency', 'USD')
        except:
            current_price = data['Close'].iloc[-1]
            currency = 'USD'

        # Try slower .info for descriptive metadata
        try:
            full_info = ticker_obj.info
            if not full_info: full_info = {}
        except:
            full_info = {}
        
        # 3. Preprocess & Indicators
        data = handle_missing_values(data)
        data = calculate_daily_returns(data)
        data = calculate_moving_averages(data)
        data = add_technical_features(data)
        data = add_all_indicators(data)

        # Now trim back to requested range AFTER indicators are calculated
        # We keep only the user requested date range for the response
        data_filtered = data[data.index >= requested_start]
        
        if data_filtered.empty:
            # Fallback if the requested range has no data
            data_filtered = data.tail(min(len(data), 20))

        # 4. ML Prediction - Advanced StockPredictor
        # We use the full data for training if possible to have more samples
        predictor = StockPredictor()
        try:
            metrics = predictor.train(data)
            forecast = predictor.predict_next_days(data, days=7)
        except Exception as e:
            print(f"[WARNING] ML Training failed: {e}. Using mock metrics.")
            # Fallback mock metrics if training fails (e.g. not enough data)
            metrics = {'Accuracy': 0, 'R2_Score': 0, 'RMSE': 0}
            forecast = pd.DataFrame({'Predicted_Close': [current_price] * 7}, 
                                    index=[datetime.now() + timedelta(days=i) for i in range(1, 8)])

        # 4.1 Advanced Strategy Signals (Python Logic)
        strategy_results = generate_signals(data_filtered)
        ann_volatility = calculate_volatility_index(data_filtered)

        # 5. Prepare Detailed Response
        # Dates for Chart.js
        dates = [d.strftime('%Y-%m-%d') for d in data_filtered.index]
        
        # Forecast mapping
        prediction_dates = [d.strftime('%Y-%m-%d') for d in forecast.index]
        prediction_prices = forecast['Predicted_Close'].tolist()
        forecast_list = [{'date': d, 'price': round(float(p), 2)} for d, p in zip(prediction_dates, prediction_prices)]

        # Latest row for indicators
        latest = data_filtered.iloc[-1]
        first = data_filtered.iloc[0]
        price_change_pct = ((current_price - first['Close']) / first['Close']) * 100

        # Construct payload
        response_data = {
            'symbol': symbol,
            'name': full_info.get('longName', full_info.get('shortName', symbol)),
            'sector': full_info.get('sector', 'N/A'),
            'industry': full_info.get('industry', 'N/A'),
            'marketCap': format_currency(full_info.get('marketCap', 0), currency),
            'currency': currency,
            'currentPrice': round(float(current_price), 2),
            'openPrice': round(float(latest['Open']), 2) if 'Open' in latest else round(float(current_price), 2),
            'previousClose': round(float(data['Close'].iloc[-2]), 2) if len(data) > 1 else round(float(current_price), 2),
            'priceChange': round(float(price_change_pct), 2),
            'highPrice': round(float(data_filtered['High'].max()), 2),
            'lowPrice': round(float(data_filtered['Low'].min()), 2),
            'avgPrice': round(float(data_filtered['Close'].mean()), 2),
            'avgVolume': format_volume(float(data_filtered['Volume'].mean())),
            'peRatio': full_info.get('trailingPE', 'N/A'),
            'forwardPE': full_info.get('forwardPE', 'N/A'),
            'eps': full_info.get('trailingEps', 'N/A'),
            'dividendYield': (full_info.get('dividendYield', 0) * 100) if full_info.get('dividendYield') else 0,
            'fiftyTwoWeekHigh': round(float(full_info.get('fiftyTwoWeekHigh', data_filtered['High'].max())), 2),
            'fiftyTwoWeekLow': round(float(full_info.get('fiftyTwoWeekLow', data_filtered['Low'].min())), 2),
            
            # Arrays for charts
            'dates': dates,
            'prices': [round(float(p), 2) for p in data_filtered['Close'].tolist()],
            'volumes': [int(v) for v in data_filtered['Volume'].tolist()],
            
            # Indicators
            'rsi': round(float(latest['RSI']), 2) if 'RSI' in data_filtered.columns else 50,
            'macd': round(float(latest['MACD']), 2) if 'MACD' in data_filtered.columns else 0,
            'macdSignal': round(float(latest['MACD_Signal']), 2) if 'MACD_Signal' in data_filtered.columns else 0,
            'sma20': round(float(latest['SMA_20']), 2) if 'SMA_20' in data_filtered.columns else 0,
            'sma50': round(float(latest['SMA_50']), 2) if 'SMA_50' in data_filtered.columns else 0,
            'sma100': round(float(data['Close'].tail(100).mean()), 2),
            'volatility': round(float(data_filtered['Daily_Return'].std()), 2) if 'Daily_Return' in data_filtered.columns else 0,
            
            # Predictions
            'predictions': forecast_list,
            'accuracy': round(float(metrics['Accuracy']), 1),
            'r2Score': round(float(metrics['R2_Score']), 2),
            'rmse': round(float(metrics['RMSE']), 2),
            
            # New Python Intelligence Fields
            'strategy': strategy_results,
            'annualizedVolatility': ann_volatility
        }

        return jsonify(response_data)

    except Exception as e:
        print(f"[ERROR] Error in analyze_stock: {str(e)}")
        traceback.print_exc()
        return jsonify({'error': f'Internal Server Error: {str(e)}'}), 500

# Caching mechanism
ticker_cache = {
    'data': [],
    'last_update': 0,
    'updating': False
}

@app.route('/api/ticker', methods=['GET'])
def get_ticker_tape():
    """Fetches real-time prices for ticker tape with ultra-fast bulk loading"""
    global ticker_cache
    
    # Return cache immediately if available
    if ticker_cache['data'] and (time.time() - ticker_cache['last_update'] < 120):
        return jsonify(ticker_cache['data'])

    # If already updating in background, return stale data
    if ticker_cache['updating'] and ticker_cache['data']:
        return jsonify(ticker_cache['data'])

    # Trigger update
    try:
        refresh_tickers()
        return jsonify(ticker_cache['data'])
    except Exception as e:
        print(f"[ERROR] Ticker Tape Error: {e}")
        return jsonify(ticker_cache['data'] if ticker_cache['data'] else [])

def refresh_tickers():
    """Ultra-robust bulk fetching with individual fallbacks"""
    global ticker_cache
    ticker_cache['updating'] = True
    print(f"[TICKER] Starting refresh at {datetime.now()}")
    
    try:
        symbols = list(TICKER_SYMBOLS.keys())
        # Try bulk download first
        try:
            data = yf.download(symbols, period="2d", group_by='ticker', threads=True, progress=False, interval="1d")
        except Exception as e:
            print(f"[TICKER] Bulk download failed: {e}. Falling back to individual fetching.")
            data = None
        
        results = []
        for sym in symbols:
            try:
                name = TICKER_SYMBOLS[sym]
                hist = None
                
                # Try to get from bulk data first
                if data is not None and not data.empty:
                    # Check structure (MultiIndex vs Index)
                    if isinstance(data.columns, pd.MultiIndex):
                        if sym in data.columns.get_level_values(0):
                            hist = data[sym]
                    # If it's a single ticker or simplified bulk
                    elif sym in data.columns:
                        # This happens if download was simplified or sym is the only ticker
                        hist = data
                    elif len(symbols) == 1:
                        hist = data
                
                # If bulk failed or symbol missing, try individual history
                if hist is None or hist.empty or (isinstance(hist, pd.DataFrame) and hist.iloc[:,0].isnull().all()):
                    # print(f"[TICKER] Fallback fetch for {sym}")
                    t = yf.Ticker(sym)
                    hist = t.history(period="2d")
                
                if hist is not None and not hist.empty and len(hist) >= 1:
                    # Clean NaNs
                    hist = hist.ffill().bfill()
                    
                    curr = hist['Close'].iloc[-1]
                    prev = hist['Close'].iloc[-2] if len(hist) > 1 else curr
                    open_p = hist['Open'].iloc[-1]
                    high_p = hist['High'].iloc[-1]
                    low_p = hist['Low'].iloc[-1]
                    change = ((curr - prev) / prev * 100) if prev != 0 else 0
                    
                    if np.isnan(curr): continue
                        
                    results.append({
                        'symbol': sym,
                        'name': name,
                        'price': round(float(curr), 2),
                        'open': round(float(open_p), 2),
                        'prevClose': round(float(prev), 2),
                        'high': round(float(high_p), 2),
                        'low': round(float(low_p), 2),
                        'change': round(float(change), 2),
                        'marketCap': 'Syncing...',
                        'peRatio': 'N/A'
                    })
            except Exception as e:
                # print(f"[DEBUG] Skipping {sym} due to error: {e}")
                continue

        # Sort results based on original TICKER_SYMBOLS order
        order = list(TICKER_SYMBOLS.keys())
        results.sort(key=lambda x: order.index(x['symbol']) if x['symbol'] in order else 99)
        
        if results:
            ticker_cache['data'] = results
            ticker_cache['last_update'] = time.time()
            print(f"[TICKER] Successfully updated {len(results)} symbols.")
            
            # Trigger enrichment
            threading.Thread(target=enrich_ticker_data).start()
        else:
            print("[TICKER] No results found in any fetch attempt.")

    except Exception as e:
        print(f"[ERROR] Critical failure in refresh_tickers: {e}")
        traceback.print_exc()
    finally:
        ticker_cache['updating'] = False

import threading
def enrichment_task():
    """Wrapper for enrichment"""
    enrich_ticker_data()

def enrich_ticker_data():
    """Background task to enrich high-level data like market cap"""
    global ticker_cache
    symbols_to_enrich = ['RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'AAPL', 'MSFT', 'GOOGL', '^NSEI']
    
    for item in ticker_cache['data']:
        if item['symbol'] in symbols_to_enrich or item['marketCap'] == 'N/A':
            try:
                t = yf.Ticker(item['symbol'])
                # Only use f_info for speed
                f_info = t.fast_info
                item['marketCap'] = format_currency(f_info.get('market_cap', 0), f_info.get('currency', 'USD'))
                # We skip PE ratio for common list to keep it fast, unless explicitly requested
            except:
                pass
    ticker_cache['last_update'] = time.time() # Reflect enriched state

def fetch_ticker_item(symbol, name):
    """Old helper - kept for reference or single-item calls if needed"""
    # ... existing implementation if needed, but we use bulk now
    pass

def format_volume(volume):
    if volume >= 1000000000: return f"{volume / 1000000000:.1f}B"
    if volume >= 1000000: return f"{volume / 1000000:.1f}M"
    if volume >= 1000: return f"{volume / 1000:.1f}K"
    return str(int(volume))

def format_currency(value, currency):
    if not value or value == 'N/A': return 'N/A'
    symbol = '₹' if currency == 'INR' else '$'
    if value >= 1e12: return f"{symbol}{value / 1e12:.1f}T"
    if value >= 1e9: return f"{symbol}{value / 1e9:.1f}B"
    if value >= 1e6: return f"{symbol}{value / 1e6:.1f}M"
    return f"{symbol}{value:,.0f}"

if __name__ == '__main__':
    print("\n" + "="*50)
    print("PROTON BACKEND - ULTRA ROBUST EDITION")
    print("Serving on: http://localhost:5000")
    print("="*50 + "\n")
    app.run(debug=True, port=5000, host='0.0.0.0')
