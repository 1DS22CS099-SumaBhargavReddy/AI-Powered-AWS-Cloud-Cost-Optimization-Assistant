import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, Bot, User, Trash2, HelpCircle } from 'lucide-react';

export default function FinOpsChatbot({ activeAccount, fetchWithAuth }) {
  const [messages, setMessages] = useState([
    { 
      sender: 'ai', 
      text: "Hello! I am your **AI FinOps Assistant**. I have analyzed your connected AWS account structure.\n\nHow can I help you reduce your AWS bill today? You can ask about underutilized instances, orphan storage volumes, or database scaling." 
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  const prompts = [
    "How can I reduce AWS cost this month?",
    "Which EC2 instances are underutilized?",
    "Do I have unused EBS volumes?",
    "Is my RDS database oversized?"
  ];

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (messageText) => {
    const textToSend = messageText || input;
    if (!textToSend.trim() || !activeAccount) return;

    if (!messageText) setInput('');

    // Append User Message
    setMessages(prev => [...prev, { sender: 'user', text: textToSend }]);
    setLoading(true);

    try {
      const res = await fetchWithAuth('/chatbot/query', {
        method: 'POST',
        body: JSON.stringify({
          accountId: activeAccount.id,
          message: textToSend
        })
      });

      if (res.ok) {
        const data = await res.json();
        setMessages(prev => [...prev, { sender: 'ai', text: data.response }]);
      } else {
        setMessages(prev => [...prev, { sender: 'ai', text: "Sorry, I encountered an issue querying the GenAI engine. Please verify the backend logs." }]);
      }
    } catch (e) {
      setMessages(prev => [...prev, { sender: 'ai', text: "Connection error: Failed to communicate with the FinOps service." }]);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([
      { 
        sender: 'ai', 
        text: "Chat memory cleared. How can I assist you with your AWS cost optimizations?" 
      }
    ]);
  };

  // Simple Markdown Bold & Bullet renderer for chat bubbles
  const renderMessageText = (text) => {
    if (!text) return '';
    
    // Replace markdown bold **text**
    const parts = text.split('**');
    const boldFormatted = parts.map((part, index) => 
      index % 2 === 1 ? <strong key={index} style={{ color: 'white', fontWeight: 700 }}>{part}</strong> : part
    );

    // Split by newlines and render blocks
    const lines = text.split('\n');
    return lines.map((line, i) => {
      if (line.trim().startsWith('- ')) {
        return (
          <div key={i} style={{ display: 'flex', gap: '8px', margin: '4px 0 4px 10px', fontSize: '0.88rem' }}>
            <span style={{ color: 'var(--color-primary)' }}>•</span>
            <span>{line.replace('- ', '')}</span>
          </div>
        );
      }
      if (line.trim().startsWith('```')) return null; // skip code markers in bubbles

      return (
        <p key={i} style={{ margin: '4px 0', fontSize: '0.88rem', lineHeight: 1.4, wordBreak: 'break-word' }}>
          {line.split('**').map((p, idx) => idx % 2 === 1 ? <strong key={idx} style={{ color: 'white' }}>{p}</strong> : p)}
        </p>
      );
    });
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)', gap: '20px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '6px' }}>FinOps AI Assistant</h1>
          <p style={{ color: 'var(--text-muted)' }}>
            Ask natural language questions about your scanned inventory and waste policies.
          </p>
        </div>

        <button 
          onClick={handleClear}
          className="btn btn-secondary"
          style={{ padding: '8px 12px', fontSize: '0.8rem', color: '#f87171' }}
        >
          <Trash2 size={14} /> Clear Dialog
        </button>
      </div>

      {!activeAccount ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '40px' }}>
          No environment connected. Connect an account in AWS Integration first.
        </div>
      ) : (
        <div className="glass-card" style={chatWorkspaceStyle}>
          
          {/* Messages Display Area */}
          <div style={messagesDisplayStyle}>
            {messages.map((msg, idx) => (
              <div 
                key={idx} 
                style={{ 
                  display: 'flex', 
                  justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                  marginBottom: '15px' 
                }}
              >
                <div 
                  style={{ 
                    display: 'flex', 
                    flexDirection: msg.sender === 'user' ? 'row-reverse' : 'row',
                    gap: '12px',
                    maxWidth: '80%'
                  }}
                >
                  {/* Avatar */}
                  <div style={msg.sender === 'user' ? userAvatarStyle : aiAvatarStyle}>
                    {msg.sender === 'user' ? <User size={16} /> : <Bot size={16} />}
                  </div>

                  {/* Bubble */}
                  <div style={msg.sender === 'user' ? userBubbleStyle : aiBubbleStyle}>
                    {renderMessageText(msg.text)}
                  </div>
                </div>
              </div>
            ))}

            {loading && (
              <div style={{ display: 'flex', gap: '12px', marginBottom: '15px' }}>
                <div style={aiAvatarStyle}>
                  <Bot size={16} />
                </div>
                <div style={aiBubbleStyle}>
                  <div style={{ display: 'flex', gap: '4px', padding: '4px 0' }}>
                    <span className="dot" style={{ animationDelay: '0s' }}></span>
                    <span className="dot" style={{ animationDelay: '0.2s' }}></span>
                    <span className="dot" style={{ animationDelay: '0.4s' }}></span>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={chatEndRef} />
          </div>

          {/* Quick Prompts Helper */}
          <div style={quickPromptsContainerStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
              <HelpCircle size={12} color="var(--color-primary)" /> SUGGESTED QUERIES
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {prompts.map((p, i) => (
                <button
                  key={i}
                  className="btn btn-secondary"
                  style={suggestedButtonStyle}
                  onClick={() => handleSend(p)}
                  disabled={loading}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Input Panel */}
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            style={inputFormStyle}
          >
            <input 
              type="text"
              className="form-input"
              style={{ paddingRight: '50px' }}
              placeholder="Ask FinOps AI (e.g. List my available volume costs)..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
            />
            <button 
              type="submit"
              className="btn btn-primary"
              style={sendButtonStyle}
              disabled={loading || !input.trim()}
            >
              <Send size={16} />
            </button>
          </form>

        </div>
      )}

      <style>{`
        .dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--text-muted);
          animation: dotBounce 1.4s infinite ease-in-out;
        }
        @keyframes dotBounce {
          0%, 80%, 100% { transform: scale(0); }
          40% { transform: scale(1); }
        }
      `}</style>
    </div>
  );
}

const chatWorkspaceStyle = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  padding: '20px',
  height: '100%',
  overflow: 'hidden'
};

const messagesDisplayStyle = {
  flex: 1,
  overflowY: 'auto',
  paddingRight: '5px',
  marginBottom: '15px'
};

const aiAvatarStyle = {
  width: '32px',
  height: '32px',
  borderRadius: '50%',
  background: 'rgba(14, 165, 233, 0.1)',
  border: '1px solid rgba(14, 165, 233, 0.2)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'var(--color-primary)',
  flexShrink: 0
};

const userAvatarStyle = {
  width: '32px',
  height: '32px',
  borderRadius: '50%',
  background: 'rgba(255, 255, 255, 0.05)',
  border: '1px solid var(--border-color)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'white',
  flexShrink: 0
};

const aiBubbleStyle = {
  background: 'rgba(255,255,255,0.02)',
  border: '1px solid var(--border-color)',
  color: 'var(--text-muted)',
  padding: '12px 16px',
  borderRadius: '0 16px 16px 16px',
  maxWidth: '100%'
};

const userBubbleStyle = {
  background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.15) 0%, rgba(2, 132, 199, 0.15) 100%)',
  border: '1px solid rgba(14, 165, 233, 0.25)',
  color: '#e0f2fe',
  padding: '12px 16px',
  borderRadius: '16px 0 16px 16px',
  maxWidth: '100%'
};

const quickPromptsContainerStyle = {
  padding: '10px 0 15px 0',
  borderTop: '1px solid var(--border-color)'
};

const suggestedButtonStyle = {
  padding: '6px 12px',
  fontSize: '0.78rem',
  borderRadius: '8px'
};

const inputFormStyle = {
  position: 'relative',
  width: '100%'
};

const sendButtonStyle = {
  position: 'absolute',
  right: '6px',
  top: '50%',
  transform: 'translateY(-50%)',
  width: '36px',
  height: '36px',
  padding: '0',
  borderRadius: '8px'
};
