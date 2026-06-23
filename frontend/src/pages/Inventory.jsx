import React, { useState, useEffect } from 'react';
import { Search, Filter, RefreshCw, HardDrive, Cpu, Database, DatabaseZap } from 'lucide-react';

export default function Inventory({ activeAccount, fetchWithAuth, formatPrice }) {
  const [resources, setResources] = useState([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [loading, setLoading] = useState(false);

  const loadInventory = async () => {
    if (!activeAccount) return;
    setLoading(true);
    try {
      const res = await fetchWithAuth(`/aws/resources/${activeAccount.id}`);
      if (res.ok) {
        const data = await res.json();
        setResources(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, [activeAccount]);

  const filteredResources = resources.filter(res => {
    const matchesSearch = 
      res.resourceId.toLowerCase().includes(search.toLowerCase()) ||
      (res.resourceName && res.resourceName.toLowerCase().includes(search.toLowerCase()));
    
    const matchesType = filterType === 'ALL' || res.type === filterType;
    
    return matchesSearch && matchesType;
  });

  const totalCost = filteredResources.reduce((sum, r) => sum + (r.monthlyCost || 0), 0);

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '6px' }}>Resource Inventory</h1>
          <p style={{ color: 'var(--text-muted)' }}>
            Comprehensive directory of scanned cloud resources and their active utilization metrics.
          </p>
        </div>
        
        <button 
          onClick={loadInventory} 
          className="btn btn-secondary" 
          disabled={loading || !activeAccount}
          style={{ padding: '10px 16px', fontSize: '0.85rem' }}
        >
          <RefreshCw size={14} className={loading ? 'spin' : ''} />
          {loading ? 'Refreshing...' : 'Refresh Inventory'}
        </button>
      </div>

      {!activeAccount ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '40px' }}>
          No environment connected. Connect an account in AWS Integration first.
        </div>
      ) : (
        <>
          {/* Filters and Search Bar */}
          <div style={filterBarContainerStyle}>
            {/* Search Input */}
            <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
              <Search size={18} style={searchIconStyle} />
              <input 
                type="text" 
                className="form-input" 
                style={{ paddingLeft: '45px' }}
                placeholder="Search by ID or name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* Filter Buttons */}
            <div style={filterButtonsContainerStyle}>
              {['ALL', 'EC2', 'EBS', 'RDS', 'S3', 'EIP'].map(type => (
                <button
                  key={type}
                  className={`btn ${filterType === type ? 'btn-primary' : 'btn-secondary'}`}
                  style={filterButtonStyle}
                  onClick={() => setFilterType(type)}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Statistics summary */}
          <div style={summaryRowStyle}>
            <span>Showing <strong>{filteredResources.length}</strong> resources</span>
            <span>Total Filtered Cost: <strong>{formatPrice(totalCost)}/mo</strong></span>
          </div>

          {/* Resources Table */}
          <div className="glass-card" style={{ padding: '0', overflowX: 'auto', border: '1px solid var(--border-color)' }}>
            <table style={tableStyle}>
              <thead>
                <tr style={tableHeaderRowStyle}>
                  <th style={thStyle}>Type</th>
                  <th style={thStyle}>Resource Name / ID</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Instance/Volume Type</th>
                  <th style={thStyle}>Utilization Metrics</th>
                  <th style={thStyle}>Est. Cost</th>
                </tr>
              </thead>
              <tbody>
                {filteredResources.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                      No resources found matching the criteria.
                    </td>
                  </tr>
                ) : (
                  filteredResources.map((res) => (
                    <tr key={res.id} style={tableRowStyle}>
                      <td style={tdStyle}>
                        <span style={getTypeIconStyle(res.type)}>
                          {res.type}
                        </span>
                      </td>
                      <td style={tdStyle}>
                        <div style={{ fontWeight: 600, color: 'white' }}>
                          {res.resourceName || res.resourceId}
                        </div>
                        {res.resourceName && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px', fontFamily: 'monospace' }}>
                            {res.resourceId}
                          </div>
                        )}
                      </td>
                      <td style={tdStyle}>
                        <span style={getStatusStyle(res.status)}>
                          {res.status}
                        </span>
                      </td>
                      <td style={tdStyle}>
                        <span style={{ fontSize: '0.88rem' }}>{res.instanceType || 'Standard'}</span>
                      </td>
                      <td style={tdStyle}>
                        {renderMetrics(res)}
                      </td>
                      <td style={{ ...tdStyle, fontWeight: 700 }}>
                        {formatPrice(res.monthlyCost)}/mo
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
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
      `}</style>
    </div>
  );
}

const renderMetrics = (res) => {
  if (res.type === 'EC2') {
    const lowCpu = res.cpuUtilization < 10.0;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem' }}>
          <Cpu size={14} color={lowCpu ? 'var(--color-warning)' : 'var(--text-muted)'} />
          <span style={{ color: lowCpu ? 'var(--color-warning)' : 'white', fontWeight: lowCpu ? 700 : 500 }}>
            {res.cpuUtilization?.toFixed(1)}% Avg CPU
          </span>
        </div>
        {lowCpu && res.status === 'running' && (
          <span style={{ fontSize: '0.7rem', color: 'var(--color-warning)' }}>⚠️ Underutilized</span>
        )}
      </div>
    );
  }

  if (res.type === 'EBS') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem' }}>
        <HardDrive size={14} />
        <span>{res.storageSizeGb} GB Storage</span>
      </div>
    );
  }

  if (res.type === 'RDS') {
    const idleDb = res.connectionsCount === 0 && res.cpuUtilization < 5.0;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem' }}>
          <Database size={14} color={idleDb ? 'var(--color-warning)' : 'var(--text-muted)'} />
          <span>{res.cpuUtilization?.toFixed(1)}% CPU | {res.connectionsCount} Conns</span>
        </div>
        {idleDb && (
          <span style={{ fontSize: '0.7rem', color: 'var(--color-warning)' }}>⚠️ Idle Database</span>
        )}
      </div>
    );
  }

  if (res.type === 'S3') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '0.82rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <DatabaseZap size={14} />
          <span>{res.storageSizeGb > 1000 ? `${(res.storageSizeGb/1024).toFixed(1)} TB` : `${res.storageSizeGb} GB`}</span>
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {res.objectCount?.toLocaleString()} Objects
        </div>
      </div>
    );
  }

  return <span style={{ color: 'var(--text-muted)' }}>-</span>;
};

const filterBarContainerStyle = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '20px',
  alignItems: 'center'
};

const searchIconStyle = {
  position: 'absolute',
  left: '15px',
  top: '50%',
  transform: 'translateY(-50%)',
  color: 'var(--text-muted)',
  zIndex: 10
};

const filterButtonsContainerStyle = {
  display: 'flex',
  gap: '8px',
  overflowX: 'auto'
};

const filterButtonStyle = {
  padding: '10px 16px',
  fontSize: '0.85rem'
};

const summaryRowStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  fontSize: '0.88rem',
  color: 'var(--text-muted)',
  padding: '0 5px'
};

const tableStyle = {
  width: '100%',
  borderCollapse: 'collapse',
  textAlign: 'left',
  minWidth: '700px'
};

const tableHeaderRowStyle = {
  background: 'rgba(255, 255, 255, 0.02)',
  borderBottom: '1px solid var(--border-color)'
};

const thStyle = {
  padding: '16px 20px',
  fontSize: '0.78rem',
  fontWeight: 600,
  textTransform: 'uppercase',
  color: 'var(--text-muted)',
  letterSpacing: '0.05em'
};

const tableRowStyle = {
  borderBottom: '1px solid var(--border-color)',
  transition: 'background 0.2s ease',
  background: 'transparent'
};

const tdStyle = {
  padding: '18px 20px',
  fontSize: '0.9rem',
  color: 'var(--text-main)',
  verticalAlign: 'middle'
};

const getTypeIconStyle = (type) => {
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
    padding: '4px 10px',
    borderRadius: '6px',
    fontSize: '0.75rem',
    fontWeight: 700,
    letterSpacing: '0.05em'
  };
};

const getStatusStyle = (status) => {
  const norm = status ? status.toLowerCase() : '';
  let color = 'var(--text-muted)';
  
  if (norm === 'running' || norm === 'in-use' || norm === 'active' || norm === 'available') {
    color = 'var(--color-success)';
  } else if (norm === 'stopped' || norm === 'unassociated') {
    color = 'var(--color-danger)';
  }

  return {
    color: color,
    fontWeight: 600,
    fontSize: '0.85rem'
  };
};
