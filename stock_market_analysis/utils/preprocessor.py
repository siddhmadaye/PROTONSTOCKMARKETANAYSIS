"""
Data Preprocessor Module
Handles data cleaning, feature engineering, and preprocessing
"""

import pandas as pd
import numpy as np
from sklearn.preprocessing import MinMaxScaler

def handle_missing_values(data):
    """
    Handle missing values in stock data
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data with potential missing values
    
    Returns:
    --------
    pd.DataFrame
        Cleaned data
    """
    print("\nChecking for missing values...")
    
    # Check for missing values
    missing_count = data.isnull().sum()
    
    if missing_count.sum() > 0:
        print(f"Found {missing_count.sum()} missing values")
        print(missing_count[missing_count > 0])
        
        # Forward fill for stock data (use previous day's value)
        data = data.ffill()
        
        # Backward fill for any remaining NaN at the start
        data = data.bfill()
        
        print("Missing values handled using forward/backward fill")
    else:
        print("No missing values found")
    
    return data


def calculate_daily_returns(data):
    """
    Calculate daily returns
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data with Close prices
    
    Returns:
    --------
    pd.DataFrame
        Data with Daily_Return column added
    """
    print("\nCalculating daily returns...")
    
    # Calculate percentage change in closing price
    data['Daily_Return'] = data['Close'].pct_change() * 100
    
    # Fill first NaN value with 0
    data['Daily_Return'].fillna(0, inplace=True)
    
    print("Daily returns calculated")
    return data


def calculate_moving_averages(data):
    """
    Calculate moving averages (20, 50, 100 days)
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data with Close prices
    
    Returns:
    --------
    pd.DataFrame
        Data with MA columns added
    """
    print("\nCalculating moving averages...")
    
    # Calculate Simple Moving Averages
    data['MA_20'] = data['Close'].rolling(window=20).mean()
    data['MA_50'] = data['Close'].rolling(window=50).mean()
    data['MA_100'] = data['Close'].rolling(window=100).mean()
    
    print("Moving averages calculated (20, 50, 100 days)")
    return data


def normalize_data(data, columns=['Close', 'Volume']):
    """
    Normalize specified columns using Min-Max scaling
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data
    columns : list
        Columns to normalize
    
    Returns:
    --------
    pd.DataFrame, dict
        Normalized data and scalers dictionary
    """
    print("\nNormalizing data...")
    
    scalers = {}
    normalized_data = data.copy()
    
    for col in columns:
        if col in data.columns:
            scaler = MinMaxScaler()
            normalized_data[f'{col}_Normalized'] = scaler.fit_transform(data[[col]])
            scalers[col] = scaler
            print(f"   {col} normalized")
    
    return normalized_data, scalers


def add_technical_features(data):
    """
    Add technical analysis features
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data
    
    Returns:
    --------
    pd.DataFrame
        Data with technical features
    """
    print("\nAdding technical features...")
    
    # Price Range (High - Low)
    data['Price_Range'] = data['High'] - data['Low']
    
    # Price Change (Close - Open)
    data['Price_Change'] = data['Close'] - data['Open']
    
    # Volatility (rolling standard deviation of returns)
    data['Volatility'] = data['Daily_Return'].rolling(window=20).std()
    
    # Average Price
    data['Avg_Price'] = (data['High'] + data['Low'] + data['Close']) / 3
    
    print("Technical features added")
    return data


def prepare_data_for_ml(data, feature_columns, target_column='Close', test_size=0.2):
    """
    Prepare data for machine learning
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data
    feature_columns : list
        List of feature column names
    target_column : str
        Target column name
    test_size : float
        Proportion of test data
    
    Returns:
    --------
    tuple
        (X_train, X_test, y_train, y_test)
    """
    print("\nPreparing data for machine learning...")
    
    # Remove rows with NaN values
    clean_data = data[feature_columns + [target_column]].dropna()
    
    # Split features and target
    X = clean_data[feature_columns]
    y = clean_data[target_column]
    
    # Calculate split index
    split_idx = int(len(clean_data) * (1 - test_size))
    
    # Time series split (don't shuffle)
    X_train = X[:split_idx]
    X_test = X[split_idx:]
    y_train = y[:split_idx]
    y_test = y[split_idx:]
    
    print(f"Training set: {len(X_train)} samples")
    print(f"Testing set: {len(X_test)} samples")
    
    return X_train, X_test, y_train, y_test


def get_data_summary(data):
    """
    Get summary statistics of the data
    
    Parameters:
    -----------
    data : pd.DataFrame
        Stock data
    
    Returns:
    --------
    pd.DataFrame
        Summary statistics
    """
    print("\nData Summary:")
    print(f"   Total records: {len(data)}")
    print(f"   Date range: {data.index[0]} to {data.index[-1]}")
    print(f"   Columns: {', '.join(data.columns)}")
    
    return data.describe()


if __name__ == "__main__":
    # Test the module
    print("Preprocessor module loaded successfully!")
