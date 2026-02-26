"""
Technical Indicators Module
Implements various technical analysis indicators
"""

import pandas as pd
import numpy as np

def calculate_sma(data, window=20):
    """
    Calculate Simple Moving Average (SMA)
    
    SMA is the average of closing prices over a specified period.
    It helps identify trend direction.
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data with Close prices
    window : int
        Number of periods for moving average
    
    Returns:
    --------
    pd.Series
        SMA values
    """
    sma = data['Close'].rolling(window=window).mean()
    return sma


def calculate_ema(data, span=20):
    """
    Calculate Exponential Moving Average (EMA)
    
    EMA gives more weight to recent prices, making it more responsive
    to new information than SMA.
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data with Close prices
    span : int
        Number of periods for EMA
    
    Returns:
    --------
    pd.Series
        EMA values
    """
    ema = data['Close'].ewm(span=span, adjust=False).mean()
    return ema


def calculate_rsi(data, period=14):
    """
    Calculate Relative Strength Index (RSI)
    
    RSI measures the speed and magnitude of price changes.
    - RSI > 70: Overbought (potential sell signal)
    - RSI < 30: Oversold (potential buy signal)
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data with Close prices
    period : int
        Number of periods for RSI calculation
    
    Returns:
    --------
    pd.Series
        RSI values
    """
    # Calculate price changes
    delta = data['Close'].diff()
    
    # Separate gains and losses
    gain = (delta.where(delta > 0, 0)).rolling(window=period).mean()
    loss = (-delta.where(delta < 0, 0)).rolling(window=period).mean()
    
    # Calculate RS (Relative Strength)
    rs = gain / loss
    
    # Calculate RSI
    rsi = 100 - (100 / (1 + rs))
    
    return rsi


def calculate_macd(data, fast_period=12, slow_period=26, signal_period=9):
    """
    Calculate MACD (Moving Average Convergence Divergence)
    
    MACD shows the relationship between two moving averages.
    - MACD Line: Difference between fast and slow EMA
    - Signal Line: EMA of MACD line
    - Histogram: Difference between MACD and Signal line
    
    Buy signal: MACD crosses above signal line
    Sell signal: MACD crosses below signal line
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data with Close prices
    fast_period : int
        Fast EMA period
    slow_period : int
        Slow EMA period
    signal_period : int
        Signal line EMA period
    
    Returns:
    --------
    tuple
        (macd_line, signal_line, histogram)
    """
    # Calculate fast and slow EMAs
    fast_ema = data['Close'].ewm(span=fast_period, adjust=False).mean()
    slow_ema = data['Close'].ewm(span=slow_period, adjust=False).mean()
    
    # Calculate MACD line
    macd_line = fast_ema - slow_ema
    
    # Calculate signal line
    signal_line = macd_line.ewm(span=signal_period, adjust=False).mean()
    
    # Calculate histogram
    histogram = macd_line - signal_line
    
    return macd_line, signal_line, histogram


def calculate_bollinger_bands(data, window=20, num_std=2):
    """
    Calculate Bollinger Bands
    
    Bollinger Bands consist of:
    - Middle Band: SMA
    - Upper Band: SMA + (Standard Deviation × num_std)
    - Lower Band: SMA - (Standard Deviation × num_std)
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data with Close prices
    window : int
        Number of periods
    num_std : int
        Number of standard deviations
    
    Returns:
    --------
    tuple
        (middle_band, upper_band, lower_band)
    """
    # Calculate middle band (SMA)
    middle_band = data['Close'].rolling(window=window).mean()
    
    # Calculate standard deviation
    std = data['Close'].rolling(window=window).std()
    
    # Calculate upper and lower bands
    upper_band = middle_band + (std * num_std)
    lower_band = middle_band - (std * num_std)
    
    return middle_band, upper_band, lower_band


def add_all_indicators(data):
    """
    Add all technical indicators to the dataframe
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data
    
    Returns:
    --------
    pd.DataFrame
        Data with all technical indicators
    """
    print("\nCalculating technical indicators...")
    
    # Simple Moving Averages
    data['SMA_20'] = calculate_sma(data, window=20)
    data['SMA_50'] = calculate_sma(data, window=50)
    print("   SMA calculated (20, 50 days)")
    
    # Exponential Moving Averages
    data['EMA_12'] = calculate_ema(data, span=12)
    data['EMA_26'] = calculate_ema(data, span=26)
    print("   EMA calculated (12, 26 days)")
    
    # RSI
    data['RSI'] = calculate_rsi(data, period=14)
    print("   RSI calculated (14 days)")
    
    # MACD
    macd_line, signal_line, histogram = calculate_macd(data)
    data['MACD'] = macd_line
    data['MACD_Signal'] = signal_line
    data['MACD_Histogram'] = histogram
    print("   MACD calculated")
    
    # Bollinger Bands
    middle, upper, lower = calculate_bollinger_bands(data)
    data['BB_Middle'] = middle
    data['BB_Upper'] = upper
    data['BB_Lower'] = lower
    print("   Bollinger Bands calculated")
    
    return data


def get_rsi_signal(rsi_value):
    """
    Get trading signal based on RSI
    
    Parameters:
    -----------
    rsi_value : float
        Current RSI value
    
    Returns:
    --------
    str
        Trading signal
    """
    if pd.isna(rsi_value):
        return "HOLD"
    elif rsi_value > 70:
        return "SELL (Overbought)"
    elif rsi_value < 30:
        return "BUY (Oversold)"
    else:
        return "HOLD"


def get_macd_signal(macd, signal):
    """
    Get trading signal based on MACD
    
    Parameters:
    -----------
    macd : float
        Current MACD value
    signal : float
        Current signal line value
    
    Returns:
    --------
    str
        Trading signal
    """
    if pd.isna(macd) or pd.isna(signal):
        return "HOLD"
    elif macd > signal:
        return "BUY (Bullish)"
    else:
        return "SELL (Bearish)"


if __name__ == "__main__":
    print("Technical Indicators module loaded successfully!")
    print("\nAvailable indicators:")
    print("  - Simple Moving Average (SMA)")
    print("  - Exponential Moving Average (EMA)")
    print("  - Relative Strength Index (RSI)")
    print("  - MACD (Moving Average Convergence Divergence)")
    print("  - Bollinger Bands")
