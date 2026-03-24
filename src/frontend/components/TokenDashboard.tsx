import React from 'react';
import '../styles/components.css';

interface TokenDashboardProps {
  totalTokens: number;
  totalCost: number;
}

export const TokenDashboard: React.FC<TokenDashboardProps> = ({ totalTokens, totalCost }) => {
  return (
    <div className="token-dashboard">
      <div className="dashboard-item">
        <div className="label">Total Tokens</div>
        <div className="value">{totalTokens.toLocaleString()}</div>
      </div>
      <div className="dashboard-item">
        <div className="label">Total Cost</div>
        <div className="value">${totalCost.toFixed(4)}</div>
      </div>
    </div>
  );
};
