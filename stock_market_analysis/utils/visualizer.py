"""
Visualizer Module
Creates professional visualizations for stock analysis
"""

import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd
import numpy as np

# Set style
sns.set_style("whitegrid")
plt.rcParams['figure.figsize'] = (14, 7)
plt.rcParams['font.size'] = 10

def plot_price_history(data, symbol):
    """
    Plot stock price history (Open, High, Low, Close)
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data
    symbol : str
        Stock symbol
    """
    fig, ax = plt.subplots(2, 1, figsize=(14, 10))
    
    # Plot 1: OHLC Prices
    ax[0].plot(data.index, data['Open'], label='Open', alpha=0.7, linewidth=1)
    ax[0].plot(data.index, data['High'], label='High', alpha=0.7, linewidth=1)
    ax[0].plot(data.index, data['Low'], label='Low', alpha=0.7, linewidth=1)
    ax[0].plot(data.index, data['Close'], label='Close', linewidth=2, color='darkblue')
    
    ax[0].set_title(f'{symbol} - Stock Price History', fontsize=16, fontweight='bold')
    ax[0].set_xlabel('Date', fontsize=12)
    ax[0].set_ylabel('Price', fontsize=12)
    ax[0].legend(loc='best')
    ax[0].grid(True, alpha=0.3)
    
    # Plot 2: Volume
    ax[1].bar(data.index, data['Volume'], alpha=0.7, color='steelblue')
    ax[1].set_title(f'{symbol} - Trading Volume', fontsize=16, fontweight='bold')
    ax[1].set_xlabel('Date', fontsize=12)
    ax[1].set_ylabel('Volume', fontsize=12)
    ax[1].grid(True, alpha=0.3)
    
    plt.tight_layout()
    plt.show()


def plot_moving_averages(data, symbol):
    """
    Plot closing price with moving averages
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data with MA columns
    symbol : str
        Stock symbol
    """
    plt.figure(figsize=(14, 7))
    
    plt.plot(data.index, data['Close'], label='Close Price', linewidth=2, color='black')
    
    if 'MA_20' in data.columns:
        plt.plot(data.index, data['MA_20'], label='20-Day MA', linewidth=1.5, alpha=0.8)
    
    if 'MA_50' in data.columns:
        plt.plot(data.index, data['MA_50'], label='50-Day MA', linewidth=1.5, alpha=0.8)
    
    if 'MA_100' in data.columns:
        plt.plot(data.index, data['MA_100'], label='100-Day MA', linewidth=1.5, alpha=0.8)
    
    plt.title(f'{symbol} - Price with Moving Averages', fontsize=16, fontweight='bold')
    plt.xlabel('Date', fontsize=12)
    plt.ylabel('Price', fontsize=12)
    plt.legend(loc='best')
    plt.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.show()


def plot_daily_returns(data, symbol):
    """
    Plot daily returns distribution
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data with Daily_Return column
    symbol : str
        Stock symbol
    """
    fig, ax = plt.subplots(1, 2, figsize=(14, 5))
    
    # Plot 1: Daily Returns Over Time
    ax[0].plot(data.index, data['Daily_Return'], linewidth=1, alpha=0.7)
    ax[0].axhline(y=0, color='r', linestyle='--', alpha=0.5)
    ax[0].set_title(f'{symbol} - Daily Returns', fontsize=14, fontweight='bold')
    ax[0].set_xlabel('Date', fontsize=12)
    ax[0].set_ylabel('Return (%)', fontsize=12)
    ax[0].grid(True, alpha=0.3)
    
    # Plot 2: Distribution of Returns
    ax[1].hist(data['Daily_Return'].dropna(), bins=50, alpha=0.7, color='steelblue', edgecolor='black')
    ax[1].axvline(x=0, color='r', linestyle='--', alpha=0.5)
    ax[1].set_title(f'{symbol} - Returns Distribution', fontsize=14, fontweight='bold')
    ax[1].set_xlabel('Return (%)', fontsize=12)
    ax[1].set_ylabel('Frequency', fontsize=12)
    ax[1].grid(True, alpha=0.3)
    
    plt.tight_layout()
    plt.show()


def plot_technical_indicators(data, symbol):
    """
    Plot technical indicators (RSI, MACD)
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data with technical indicators
    symbol : str
        Stock symbol
    """
    fig, ax = plt.subplots(3, 1, figsize=(14, 12))
    
    # Plot 1: Price with EMA
    ax[0].plot(data.index, data['Close'], label='Close Price', linewidth=2, color='black')
    if 'EMA_12' in data.columns:
        ax[0].plot(data.index, data['EMA_12'], label='EMA 12', linewidth=1.5, alpha=0.8)
    if 'EMA_26' in data.columns:
        ax[0].plot(data.index, data['EMA_26'], label='EMA 26', linewidth=1.5, alpha=0.8)
    
    ax[0].set_title(f'{symbol} - Price with Exponential Moving Averages', fontsize=14, fontweight='bold')
    ax[0].set_ylabel('Price', fontsize=12)
    ax[0].legend(loc='best')
    ax[0].grid(True, alpha=0.3)
    
    # Plot 2: RSI
    if 'RSI' in data.columns:
        ax[1].plot(data.index, data['RSI'], linewidth=2, color='purple')
        ax[1].axhline(y=70, color='r', linestyle='--', alpha=0.5, label='Overbought (70)')
        ax[1].axhline(y=30, color='g', linestyle='--', alpha=0.5, label='Oversold (30)')
        ax[1].fill_between(data.index, 30, 70, alpha=0.1, color='gray')
        ax[1].set_title(f'{symbol} - Relative Strength Index (RSI)', fontsize=14, fontweight='bold')
        ax[1].set_ylabel('RSI', fontsize=12)
        ax[1].set_ylim([0, 100])
        ax[1].legend(loc='best')
        ax[1].grid(True, alpha=0.3)
    
    # Plot 3: MACD
    if 'MACD' in data.columns and 'MACD_Signal' in data.columns:
        ax[2].plot(data.index, data['MACD'], label='MACD', linewidth=2)
        ax[2].plot(data.index, data['MACD_Signal'], label='Signal', linewidth=2)
        ax[2].bar(data.index, data['MACD_Histogram'], label='Histogram', alpha=0.3)
        ax[2].axhline(y=0, color='black', linestyle='-', alpha=0.3)
        ax[2].set_title(f'{symbol} - MACD', fontsize=14, fontweight='bold')
        ax[2].set_xlabel('Date', fontsize=12)
        ax[2].set_ylabel('MACD', fontsize=12)
        ax[2].legend(loc='best')
        ax[2].grid(True, alpha=0.3)
    
    plt.tight_layout()
    plt.show()


def plot_predictions(actual_data, predictions, symbol):
    """
    Plot actual vs predicted prices
    
    Parameters:
    -----------
    actual_data : pd.DataFrame
        Historical stock data
    predictions : pd.DataFrame
        Predicted prices
    symbol : str
        Stock symbol
    """
    plt.figure(figsize=(14, 7))
    
    # Plot historical data
    plt.plot(actual_data.index, actual_data['Close'], 
             label='Historical Price', linewidth=2, color='blue')
    
    # Plot predictions
    plt.plot(predictions.index, predictions['Predicted_Close'], 
             label='Predicted Price', linewidth=2, color='red', 
             linestyle='--', marker='o', markersize=6)
    
    # Add vertical line at prediction start
    if len(predictions) > 0:
        plt.axvline(x=actual_data.index[-1], color='green', 
                   linestyle=':', alpha=0.7, label='Prediction Start')
    
    plt.title(f'{symbol} - Price Prediction (Next 7 Days)', fontsize=16, fontweight='bold')
    plt.xlabel('Date', fontsize=12)
    plt.ylabel('Price', fontsize=12)
    plt.legend(loc='best')
    plt.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.show()


def plot_prediction_accuracy(y_test, y_pred, symbol):
    """
    Plot prediction accuracy (Actual vs Predicted)
    
    Parameters:
    -----------
    y_test : array-like
        Actual test values
    y_pred : array-like
        Predicted values
    symbol : str
        Stock symbol
    """
    fig, ax = plt.subplots(1, 2, figsize=(14, 5))
    
    # Plot 1: Actual vs Predicted
    ax[0].scatter(y_test, y_pred, alpha=0.6, s=50)
    ax[0].plot([y_test.min(), y_test.max()], 
               [y_test.min(), y_test.max()], 
               'r--', linewidth=2, label='Perfect Prediction')
    ax[0].set_title(f'{symbol} - Actual vs Predicted Prices', fontsize=14, fontweight='bold')
    ax[0].set_xlabel('Actual Price', fontsize=12)
    ax[0].set_ylabel('Predicted Price', fontsize=12)
    ax[0].legend()
    ax[0].grid(True, alpha=0.3)
    
    # Plot 2: Prediction Error
    error = y_test - y_pred
    ax[1].hist(error, bins=30, alpha=0.7, color='steelblue', edgecolor='black')
    ax[1].axvline(x=0, color='r', linestyle='--', linewidth=2)
    ax[1].set_title(f'{symbol} - Prediction Error Distribution', fontsize=14, fontweight='bold')
    ax[1].set_xlabel('Error (Actual - Predicted)', fontsize=12)
    ax[1].set_ylabel('Frequency', fontsize=12)
    ax[1].grid(True, alpha=0.3)
    
    plt.tight_layout()
    plt.show()


def plot_correlation_heatmap(data, symbol):
    """
    Plot correlation heatmap of features
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data
    symbol : str
        Stock symbol
    """
    # Select numeric columns
    numeric_cols = data.select_dtypes(include=[np.number]).columns
    
    # Calculate correlation
    correlation = data[numeric_cols].corr()
    
    # Plot heatmap
    plt.figure(figsize=(12, 10))
    sns.heatmap(correlation, annot=True, fmt='.2f', cmap='coolwarm', 
                center=0, square=True, linewidths=1, cbar_kws={"shrink": 0.8})
    plt.title(f'{symbol} - Feature Correlation Heatmap', fontsize=16, fontweight='bold')
    plt.tight_layout()
    plt.show()


if __name__ == "__main__":
    print("Visualizer module loaded successfully!")
