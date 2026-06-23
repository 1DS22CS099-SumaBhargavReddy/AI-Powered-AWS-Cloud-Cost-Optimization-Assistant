import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Cloud, 
  ListOrdered, 
  Lightbulb, 
  MessageSquare, 
  FileText, 
  LogOut,
  Cpu
} from 'lucide-react';

export default function Navbar({ activeAccount, onLogout }) {
  const navigate = useNavigate();

  const handleLogoutClick = () => {
    onLogout();
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      {/* Sidebar Brand Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '35px', padding: '0 5px' }}>
        <div style={{ 
          background: 'linear-gradient(135deg, var(--color-primary) 0%, #0284c7 100%)',
          borderRadius: '8px',
          padding: '6px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 0 15px var(--color-primary-glow)'
        }}>
          <Cpu size={20} color="white" />
        </div>
        <div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, background: 'linear-gradient(to right, #ffffff, #9ca3af)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            FinOps AI
          </h2>
          <span style={{ fontSize: '0.65rem', color: 'var(--color-primary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Optimization Bot
          </span>
        </div>
      </div>

      {/* Connection Status Indicator */}
      {activeAccount ? (
        <div style={{ 
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid var(--border-color)',
          borderRadius: '10px',
          padding: '12px 14px',
          marginBottom: '25px',
          fontSize: '0.85rem'
        }}>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: '4px' }}>CONNECTED AWS ACCOUNT</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
            <span style={{ 
              width: '8px', 
              height: '8px', 
              borderRadius: '50%', 
              backgroundColor: activeAccount.mock ? 'var(--color-success)' : 'var(--color-success)',
              boxShadow: activeAccount.mock ? '0 0 8px var(--color-success)' : '0 0 8px var(--color-success)'
            }}></span>
            <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{activeAccount.accountName}</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px', display: 'flex', justifyContent: 'space-between' }}>
            <span>{activeAccount.region}</span>
            {activeAccount.mock && <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>SIMULATED</span>}
          </div>
        </div>
      ) : (
        <div style={{ 
          background: 'rgba(239, 68, 68, 0.05)',
          border: '1px solid rgba(239, 68, 68, 0.15)',
          borderRadius: '10px',
          padding: '12px 14px',
          marginBottom: '25px',
          fontSize: '0.85rem'
        }}>
          <div style={{ color: 'var(--color-danger)', fontSize: '0.75rem', marginBottom: '4px', fontWeight: 600 }}>AWS NOT INTEGRATED</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 500, color: 'var(--text-muted)' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--color-danger)', boxShadow: '0 0 8px var(--color-danger)' }}></span>
            No account selected
          </div>
        </div>
      )}

      {/* Nav Links */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
        <NavLink 
          to="/dashboard" 
          className={({ isActive }) => `btn btn-secondary ${isActive ? 'active-nav-link' : ''}`}
          style={navLinkStyle}
        >
          <LayoutDashboard size={18} />
          <span>Dashboard</span>
        </NavLink>

        <NavLink 
          to="/connect" 
          className={({ isActive }) => `btn btn-secondary ${isActive ? 'active-nav-link' : ''}`}
          style={navLinkStyle}
        >
          <Cloud size={18} />
          <span>AWS Integration</span>
        </NavLink>

        <NavLink 
          to="/inventory" 
          className={({ isActive }) => `btn btn-secondary ${isActive ? 'active-nav-link' : ''}`}
          style={navLinkStyle}
        >
          <ListOrdered size={18} />
          <span>Resource Inventory</span>
        </NavLink>

        <NavLink 
          to="/recommendations" 
          className={({ isActive }) => `btn btn-secondary ${isActive ? 'active-nav-link' : ''}`}
          style={navLinkStyle}
        >
          <Lightbulb size={18} />
          <span>AI Recommendations</span>
        </NavLink>

        <NavLink 
          to="/chat" 
          className={({ isActive }) => `btn btn-secondary ${isActive ? 'active-nav-link' : ''}`}
          style={navLinkStyle}
        >
          <MessageSquare size={18} />
          <span>FinOps Chatbot</span>
        </NavLink>

        <NavLink 
          to="/reports" 
          className={({ isActive }) => `btn btn-secondary ${isActive ? 'active-nav-link' : ''}`}
          style={navLinkStyle}
        >
          <FileText size={18} />
          <span>Monthly Reports</span>
        </NavLink>
      </nav>

      {/* Logout button */}
      <button 
        onClick={handleLogoutClick}
        className="btn btn-secondary" 
        style={{ ...navLinkStyle, marginTop: 'auto', border: '1px solid rgba(239, 68, 68, 0.1)', color: '#f87171' }}
      >
        <LogOut size={18} />
        <span>Logout</span>
      </button>

      {/* Styling for active links injected directly */}
      <style>{`
        .sidebar nav .btn-secondary {
          background: transparent !important;
          border: 1px solid transparent !important;
          color: var(--text-muted);
          width: 100%;
        }
        .sidebar nav .btn-secondary:hover {
          color: var(--text-main);
          background: rgba(255, 255, 255, 0.03) !important;
        }
        .sidebar nav .active-nav-link {
          background: rgba(14, 165, 233, 0.08) !important;
          border: 1px solid rgba(14, 165, 233, 0.2) !important;
          color: var(--color-primary) !important;
          box-shadow: 0 0 15px rgba(14, 165, 233, 0.04);
        }
      `}</style>
    </aside>
  );
}

const navLinkStyle = {
  justifyContent: 'flex-start',
  padding: '12px 16px',
  borderRadius: '10px',
  transition: 'all 0.2s ease',
  fontSize: '0.9rem'
};
