import React, { useState, useEffect } from 'react';
import { 
  Key, 
  MapPin, 
  Tag, 
  ShieldAlert, 
  RefreshCw, 
  Check, 
  Server, 
  FileText,
  HelpCircle
} from 'lucide-react';

export default function AwsConnect({ activeAccount, fetchWithAuth, onAccountAdded }) {
  const [accountName, setAccountName] = useState('');
  const [region, setRegion] = useState('us-east-1');
  const [accessKey, setAccessKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [isMock, setIsMock] = useState(true); // default to true to allow easy user testing
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [scanningId, setScanningId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const regions = [
    { code: 'us-east-1', name: 'US East (N. Virginia)' },
    { code: 'us-east-2', name: 'US East (Ohio)' },
    { code: 'us-west-2', name: 'US West (Oregon)' },
    { code: 'eu-west-1', name: 'Europe (Ireland)' },
    { code: 'ap-south-1', name: 'Asia Pacific (Mumbai)' },
    { code: 'ap-northeast-1', name: 'Asia Pacific (Tokyo)' }
  ];

  const loadConnectedAccounts = async () => {
    try {
      const res = await fetchWithAuth('/aws/accounts');
      if (res.ok) {
        const data = await res.json();
        setAccounts(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadConnectedAccounts();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const res = await fetchWithAuth('/aws/connect', {
        method: 'POST',
        body: JSON.stringify({
          accountName,
          region,
          accessKey: isMock ? 'mock' : accessKey,
          secretKey: isMock ? 'mock' : secretKey,
          mock: isMock
        })
      });

      if (res.ok) {
        setSuccess('AWS account successfully connected! Running initial FinOps resource scan...');
        setAccountName('');
        setAccessKey('');
        setSecretKey('');
        await loadConnectedAccounts();
        await onAccountAdded(); // trigger parent reload of accounts
      } else {
        const msg = await res.text();
        setError(msg || 'Failed to connect AWS Account.');
      }
    } catch (err) {
      setError(err.message || 'Error occurred during connection request.');
    } finally {
      setLoading(false);
    }
  };

  const handleScanNow = async (accountId) => {
    setScanningId(accountId);
    try {
      const res = await fetchWithAuth(`/aws/scan/${accountId}`, { method: 'POST' });
      if (res.ok) {
        const txt = await res.text();
        alert(txt);
        await onAccountAdded(); // reload parent
      } else {
        alert('Scanning failed.');
      }
    } catch (err) {
      alert('Error triggering scan: ' + err.message);
    } finally {
      setScanningId(null);
    }
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '2rem', marginBottom: '6px' }}>AWS Account Integration</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Configure real IAM credentials or link mock connectors to simulate cloud resource utilization.
        </p>
      </div>

      <div style={layoutGridStyle}>
        
        {/* Connection Form */}
        <div className="glass-card" style={{ flex: 1.2, minWidth: '320px' }}>
          <h2 style={{ fontSize: '1.2rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Key size={18} color="var(--color-primary)" /> Connect Environment
          </h2>

          {error && <div style={errorStyle}>{error}</div>}
          {success && <div style={successStyle}>{success}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Account Name / Identifier</label>
              <div style={{ position: 'relative' }}>
                <Tag size={18} style={iconStyle} />
                <input 
                  type="text" 
                  className="form-input" 
                  style={{ paddingLeft: '45px' }}
                  placeholder="e.g. AWS-Production-Workspace"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">AWS Target Region</label>
              <div style={{ position: 'relative' }}>
                <MapPin size={18} style={iconStyle} />
                <select 
                  className="form-input" 
                  style={{ paddingLeft: '45px', appearance: 'none', background: 'var(--bg-secondary)', cursor: 'pointer' }}
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                >
                  {regions.map(r => (
                    <option key={r.code} value={r.code}>{r.name} ({r.code})</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Toggle Simulator */}
            <div style={mockToggleContainerStyle}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span style={{ fontWeight: 600, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  Mock/Simulation Mode
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Populates realistic oversized and orphan resources without querying real AWS APIs.
                </span>
              </div>
              <input 
                type="checkbox" 
                style={{ width: '20px', height: '20px', cursor: 'pointer', accentColor: 'var(--color-primary)' }}
                checked={isMock}
                onChange={(e) => setIsMock(e.target.checked)}
              />
            </div>

            {!isMock && (
              <div className="animate-fade-in">
                <div className="form-group">
                  <label className="form-label">AWS Access Key ID</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="AKIAIOSFODNN7EXAMPLE"
                    value={accessKey}
                    onChange={(e) => setAccessKey(e.target.value)}
                    required={!isMock}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '25px' }}>
                  <label className="form-label">AWS Secret Access Key</label>
                  <input 
                    type="password" 
                    className="form-input" 
                    placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
                    value={secretKey}
                    onChange={(e) => setSecretKey(e.target.value)}
                    required={!isMock}
                  />
                </div>

                <div style={securityWarningStyle}>
                  <ShieldAlert size={16} />
                  <span>
                    Your credentials are encrypted in transit and stored locally using AES-128 DB column encryption.
                  </span>
                </div>
              </div>
            )}

            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ width: '100%', padding: '12px', marginTop: '10px' }}
              disabled={loading}
            >
              {loading ? 'Processing Integration...' : 'Integrate & Scan Account'}
            </button>
          </form>
        </div>

        {/* Account List */}
        <div className="glass-card" style={{ flex: 1.5, minWidth: '320px' }}>
          <h2 style={{ fontSize: '1.2rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Server size={18} color="var(--color-primary)" /> Integrated AWS Workspaces
          </h2>

          {accounts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 10px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              No accounts linked. Use the form on the left to add an AWS account to start scanning resources.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              {accounts.map(acc => (
                <div key={acc.id} style={accountItemStyle}>
                  <div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {acc.accountName}
                      <span style={{ fontSize: '0.7rem', background: acc.mock ? 'rgba(14, 165, 233, 0.1)' : 'rgba(16, 185, 129, 0.1)', color: acc.mock ? 'var(--color-primary)' : 'var(--color-success)', border: acc.mock ? '1px solid rgba(14, 165, 233, 0.2)' : '1px solid rgba(16, 185, 129, 0.2)', padding: '2px 8px', borderRadius: '10px', fontWeight: 600 }}>
                        {acc.mock ? 'SIMULATED' : 'LIVE API'}
                      </span>
                    </h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '4px' }}>
                      Region: <strong>{acc.region}</strong> | Database ID: #{acc.id}
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button 
                      onClick={() => handleScanNow(acc.id)}
                      className="btn btn-secondary" 
                      style={{ padding: '8px 14px', fontSize: '0.82rem' }}
                      disabled={scanningId === acc.id}
                    >
                      <RefreshCw size={14} className={scanningId === acc.id ? 'spin' : ''} />
                      {scanningId === acc.id ? 'Scanning...' : 'Scan Now'}
                    </button>
                    {activeAccount?.id === acc.id && (
                      <div style={activeLabelStyle}>
                        <Check size={14} /> Active
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Quick Explainer */}
          <div style={helpSectionStyle}>
            <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <HelpCircle size={14} color="var(--color-primary)" /> Simulation Guide
            </h4>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
              To verify the system's analysis capability, keep <strong>Mock/Simulation Mode</strong> checked. It creates underutilized databases, orphaned disk volumes, and idle instances, enabling full evaluation of the rules, LLM analysis, chatbot queries, and PDF reports without any AWS charges.
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .spin {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
}

const layoutGridStyle = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '30px'
};

const iconStyle = {
  position: 'absolute',
  left: '15px',
  top: '50%',
  transform: 'translateY(-50%)',
  color: 'var(--text-muted)',
  zIndex: 10
};

const mockToggleContainerStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  background: 'rgba(255, 255, 255, 0.02)',
  border: '1px solid var(--border-color)',
  padding: '12px 16px',
  borderRadius: '10px',
  marginBottom: '20px'
};

const securityWarningStyle = {
  background: 'rgba(245, 158, 11, 0.05)',
  border: '1px solid rgba(245, 158, 11, 0.15)',
  color: '#fbbf24',
  padding: '10px 14px',
  borderRadius: '8px',
  display: 'flex',
  alignItems: 'flex-start',
  gap: '8px',
  fontSize: '0.78rem',
  lineHeight: 1.4,
  marginBottom: '20px'
};

const errorStyle = {
  background: 'rgba(239, 68, 68, 0.08)',
  border: '1px solid rgba(239, 68, 68, 0.2)',
  color: '#f87171',
  padding: '12px',
  borderRadius: '8px',
  marginBottom: '20px',
  fontSize: '0.85rem'
};

const successStyle = {
  background: 'rgba(16, 185, 129, 0.08)',
  border: '1px solid rgba(16, 185, 129, 0.2)',
  color: '#34d399',
  padding: '12px',
  borderRadius: '8px',
  marginBottom: '20px',
  fontSize: '0.85rem'
};

const accountItemStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  background: 'rgba(255,255,255,0.01)',
  border: '1px solid var(--border-color)',
  padding: '16px 20px',
  borderRadius: '12px'
};

const activeLabelStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
  fontSize: '0.82rem',
  color: 'var(--color-success)',
  fontWeight: 600,
  padding: '0 8px'
};

const helpSectionStyle = {
  background: 'rgba(14, 165, 233, 0.03)',
  border: '1px solid rgba(14, 165, 233, 0.1)',
  padding: '15px',
  borderRadius: '10px',
  marginTop: '25px'
};
