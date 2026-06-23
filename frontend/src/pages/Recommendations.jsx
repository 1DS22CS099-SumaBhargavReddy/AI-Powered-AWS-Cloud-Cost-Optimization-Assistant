import React, { useState, useEffect } from 'react';
import { 
  Lightbulb, 
  TrendingDown, 
  ChevronDown, 
  ChevronUp, 
  Check, 
  X,
  FileText,
  AlertTriangle,
  Play
} from 'lucide-react';

export default function Recommendations({ activeAccount, fetchWithAuth, formatPrice, currency }) {
  const [recommendations, setRecommendations] = useState([]);
  const [savings, setSavings] = useState(0);
  const [loading, setLoading] = useState(false);
  const [aiReport, setAiReport] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [applyingId, setApplyingId] = useState(null);
  const [ignoringId, setIgnoringId] = useState(null);
  const [viewMode, setViewMode] = useState('cards'); // 'cards' or 'ai-audit'

  const loadRecommendations = async () => {
    if (!activeAccount) return;
    setLoading(true);
    try {
      const res = await fetchWithAuth(`/recommendations/${activeAccount.id}`);
      if (res.ok) {
        const data = await res.json();
        setRecommendations(data.recommendations || []);
        setSavings(data.monthlySavings || 0);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadAiAudit = async () => {
    if (!activeAccount) return;
    setLoadingAi(true);
    setAiReport('');
    try {
      const res = await fetchWithAuth(`/recommendations/audit/${activeAccount.id}`);
      if (res.ok) {
        const data = await res.text();
        setAiReport(data);
      }
    } catch (e) {
      setAiReport('Failed to compile GenAI FinOps report. Please verify connection to Ollama/Heuristic fallback.');
    } finally {
      setLoadingAi(false);
    }
  };

  useEffect(() => {
    loadRecommendations();
    setAiReport('');
  }, [activeAccount]);

  const handleApply = async (id) => {
    setApplyingId(id);
    try {
      const res = await fetchWithAuth(`/recommendations/apply/${id}`, { method: 'POST' });
      if (res.ok) {
        // Find recommendation to deduct savings
        const rec = recommendations.find(r => r.id === id);
        if (rec) {
          setSavings(prev => prev - rec.estimatedSavings);
        }
        
        // Remove from list after brief delay for animation
        setTimeout(() => {
          setRecommendations(prev => prev.filter(r => r.id !== id));
        }, 800);
      }
    } catch (e) {
      alert("Error applying optimization: " + e.message);
    } finally {
      setApplyingId(null);
    }
  };

  const handleIgnore = async (id) => {
    setIgnoringId(id);
    try {
      const res = await fetchWithAuth(`/recommendations/ignore/${id}`, { method: 'POST' });
      if (res.ok) {
        setTimeout(() => {
          setRecommendations(prev => prev.filter(r => r.id !== id));
        }, 500);
      }
    } catch (e) {
      alert(e.message);
    } finally {
      setIgnoringId(null);
    }
  };

  const toggleExpand = (id) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  // Custom Simple Markdown Parser for the AI audit report
  const renderMarkdown = (text) => {
    if (!text) return null;
    const lines = text.split('\n');
    let inTable = false;
    let inList = false;
    let inCode = false;
    let codeContent = [];

    return lines.map((line, i) => {
      // Code Blocks
      if (line.trim().startsWith('```')) {
        if (inCode) {
          inCode = false;
          const code = codeContent.join('\n');
          codeContent = [];
          return (
            <pre key={i} style={codeBlockStyle}>
              <code>{code}</code>
            </pre>
          );
        } else {
          inCode = true;
          return null;
        }
      }
      if (inCode) {
        codeContent.push(line);
        return null;
      }

      // Headers
      if (line.startsWith('# ')) {
        return <h1 key={i} style={{ fontSize: '1.6rem', marginTop: '25px', marginBottom: '15px', color: 'white', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>{line.replace('# ', '')}</h1>;
      }
      if (line.startsWith('## ')) {
        return <h2 key={i} style={{ fontSize: '1.3rem', marginTop: '22px', marginBottom: '12px', color: 'var(--color-primary)' }}>{line.replace('## ', '')}</h2>;
      }
      if (line.startsWith('### ')) {
        return <h3 key={i} style={{ fontSize: '1.1rem', marginTop: '18px', marginBottom: '8px', color: 'white' }}>{line.replace('### ', '')}</h3>;
      }

      // Blockquotes
      if (line.startsWith('> ')) {
        return (
          <blockquote key={i} style={blockquoteStyle}>
            {line.replace('> ', '')}
          </blockquote>
        );
      }

      // Tables
      if (line.trim().startsWith('|') && line.includes('---')) {
        return null; // Skip table header dividers
      }
      if (line.trim().startsWith('|')) {
        const cols = line.split('|').map(c => c.trim()).filter((c, idx, arr) => idx > 0 && idx < arr.length - 1);
        if (i === 0 || !inTable) {
          inTable = true;
        }
        return (
          <div key={i} style={{ display: 'flex', background: 'rgba(255,255,255,0.01)', borderBottom: '1px solid var(--border-color)', padding: '10px 14px', fontSize: '0.85rem' }}>
            {cols.map((col, idx) => (
              <span key={idx} style={{ flex: 1, fontWeight: col.includes('**') ? 700 : 400 }}>
                {col.replace(/\*\*/g, '')}
              </span>
            ))}
          </div>
        );
      }
      inTable = false;

      // Bullet points
      if (line.trim().startsWith('- ')) {
        // Clean bold marks
        const boldText = line.replace('- ', '').split('**');
        const renderedText = boldText.map((part, index) => 
          index % 2 === 1 ? <strong key={index} style={{ color: 'white' }}>{part}</strong> : part
        );

        return (
          <div key={i} style={{ display: 'flex', gap: '8px', margin: '6px 0 6px 15px', fontSize: '0.88rem', lineHeight: 1.5 }}>
            <span style={{ color: 'var(--color-primary)' }}>•</span>
            <span>{renderedText}</span>
          </div>
        );
      }

      // Empty Lines
      if (!line.trim()) return <div key={i} style={{ height: '10px' }} />;

      // Normal Paragraphs
      const boldText = line.split('**');
      const renderedText = boldText.map((part, index) => 
        index % 2 === 1 ? <strong key={index} style={{ color: 'white' }}>{part}</strong> : part
      );
      return <p key={i} style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '8px' }}>{renderedText}</p>;
    });
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Header */}
      <div style={headerContainerStyle}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '6px' }}>AI Cost Optimization Recommendations</h1>
          <p style={{ color: 'var(--text-muted)' }}>
            Review scanned cost rules anomalies and trigger generative FinOps audits.
          </p>
        </div>

        {/* View Mode Toggles */}
        <div style={viewToggleContainer}>
          <button 
            className={`btn ${viewMode === 'cards' ? 'btn-primary' : 'btn-secondary'}`}
            style={toggleButtonStyle}
            onClick={() => setViewMode('cards')}
          >
            <Lightbulb size={14} /> Rule Cards ({recommendations.length})
          </button>
          <button 
            className={`btn ${viewMode === 'ai-audit' ? 'btn-primary' : 'btn-secondary'}`}
            style={toggleButtonStyle}
            onClick={() => {
              setViewMode('ai-audit');
              if (!aiReport) loadAiAudit();
            }}
          >
            <FileText size={14} /> GenAI Audit Report
          </button>
        </div>
      </div>

      {!activeAccount ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '40px' }}>
          No environment connected. Connect an account in AWS Integration first.
        </div>
      ) : (
        <>
          {/* Main Card mode */}
          {viewMode === 'cards' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              {/* Savings Panel */}
              <div className="glass-card" style={savingsPanelStyle}>
                <div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase' }}>POTENTIAL MONTHLY SAVINGS</div>
                  <h2 style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--color-success)', marginTop: '4px', fontFamily: 'var(--font-heading)' }}>
                    {formatPrice(savings)}
                  </h2>
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', maxWidth: '400px', textAlign: 'right' }}>
                  Applying these recommendations immediately lowers your baseline cloud run rate by executing sizing downgrades or deleting inactive assets.
                </div>
              </div>

              {/* Recommendation Cards */}
              {loading ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>Loading recommendations...</div>
              ) : recommendations.length === 0 ? (
                <div className="glass-card" style={{ textAlign: 'center', padding: '50px 20px', color: 'var(--text-muted)' }}>
                  ✨ <strong>Zero Waste Detected!</strong> Your cloud environment conforms perfectly to optimization guidelines.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {recommendations.map(rec => {
                    const isExpanded = expandedId === rec.id;
                    const isApplying = applyingId === rec.id;
                    const isIgnoring = ignoringId === rec.id;
                    
                    return (
                      <div 
                        key={rec.id} 
                        className="glass-card" 
                        style={{ 
                          padding: '20px 24px', 
                          borderLeft: rec.priority === 'HIGH' ? '4px solid var(--color-danger)' : rec.priority === 'MEDIUM' ? '4px solid var(--color-warning)' : '4px solid var(--border-color)',
                          transition: 'all 0.5s ease',
                          opacity: isApplying || isIgnoring ? 0.3 : 1,
                          transform: isApplying ? 'scale(0.96) translateY(-10px)' : 'none'
                        }}
                      >
                        {/* Top row */}
                        <div style={cardHeaderRowStyle}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <span style={getTypeLabelStyle(rec.resourceType)}>{rec.resourceType}</span>
                            <span className={`badge ${rec.priority === 'HIGH' ? 'badge-high' : rec.priority === 'MEDIUM' ? 'badge-medium' : 'badge-low'}`}>
                              {rec.priority}
                            </span>
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 600 }}>{rec.action}</h3>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                            <div style={{ textAlign: 'right' }}>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>EST. SAVINGS</span>
                              <div style={{ color: 'var(--color-success)', fontWeight: 800, fontSize: '1.15rem' }}>
                                {formatPrice(rec.estimatedSavings)}/mo
                              </div>
                            </div>
                            
                            <button 
                              onClick={() => toggleExpand(rec.id)}
                              style={expandButtonStyle}
                            >
                              {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                            </button>
                          </div>
                        </div>

                        {/* Expandable description */}
                        {isExpanded && (
                          <div className="animate-fade-in" style={expandedSectionStyle}>
                            <div style={{ marginBottom: '15px' }}>
                              <h4 style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '5px', textTransform: 'uppercase' }}>FinOps Analysis Rationale</h4>
                              <p style={{ fontSize: '0.88rem', color: 'var(--text-main)', lineHeight: 1.5 }}>{rec.rationale}</p>
                            </div>
                            
                            <div style={{ marginBottom: '20px' }}>
                              <h4 style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '5px', textTransform: 'uppercase' }}>Target Resource Affected</h4>
                              <span style={{ fontSize: '0.85rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', padding: '4px 8px', borderRadius: '5px', fontFamily: 'monospace' }}>
                                {rec.resourceId}
                              </span>
                            </div>

                            {/* Actions */}
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid var(--border-color)', paddingTop: '15px' }}>
                              <button 
                                onClick={() => handleIgnore(rec.id)}
                                className="btn btn-secondary" 
                                style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                                disabled={isIgnoring || isApplying}
                              >
                                <X size={14} /> {isIgnoring ? 'Ignoring...' : 'Ignore Recommendation'}
                              </button>
                              
                              <button 
                                onClick={() => handleApply(rec.id)}
                                className="btn btn-success" 
                                style={{ padding: '8px 20px', fontSize: '0.85rem' }}
                                disabled={isApplying || isIgnoring}
                              >
                                {isApplying ? <Check size={14} className="checkmark-pop" /> : <Play size={14} />}
                                {isApplying ? 'Applying Optimization...' : 'Simulate Fix'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* GenAI Report Mode */}
          {viewMode === 'ai-audit' && (
            <div className="glass-card animate-fade-in" style={{ padding: '30px 40px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid var(--border-color)', paddingBottom: '15px' }}>
                <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FileText size={20} color="var(--color-primary)" /> Llama3 FinOps Audit Report
                </h2>

                <button 
                  onClick={loadAiAudit} 
                  className="btn btn-secondary"
                  style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                  disabled={loadingAi}
                >
                  <RefreshCw size={12} className={loadingAi ? 'spin' : ''} /> {loadingAi ? 'Regenerating...' : 'Regenerate'}
                </button>
              </div>

              {loadingAi ? (
                <div style={{ textAlign: 'center', padding: '80px 20px' }}>
                  <div style={{ width: '40px', height: '40px', border: '3px solid var(--border-color)', borderTopColor: 'var(--color-primary)', borderRadius: '50%', display: 'inline-block', animation: 'spin 1s linear infinite', marginBottom: '15px' }}></div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>AI Expert is auditing your infrastructure and sizing metrics...</div>
                </div>
              ) : (
                <div style={{ color: 'var(--text-main)' }}>
                  {renderMarkdown(aiReport)}
                </div>
              )}
            </div>
          )}
        </>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .spin {
          animation: spin 1s linear infinite;
        }
        @keyframes checkmarkPop {
          0% { transform: scale(0); }
          50% { transform: scale(1.3); }
          100% { transform: scale(1); }
        }
        .checkmark-pop {
          animation: checkmarkPop 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
        }
      `}</style>
    </div>
  );
}

const headerContainerStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  flexWrap: 'wrap',
  gap: '15px'
};

const viewToggleContainer = {
  background: 'var(--bg-secondary)',
  border: '1px solid var(--border-color)',
  padding: '4px',
  borderRadius: '10px',
  display: 'flex',
  gap: '4px'
};

const toggleButtonStyle = {
  padding: '8px 16px',
  fontSize: '0.82rem',
  borderRadius: '8px'
};

const savingsPanelStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  background: 'rgba(16, 185, 129, 0.03)',
  border: '1px solid rgba(16, 185, 129, 0.15)',
  padding: '24px 30px'
};

const cardHeaderRowStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: '15px'
};

const getTypeLabelStyle = (type) => {
  let bg = 'rgba(255, 255, 255, 0.05)';
  let color = 'white';
  
  if (type === 'EC2') { bg = 'rgba(14, 165, 233, 0.1)'; color = 'var(--color-primary)'; }
  else if (type === 'EBS') { bg = 'rgba(245, 158, 11, 0.1)'; color = 'var(--color-warning)'; }
  else if (type === 'RDS') { bg = 'rgba(16, 185, 129, 0.1)'; color = 'var(--color-success)'; }
  else if (type === 'S3') { bg = 'rgba(168, 85, 247, 0.1)'; color = '#a855f7'; }
  else if (type === 'EIP') { bg = 'rgba(236, 72, 153, 0.1)'; color = '#ec4899'; }

  return {
    background: bg,
    color: color,
    padding: '3px 8px',
    borderRadius: '4px',
    fontSize: '0.72rem',
    fontWeight: 700,
    letterSpacing: '0.05em'
  };
};

const expandButtonStyle = {
  background: 'transparent',
  border: 'none',
  color: 'var(--text-muted)',
  cursor: 'pointer',
  padding: '4px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'color 0.2s ease'
};

const expandedSectionStyle = {
  marginTop: '20px',
  paddingTop: '20px',
  borderTop: '1px solid var(--border-color)'
};

const blockquoteStyle = {
  borderLeft: '4px solid var(--color-primary)',
  background: 'rgba(14, 165, 233, 0.03)',
  padding: '12px 16px',
  margin: '15px 0',
  borderRadius: '0 8px 8px 0',
  color: 'white',
  fontSize: '0.9rem',
  fontStyle: 'italic'
};

const codeBlockStyle = {
  background: '#070a13',
  border: '1px solid var(--border-color)',
  padding: '14px 18px',
  borderRadius: '8px',
  fontFamily: 'monospace',
  overflowX: 'auto',
  margin: '15px 0',
  fontSize: '0.85rem',
  color: '#e2e8f0',
  lineHeight: 1.4
};
