import React from 'react';
import '../styles/components.css';

interface ProviderListProps {
  providers: any[];
  selectedProvider: string | null;
  onSelectProvider: (id: string) => void;
}

export const ProviderList: React.FC<ProviderListProps> = ({
  providers,
  selectedProvider,
  onSelectProvider,
}) => {
  return (
    <div className="provider-list">
      <h3>AI Providers</h3>
      <div className="provider-items">
        {providers.map(provider => (
          <button
            key={provider.id}
            className={`provider-item ${selectedProvider === provider.id ? 'active' : ''}`}
            onClick={() => onSelectProvider(provider.id)}
            title={provider.description}
          >
            <div className="provider-name">{provider.name}</div>
            <div className="provider-status">
              {provider.isConnected ? '✓ Connected' : 'Not connected'}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
