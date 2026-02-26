"""
Machine Learning Predictor Module
Implements stock price prediction using Linear Regression
"""

import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
from datetime import timedelta

class StockPredictor:
    """
    Stock Price Predictor using Linear Regression
    """
    
    def __init__(self):
        self.model = LinearRegression()
        self.is_trained = False
        self.feature_columns = []
        
    def prepare_features(self, data):
        """
        Prepare features for prediction
        
        Parameters:
        -----------
        data : pd.DataFrame
            Stock data with technical indicators
        
        Returns:
        --------
        pd.DataFrame
            Features dataframe
        """
        # Select relevant features
        feature_cols = ['Open', 'High', 'Low', 'Volume', 'MA_20', 'MA_50', 
                       'RSI', 'MACD', 'EMA_12', 'EMA_26']
        
        # Filter available columns
        available_features = [col for col in feature_cols if col in data.columns]
        
        # Create feature dataframe
        features = data[available_features].copy()
        
        # Add lag features (previous day's close)
        features['Prev_Close'] = data['Close'].shift(1)
        features['Prev_Volume'] = data['Volume'].shift(1)
        
        # Drop rows with NaN values
        features = features.dropna()
        
        self.feature_columns = features.columns.tolist()
        
        return features
    
    def train(self, data):
        """
        Train the prediction model
        
        Parameters:
        -----------
        data : pd.DataFrame
            Stock data with features
        
        Returns:
        --------
        dict
            Training metrics
        """
        print("\nTraining prediction model...")
        
        # Prepare features
        X = self.prepare_features(data)
        
        # Align target with features (remove NaN rows)
        y = data.loc[X.index, 'Close']
        
        # Split data (80% train, 20% test)
        split_idx = int(len(X) * 0.8)
        
        X_train = X[:split_idx]
        X_test = X[split_idx:]
        y_train = y[:split_idx]
        y_test = y[split_idx:]
        
        # Train model
        self.model.fit(X_train, y_train)
        self.is_trained = True
        
        # Make predictions on test set
        y_pred = self.model.predict(X_test)
        
        # Calculate metrics
        mse = mean_squared_error(y_test, y_pred)
        rmse = np.sqrt(mse)
        mae = mean_absolute_error(y_test, y_pred)
        r2 = r2_score(y_test, y_pred)
        
        # Calculate accuracy percentage
        mape = np.mean(np.abs((y_test - y_pred) / y_test)) * 100
        accuracy = 100 - mape
        
        metrics = {
            'RMSE': rmse,
            'MAE': mae,
            'R2_Score': r2,
            'Accuracy': accuracy,
            'Train_Size': len(X_train),
            'Test_Size': len(X_test),
            'y_test': y_test,
            'y_pred': y_pred
        }
        
        print(f"   Model trained successfully")
        print(f"   R2 Score: {r2:.4f}")
        print(f"   RMSE: {rmse:.2f}")
        print(f"   Accuracy: {accuracy:.2f}%")
        
        return metrics
    
    def predict_next_days(self, data, days=7):
        """
        Predict stock prices for next N days
        
        Parameters:
        -----------
        data : pd.DataFrame
            Historical stock data
        days : int
            Number of days to predict
        
        Returns:
        --------
        pd.DataFrame
            Predictions dataframe
        """
        if not self.is_trained:
            raise ValueError("Model not trained. Call train() first.")
        
        print(f"\nPredicting next {days} days...")
        
        predictions = []
        current_data = data.copy()
        
        # Get last date
        last_date = current_data.index[-1]
        
        from utils.technical_indicators import add_all_indicators
        from utils.preprocessor import calculate_moving_averages

        for i in range(days):
            # Prepare features for prediction
            X = self.prepare_features(current_data)
            
            # Get last row features
            last_features = X.iloc[-1:][self.feature_columns]
            
            # Make prediction
            pred_price = self.model.predict(last_features)[0]
            
            # Calculate next date
            next_date = last_date + timedelta(days=i+1)
            
            # Store prediction
            predictions.append({
                'Date': next_date,
                'Predicted_Close': pred_price
            })
            
            # Create new row for next iteration
            new_row = pd.DataFrame({
                'Open': [pred_price],
                'High': [pred_price * 1.005],  # Conservative Estimate
                'Low': [pred_price * 0.995],   # Conservative Estimate
                'Close': [pred_price],
                'Volume': [current_data['Volume'].iloc[-1]]  # Use last volume
            }, index=[next_date])
            
            # Append to current data
            current_data = pd.concat([current_data, new_row])
            
            # Recalculate indicators only for the tail to keep it fast
            # (Limiting to last 150 days for indicators calculation)
            tail_data = current_data.tail(150).copy()
            tail_data = calculate_moving_averages(tail_data)
            tail_data = add_all_indicators(tail_data)
            
            # Update the main data with calculated indicators for the last row
            for col in tail_data.columns:
                if col not in current_data.columns:
                    current_data[col] = np.nan
                current_data.at[next_date, col] = tail_data.at[next_date, col]
        
        predictions_df = pd.DataFrame(predictions)
        predictions_df.set_index('Date', inplace=True)
        
        print(f"   Predictions completed")
        
        return predictions_df
    
    def get_feature_importance(self):
        """
        Get feature importance from the model
        
        Returns:
        --------
        pd.DataFrame
            Feature importance dataframe
        """
        if not self.is_trained:
            return None
        
        importance_df = pd.DataFrame({
            'Feature': self.feature_columns,
            'Coefficient': self.model.coef_
        })
        
        importance_df['Abs_Coefficient'] = np.abs(importance_df['Coefficient'])
        importance_df = importance_df.sort_values('Abs_Coefficient', ascending=False)
        
        return importance_df


def evaluate_predictions(actual, predicted):
    """
    Evaluate prediction accuracy
    
    Parameters:
    -----------
    actual : array-like
        Actual values
    predicted : array-like
        Predicted values
    
    Returns:
    --------
    dict
        Evaluation metrics
    """
    mse = mean_squared_error(actual, predicted)
    rmse = np.sqrt(mse)
    mae = mean_absolute_error(actual, predicted)
    r2 = r2_score(actual, predicted)
    
    # Mean Absolute Percentage Error
    mape = np.mean(np.abs((actual - predicted) / actual)) * 100
    accuracy = 100 - mape
    
    return {
        'MSE': mse,
        'RMSE': rmse,
        'MAE': mae,
        'R2_Score': r2,
        'MAPE': mape,
        'Accuracy': accuracy
    }


if __name__ == "__main__":
    print("ML Predictor module loaded successfully!")
