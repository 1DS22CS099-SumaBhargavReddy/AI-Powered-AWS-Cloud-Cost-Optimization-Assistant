import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AwsConnect from './pages/AwsConnect';
import Inventory from './pages/Inventory';
import Recommendations from './pages/Recommendations';
import FinOpsChatbot from './pages/FinOpsChatbot';
import Reports from './pages/Reports';

const API_BASE = import.meta.env.VITE_API_BASE_URL || (typeof window !== 'undefined' && window.location.port === '5173' ? 'http://localhost:8080/api' : '/api');

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [activeAccount, setActiveAccount] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);

  // Set Authorization header for all API fetches
  const fetchWithAuth = async (url, options = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${url}`, {
      ...options,
      headers,
    });

    if (res.status === 401) {
      // Auto logout on token expiration
      handleLogout();
      throw new Error('Unauthorized/Expired session');
    }

    return res;
  };

  const handleLogin = (jwt) => {
    localStorage.setItem('token', jwt);
    setToken(jwt);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setAccounts([]);
    setActiveAccount(null);
  };

  const [currency, setCurrency] = useState('USD');

  const formatPrice = (usdValue) => {
    if (currency === 'INR') {
      return `₹${(usdValue * 83).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
    }
    return `$${usdValue.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  };

  // Load connected accounts when authenticated
  const loadAccounts = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetchWithAuth('/aws/accounts');
      if (res.ok) {
        const data = await res.json();
        setAccounts(data);
        if (data.length > 0) {
          // Keep active account or fallback to first
          setActiveAccount(prev => {
            const stillExists = data.find(a => a.id === prev?.id);
            return stillExists || data[0];
          });
        }
      }
    } catch (e) {
      console.error("Failed to load AWS accounts:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadAccounts();
    }
  }, [token]);

  return (
    <Router>
      <div className="app-container">
        {token && (
          <Navbar 
            activeAccount={activeAccount} 
            onLogout={handleLogout} 
          />
        )}
        
        <main className="main-content" style={{ marginLeft: token ? '260px' : '0', padding: token ? '40px' : '0' }}>
          {token && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px', gap: '20px', alignItems: 'center' }}>
              {accounts.length > 0 && (
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>SWITCH ENVIRONMENT:</label>
                  <select 
                    value={activeAccount?.id || ''} 
                    onChange={(e) => {
                      const acc = accounts.find(a => a.id === Number(e.target.value));
                      if (acc) setActiveAccount(acc);
                    }}
                    style={{
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      color: 'white',
                      borderRadius: '6px',
                      padding: '6px 12px',
                      fontSize: '0.85rem',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    {accounts.map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.accountName} ({acc.region}) {acc.mock ? '[SIMULATED]' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Currency Selector Toggle */}
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>CURRENCY:</label>
                <div style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  padding: '2px',
                  display: 'flex',
                  gap: '2px'
                }}>
                  <button 
                    onClick={() => setCurrency('USD')}
                    style={{
                      background: currency === 'USD' ? 'var(--color-primary)' : 'transparent',
                      color: currency === 'USD' ? 'white' : 'var(--text-muted)',
                      border: 'none',
                      borderRadius: '4px',
                      padding: '4px 10px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    USD ($)
                  </button>
                  <button 
                    onClick={() => setCurrency('INR')}
                    style={{
                      background: currency === 'INR' ? 'var(--color-primary)' : 'transparent',
                      color: currency === 'INR' ? 'white' : 'var(--text-muted)',
                      border: 'none',
                      borderRadius: '4px',
                      padding: '4px 10px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    INR (₹)
                  </button>
                </div>
              </div>
            </div>
          )}

          <Routes>
            <Route 
              path="/login" 
              element={token ? <Navigate to="/dashboard" /> : <Login onLogin={handleLogin} apiBase={API_BASE} />} 
            />
            <Route 
              path="/register" 
              element={token ? <Navigate to="/dashboard" /> : <Register apiBase={API_BASE} />} 
            />

            {/* Protected Routes */}
            <Route 
              path="/dashboard" 
              element={token ? <Dashboard activeAccount={activeAccount} fetchWithAuth={fetchWithAuth} formatPrice={formatPrice} currency={currency} /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/connect" 
              element={token ? <AwsConnect activeAccount={activeAccount} fetchWithAuth={fetchWithAuth} onAccountAdded={loadAccounts} /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/inventory" 
              element={token ? <Inventory activeAccount={activeAccount} fetchWithAuth={fetchWithAuth} formatPrice={formatPrice} /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/recommendations" 
              element={token ? <Recommendations activeAccount={activeAccount} fetchWithAuth={fetchWithAuth} formatPrice={formatPrice} currency={currency} /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/chat" 
              element={token ? <FinOpsChatbot activeAccount={activeAccount} fetchWithAuth={fetchWithAuth} currency={currency} /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/reports" 
              element={token ? <Reports activeAccount={activeAccount} fetchWithAuth={fetchWithAuth} formatPrice={formatPrice} /> : <Navigate to="/login" />} 
            />

            <Route path="*" element={<Navigate to={token ? "/dashboard" : "/login"} />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}
