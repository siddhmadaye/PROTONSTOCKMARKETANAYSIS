import pandas as pd
import numpy as np

def generate_signals(data):
    """
    Advanced Strategy Engine in Python.
    Combines RSI, MACD, and SMA to provide a single multi-factor signal.
    """
    if data is None or data.empty:
        return {"error": "No data"}

    latest = data.iloc[-1]
    
    # Logic 1: RSI
    rsi = latest['RSI'] if 'RSI' in latest else 50
    rsi_signal = 1 if rsi < 30 else (-1 if rsi > 70 else 0)
    
    # Logic 2: MACD
    macd = latest['MACD'] if 'MACD' in latest else 0
    signal = latest['MACD_Signal'] if 'MACD_Signal' in latest else 0
    macd_signal = 1 if macd > signal else -1
    
    # Logic 3: SMA Crossover
    sma20 = latest['SMA_20'] if 'SMA_20' in latest else latest['Close']
    sma50 = latest['SMA_50'] if 'SMA_50' in latest else latest['Close']
    ma_signal = 1 if sma20 > sma50 else -1
    
    # Weighted Signal Calculation
    # Weights: 40% RSI, 30% MACD, 30% Moving Average
    total_score = (rsi_signal * 0.4) + (macd_signal * 0.3) + (ma_signal * 0.3)
    
    recommendation = "NEUTRAL"
    confidence = abs(total_score) * 100
    
    if total_score > 0.3:
        recommendation = "STRONG BUY" if total_score > 0.6 else "BUY"
    elif total_score < -0.3:
        recommendation = "STRONG SELL" if total_score < -0.6 else "SELL"
        
    return {
        "recommendation": recommendation,
        "confidence": round(confidence, 1),
        "factors": {
            "rsi": rsi_signal,
            "macd": macd_signal,
            "ma_trend": ma_signal
        },
        "technical_score": round(total_score, 2)
    }

def calculate_volatility_index(data):
    """Python calculation for volatility"""
    returns = data['Close'].pct_change()
    return round(float(returns.std() * np.sqrt(252) * 100), 2) # Annualized volatility
