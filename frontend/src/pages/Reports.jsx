import React, { useState, useEffect } from 'react';
import { FileText, Download, Calendar, RefreshCw, Layers, DollarSign } from 'lucide-react';

export default function Reports({ activeAccount, fetchWithAuth, formatPrice }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  const loadReportsHistory = async () => {
    if (!activeAccount) return;
    setLoading(true);
    try {
      const res = await fetchWithAuth(`/reports/history/${activeAccount.id}`);
      if (res.ok) {
        const data = await res.json();
        setReports(data);
      }
    } catch (e) {
      console.error("Failed to load reports:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReportsHistory();
  }, [activeAccount]);

  const handleGenerateReport = async () => {
    setGenerating(true);
    try {
      const res = await fetchWithAuth(`/reports/generate/${activeAccount.id}`, {
        method: 'POST'
      });
      if (res.ok) {
        alert("Cost Optimization Report PDF compiled and saved successfully!");
        await loadReportsHistory();
      } else {
        alert("Failed to compile report.");
      }
    } catch (e) {
      alert("Error compiling report: " + e.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadReport = async (reportId, reportName) => {
    try {
      const res = await fetchWithAuth(`/reports/download/${reportId}`);
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${reportName}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      } else {
        alert("Report file download failed.");
      }
    } catch (e) {
      alert("Error downloading report: " + e.message);
    }
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '6px' }}>FinOps PDF Cost Reports</h1>
          <p style={{ color: 'var(--text-muted)' }}>
            Compile and download official printable cost optimization and resource audit reports.
          </p>
        </div>

        <button 
          onClick={handleGenerateReport}
          className="btn btn-primary"
          style={{ padding: '12px 20px' }}
          disabled={generating || !activeAccount}
        >
          <RefreshCw size={16} className={generating ? 'spin' : ''} />
          {generating ? 'Compiling Report...' : 'Compile Optimization Report'}
        </button>
      </div>

      {!activeAccount ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '40px' }}>
          No environment connected. Connect an account in AWS Integration first.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <h2 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={18} color="var(--color-primary)" /> Historical Cost Reports
          </h2>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>Loading reports...</div>
          ) : reports.length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: '50px 20px', color: 'var(--text-muted)' }}>
              No reports have been compiled yet. Click <strong>Compile Optimization Report</strong> above to generate your first PDF audit.
            </div>
          ) : (
            <div style={reportsGridStyle}>
              {reports.map(report => (
                <div key={report.id} className="glass-card" style={reportCardStyle}>
                  <div style={reportHeaderStyle}>
                    <div style={iconContainerStyle}>
                      <FileText size={22} color="var(--color-primary)" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '0.98rem', fontWeight: 600, wordBreak: 'break-all' }}>{report.reportName}</h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                        <Calendar size={12} />
                        {new Date(report.generatedAt).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div style={reportStatsStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Layers size={14} color="var(--text-muted)" />
                      <span style={{ fontSize: '0.85rem' }}>{report.totalResources} Resources Scanned</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                      <DollarSign size={14} color="var(--color-success)" />
                      <span style={{ fontSize: '0.85rem', color: 'var(--color-success)', fontWeight: 600 }}>
                        {formatPrice(report.estimatedSavings)}/mo savings
                      </span>
                    </div>
                  </div>

                  <button 
                    onClick={() => handleDownloadReport(report.id, report.reportName)}
                    className="btn btn-secondary"
                    style={{ width: '100%', padding: '10px', fontSize: '0.85rem' }}
                  >
                    <Download size={14} /> Download PDF Report
                  </button>
                </div>
              ))}
            </div>
          )}

        </div>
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

const reportsGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
  gap: '20px'
};

const reportCardStyle = {
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  minHeight: '210px',
  padding: '20px'
};

const reportHeaderStyle = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: '12px',
  marginBottom: '15px'
};

const iconContainerStyle = {
  background: 'rgba(14, 165, 233, 0.08)',
  width: '40px',
  height: '40px',
  borderRadius: '8px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0
};

const reportStatsStyle = {
  borderTop: '1px solid var(--border-color)',
  borderBottom: '1px solid var(--border-color)',
  padding: '12px 0',
  marginBottom: '18px'
};
