"""
Data Fetcher Module
Handles fetching stock data from Yahoo Finance using yfinance
"""

import yfinance as yf
import pandas as pd
from datetime import datetime

def get_stock_data(symbol, start_date, end_date):
    """
    Fetch historical stock data from Yahoo Finance
    
    Parameters:
    -----------
    symbol : str
        Stock symbol (e.g., 'TCS.NS', 'AAPL')
    start_date : str
        Start date in format 'YYYY-MM-DD'
    end_date : str
        End date in format 'YYYY-MM-DD'
    
    Returns:
    --------
    pd.DataFrame
        DataFrame containing stock data with columns: Open, High, Low, Close, Volume
    """
    try:
        print(f"[DATA] Fetching data for {symbol}...")
        
        # Download stock data
        stock_data = yf.download(symbol, start=start_date, end=end_date, progress=False, group_by='column')
        
        if stock_data.empty:
            print(f"[ERROR] No data found for {symbol}")
            return None
        
        # Flatten MultiIndex columns if necessary (common in newer yfinance)
        if isinstance(stock_data.columns, pd.MultiIndex):
            # If symbol is in the levels, we might need to filter or drop it
            if symbol in stock_data.columns.levels[1] or symbol.upper() in stock_data.columns.levels[1]:
                stock_data = stock_data.xs(symbol.upper(), axis=1, level=1)
            elif any(symbol in str(col) for col in stock_data.columns):
                 stock_data.columns = [col[0] for col in stock_data.columns]

        print(f"[SUCCESS] Successfully fetched {len(stock_data)} records")
        return stock_data
    
    except Exception as e:
        print(f"[ERROR] Error fetching data: {str(e)}")
        return None


def get_stock_info(symbol):
    """
    Get detailed information about a stock
    
    Parameters:
    -----------
    symbol : str
        Stock symbol
    
    Returns:
    --------
    dict
        Dictionary containing stock information
    """
    try:
        stock = yf.Ticker(symbol)
        info = stock.info
        
        # Extract relevant information
        stock_info = {
            'Name': info.get('longName', 'N/A'),
            'Symbol': symbol,
            'Sector': info.get('sector', 'N/A'),
            'Industry': info.get('industry', 'N/A'),
            'Market Cap': info.get('marketCap', 'N/A'),
            'Currency': info.get('currency', 'N/A')
        }
        
        return stock_info
    
    except Exception as e:
        print(f"[WARNING] Could not fetch stock info: {str(e)}")
        return {'Name': 'N/A', 'Symbol': symbol}


def validate_date(date_string):
    """
    Validate date format
    
    Parameters:
    -----------
    date_string : str
        Date string to validate
    
    Returns:
    --------
    bool
        True if valid, False otherwise
    """
    try:
        datetime.strptime(date_string, '%Y-%m-%d')
        return True
    except ValueError:
        return False


def get_user_input():
    """
    Get stock symbol and date range from user
    
    Returns:
    --------
    tuple
        (symbol, start_date, end_date)
    """
    print("\n" + "="*60)
    print("STOCK MARKET ANALYSIS SYSTEM")
    print("="*60)
    
    # Get stock symbol
    print("\nExample symbols:")
    print("   Indian Stocks: TCS.NS, RELIANCE.NS, INFY.NS, HDFCBANK.NS")
    print("   US Stocks: AAPL, GOOGL, MSFT, TSLA, AMZN")
    
    symbol = input("\nEnter stock symbol: ").strip().upper()
    
    # Get date range
    print("\nEnter date range (format: YYYY-MM-DD)")
    print("   Example: 2023-01-01")
    
    while True:
        start_date = input("   Start date: ").strip()
        if validate_date(start_date):
            break
        print("   Invalid date format. Please use YYYY-MM-DD")
    
    while True:
        end_date = input("   End date: ").strip()
        if validate_date(end_date):
            break
        print("   Invalid date format. Please use YYYY-MM-DD")
    
    return symbol, start_date, end_date


def save_data(data, filename='data/stock_data.csv'):
    """
    Save stock data to CSV file
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data to save
    filename : str
        Output filename
    """
    try:
        data.to_csv(filename)
        print(f"Data saved to {filename}")
    except Exception as e:
        print(f"Could not save data: {str(e)}")


if __name__ == "__main__":
    # Test the module
    symbol, start, end = get_user_input()
    data = get_stock_data(symbol, start, end)
    
    if data is not None:
        print("\nData Preview:")
        print(data.head())
        
        info = get_stock_info(symbol)
        print("\nStock Information:")
        for key, value in info.items():
            print(f"   {key}: {value}")
