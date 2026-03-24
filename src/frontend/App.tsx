import React, { useState, useEffect } from 'react';
import './App.css';
import { ProviderList } from './components/ProviderList';
import { ChatInterface } from './components/ChatInterface';
import { TokenDashboard } from './components/TokenDashboard';

function App() {
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalTokens, setTotalTokens] = useState(0);
  const [totalCost, setTotalCost] = useState(0);

  // Fetch providers on mount
  useEffect(() => {
    fetchProviders();
  }, []);

  // Fetch models when provider changes
  useEffect(() => {
    if (selectedProvider) {
      fetchModels(selectedProvider);
      setMessages([]);
    }
  }, [selectedProvider]);

  const fetchProviders = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/providers');
      const data = await response.json();
      setProviders(data);
    } catch (error) {
      console.error('Failed to fetch providers:', error);
    }
  };

  const fetchModels = async (providerId: string) => {
    try {
      const response = await fetch(`http://localhost:3001/api/providers/${providerId}/models`);
      const data = await response.json();
      setModels(data);
      if (data.length > 0) {
        setSelectedModel(data[0].id);
      }
    } catch (error) {
      console.error('Failed to fetch models:', error);
    }
  };

  const handleSendMessage = async (message: string) => {
    if (!selectedProvider || !selectedModel) return;

    const userMessage = { role: 'user', content: message };
    setMessages([...messages, userMessage]);
    setLoading(true);

    try {
      const response = await fetch('http://localhost:3001/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: selectedProvider,
          model: selectedModel,
          messages: [...messages, userMessage],
        }),
      });

      const data = await response.json();
      const assistantMessage = { role: 'assistant', content: data.content };

      setMessages(prev => [...prev, assistantMessage]);
      setTotalTokens(totalTokens + data.tokens.totalTokens);
      setTotalCost(totalCost + data.cost);
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <div className="sidebar">
        <h1>AI Workspace</h1>
        <ProviderList
          providers={providers}
          selectedProvider={selectedProvider}
          onSelectProvider={setSelectedProvider}
        />
        <div className="models-section">
          {models.length > 0 && (
            <>
              <h3>Models</h3>
              <select
                value={selectedModel || ''}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="model-select"
              >
                {models.map(model => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
      </div>

      <div className="main-panel">
        <TokenDashboard totalTokens={totalTokens} totalCost={totalCost} />
        <ChatInterface
          messages={messages}
          loading={loading}
          onSendMessage={handleSendMessage}
          selectedProvider={selectedProvider}
        />
      </div>
    </div>
  );
}

export default App;
