import React, { useState, useRef, useEffect } from 'react';
import '../styles/components.css';

interface ChatInterfaceProps {
  messages: any[];
  loading: boolean;
  onSendMessage: (message: string) => void;
  selectedProvider: string | null;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  messages,
  loading,
  onSendMessage,
  selectedProvider,
}) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || !selectedProvider) return;
    onSendMessage(input);
    setInput('');
  };

  return (
    <div className="chat-interface">
      <div className="messages-container">
        {messages.length === 0 && (
          <div className="empty-state">
            <p>Select a provider and start chatting</p>
          </div>
        )}
        {messages.map((msg, idx) => (
          <div key={idx} className={`message message-${msg.role}`}>
            <div className="message-content">{msg.content}</div>
          </div>
        ))}
        {loading && (
          <div className="message message-assistant">
            <div className="message-content">Loading...</div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="input-area">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Type your message..."
          disabled={!selectedProvider || loading}
          className="message-input"
        />
        <button
          onClick={handleSend}
          disabled={!selectedProvider || loading || !input.trim()}
          className="send-button"
        >
          Send
        </button>
      </div>
    </div>
  );
};
