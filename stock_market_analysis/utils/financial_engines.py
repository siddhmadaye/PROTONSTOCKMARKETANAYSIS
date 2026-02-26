import pandas as pd
import numpy as np

def calculate_portfolio_metrics(holdings_data):
    """
    Python-based engine to calculate advanced portfolio metrics.
    holdings_data: List of dicts with {symbol, quantity, buy_price}
    """
    import yfinance as yf
    
    total_investment = 0
    current_value = 0
    detailed_holdings = []
    
    symbols = [h['symbol'] for h in holdings_data]
    if not symbols:
        return {"error": "No symbols provided"}
        
    try:
        # Bulk fetch current prices
        data = yf.download(symbols, period="1d")['Close']
        
        for holding in holdings_data:
            sym = holding['symbol']
            qty = holding['quantity']
            buy_price = holding['buy_price']
            
            curr_price = data[sym].iloc[-1] if isinstance(data, pd.DataFrame) else data.iloc[-1]
            if np.isnan(curr_price):
                curr_price = buy_price # Fallback
                
            inv = qty * buy_price
            val = qty * curr_price
            profit = val - inv
            profit_pct = (profit / inv * 100) if inv > 0 else 0
            
            total_investment += inv
            current_value += val
            
            detailed_holdings.append({
                "symbol": sym,
                "quantity": qty,
                "buyPrice": buy_price,
                "currentPrice": round(float(curr_price), 2),
                "investment": round(inv, 2),
                "value": round(val, 2),
                "profit": round(profit, 2),
                "profitPct": round(profit_pct, 2)
            })
            
        total_profit = current_value - total_investment
        total_profit_pct = (total_profit / total_investment * 100) if total_investment > 0 else 0
        
        return {
            "totalInvestment": round(total_investment, 2),
            "currentValue": round(current_value, 2),
            "totalProfit": round(total_profit, 2),
            "totalProfitPct": round(total_profit_pct, 2),
            "holdings": detailed_holdings
        }
    except Exception as e:
        return {"error": str(e)}

def screen_stocks(criteria):
    """
    Advanced Python engine to screen stocks based on custom logic.
    criteria: dict with {min_price, max_price, sector, min_rsi, max_rsi}
    """
    # This simulates a complex screening process entirely in Python
    # In a real app, this would iterate over a universe of stocks
    pass
