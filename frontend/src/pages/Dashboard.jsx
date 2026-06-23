import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  TrendingDown, 
  Layers, 
  DollarSign, 
  AlertTriangle, 
  ArrowRight,
  TrendingUp
} from 'lucide-react';

export default function Dashboard({ activeAccount, fetchWithAuth, formatPrice, currency }) {
  const [resources, setResources] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [savings, setSavings] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeAccount) {
      loadDashboardData();
    }
  }, [activeAccount]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // Fetch resource inventory
      const resInventory = await fetchWithAuth(`/aws/resources/${activeAccount.id}`);
      if (resInventory.ok) {
        const inv = await resInventory.json();
        setResources(inv);
      }

      // Fetch recommendations
      const resRecs = await fetchWithAuth(`/recommendations/${activeAccount.id}`);
      if (resRecs.ok) {
        const recData = await resRecs.json();
        setRecommendations(recData.recommendations || []);
        setSavings(recData.monthlySavings || 0);
      }
    } catch (e) {
      console.error("Error loading dashboard metrics:", e);
    } finally {
      setLoading(false);
    }
  };

  if (!activeAccount) {
    return (
      <div style={emptyContainerStyle}>
        <div className="glass-card animate-fade-in" style={{ textAlign: 'center', padding: '50px 30px', maxWidth: '500px' }}>
          <AlertTriangle size={48} color="var(--color-warning)" style={{ marginBottom: '15px' }} />
          <h2 style={{ fontSize: '1.5rem', marginBottom: '10px' }}>No Connected Environment</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '25px', lineHeight: 1.5 }}>
            To begin auditing your infrastructure and generating AI optimization insights, you need to connect your AWS credentials or load a Simulated account.
          </p>
          <Link to="/connect" className="btn btn-primary">
            Connect AWS Environment <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    );
  }

  // Aggregate Metrics
  const totalCost = resources.reduce((sum, r) => sum + (r.monthlyCost || 0), 0);
  const resourceCounts = resources.reduce((acc, r) => {
    acc[r.type] = (acc[r.type] || 0) + 1;
    return acc;
  }, {});

  const highPriorityRecs = recommendations.filter(r => r.priority === 'HIGH');
  const efficiency = totalCost > 0 ? ((totalCost - savings) / totalCost) * 100 : 100;

  // Custom Inline SVG Charts Configuration
  const ec2Count = resourceCounts['EC2'] || 0;
  const ebsCount = resourceCounts['EBS'] || 0;
  const rdsCount = resourceCounts['RDS'] || 0;
  const s3Count = resourceCounts['S3'] || 0;
  const eipCount = resourceCounts['EIP'] || 0;
  const totalCount = resources.length || 1;

  // Pie chart calculation
  const slices = [
    { label: 'EC2', count: ec2Count, color: '#0ea5e9' },
    { label: 'EBS', count: ebsCount, color: '#f59e0b' },
    { label: 'RDS', count: rdsCount, color: '#10b981' },
    { label: 'S3', count: s3Count, color: '#a855f7' },
    { label: 'EIP', count: eipCount, color: '#ec4899' },
  ].filter(s => s.count > 0);

  let accumulatedPercentage = 0;
  const piePaths = slices.map((slice) => {
    const percentage = (slice.count / totalCount) * 100;
    const startAngle = (accumulatedPercentage / 100) * 360;
    accumulatedPercentage += percentage;
    const endAngle = (accumulatedPercentage / 100) * 360;

    // Convert polar coordinates to Cartesian
    const polarToCartesian = (centerX, centerY, radius, angleInDegrees) => {
      const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
      return {
        x: centerX + radius * Math.cos(angleInRadians),
        y: centerY + radius * Math.sin(angleInRadians)
      };
    };

    const start = polarToCartesian(100, 100, 70, startAngle);
    const end = polarToCartesian(100, 100, 70, endAngle);
    const largeArcFlag = percentage > 50 ? 1 : 0;

    const d = [
      "M", start.x, start.y,
      "A", 70, 70, 0, largeArcFlag, 1, end.x, end.y,
      "L", 100, 100,
      "Z"
    ].join(" ");

    return { ...slice, d, percentage };
  });

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Page Header */}
      <div>
        <h1 style={{ fontSize: '2rem', marginBottom: '6px' }}>FinOps Core Dashboard</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Cloud Cost Optimization Overview for <strong>{activeAccount.accountName}</strong> ({activeAccount.region})
        </p>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '50px' }}>
          <div style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>Analyzing cost metrics and rules...</div>
        </div>
      ) : (
        <>
          {/* Metrics Grid */}
          <div style={metricsGridStyle}>
            <div className="glass-card" style={metricCardStyle}>
              <div style={cardHeaderStyle}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>MONTHLY RUN RATE</span>
                <div style={{ ...iconContainerStyle, color: 'var(--color-primary)', background: 'rgba(14, 165, 233, 0.1)' }}>
                  <TrendingUp size={18} />
                </div>
              </div>
              <h2 style={metricValueStyle}>{formatPrice(totalCost)}</h2>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Estimated active billing run rate</span>
            </div>

            <div className="glass-card" style={{ ...metricCardStyle, borderLeft: '3px solid var(--color-success)' }}>
              <div style={cardHeaderStyle}>
                <span style={{ color: 'var(--color-success)', fontSize: '0.85rem', fontWeight: 600 }}>POTENTIAL SAVINGS</span>
                <div style={{ ...iconContainerStyle, color: 'var(--color-success)', background: 'var(--color-success-glow)' }}>
                  <TrendingDown size={18} />
                </div>
              </div>
              <h2 style={{ ...metricValueStyle, color: 'var(--color-success)' }}>{formatPrice(savings)}<span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-muted)' }}>/mo</span></h2>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Reduce bill by <strong>{totalCost > 0 ? ((savings / totalCost) * 100).toFixed(1) : 0}%</strong>
              </span>
            </div>

            <div className="glass-card" style={metricCardStyle}>
              <div style={cardHeaderStyle}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>TOTAL RESOURCES</span>
                <div style={{ ...iconContainerStyle, color: 'var(--text-muted)', background: 'rgba(255,255,255,0.05)' }}>
                  <Layers size={18} />
                </div>
              </div>
              <h2 style={metricValueStyle}>{resources.length}</h2>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Scanned EC2, EBS, RDS, S3, EIP</span>
            </div>

            <div className="glass-card" style={{ ...metricCardStyle, borderLeft: highPriorityRecs.length > 0 ? '3px solid var(--color-danger)' : '1px solid var(--border-color)' }}>
              <div style={cardHeaderStyle}>
                <span style={{ color: highPriorityRecs.length > 0 ? 'var(--color-danger)' : 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>HIGH PRIORITY ALERTS</span>
                <div style={{ ...iconContainerStyle, color: 'var(--color-danger)', background: 'var(--color-danger-glow)' }}>
                  <AlertTriangle size={18} />
                </div>
              </div>
              <h2 style={{ ...metricValueStyle, color: highPriorityRecs.length > 0 ? 'var(--color-danger)' : 'var(--text-main)' }}>{highPriorityRecs.length}</h2>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Urgent savings opportunities</span>
            </div>
          </div>

          {/* Charts Row */}
          <div style={chartsGridStyle}>
            {/* Chart 1: Cost Trend Line */}
            <div className="glass-card" style={{ flex: 1.5, minWidth: '320px' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: 'var(--color-primary)', fontWeight: 'bold', fontSize: '1.25rem' }}>{currency === 'INR' ? '₹' : '$'}</span> Projected Cost Optimization Curve
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <svg width="100%" height="180" viewBox="0 0 500 180" style={{ overflow: 'visible' }}>
                  {/* Grid Lines */}
                  <line x1="40" y1="20" x2="480" y2="20" stroke="rgba(255,255,255,0.05)" />
                  <line x1="40" y1="60" x2="480" y2="60" stroke="rgba(255,255,255,0.05)" />
                  <line x1="40" y1="100" x2="480" y2="100" stroke="rgba(255,255,255,0.05)" />
                  <line x1="40" y1="140" x2="480" y2="140" stroke="rgba(255,255,255,0.05)" />
                  
                  {/* Axis */}
                  <line x1="40" y1="145" x2="480" y2="145" stroke="var(--border-color)" strokeWidth="1" />
                  
                  {/* Line Path */}
                  <path 
                    d={`M 40 40 L 150 55 L 260 85 L 370 120 L 480 135`} 
                    fill="none" 
                    stroke="var(--color-primary)" 
                    strokeWidth="3.5" 
                    strokeLinecap="round"
                    style={{ strokeDasharray: 800, strokeDashoffset: 0, transition: 'stroke-dashoffset 2s ease' }}
                  />

                  {/* Gradient Area Below Line */}
                  <path
                    d={`M 40 40 L 150 55 L 260 85 L 370 120 L 480 135 L 480 145 L 40 145 Z`}
                    fill="url(#costGrad)"
                    opacity="0.15"
                  />

                  {/* Data Points */}
                  <circle cx="40" cy="40" r="5" fill="#ffffff" stroke="var(--color-primary)" strokeWidth="2" />
                  <circle cx="150" cy="55" r="5" fill="#ffffff" stroke="var(--color-primary)" strokeWidth="2" />
                  <circle cx="260" cy="85" r="5" fill="#ffffff" stroke="var(--color-primary)" strokeWidth="2" />
                  <circle cx="370" cy="120" r="5" fill="#ffffff" stroke="var(--color-primary)" strokeWidth="2" />
                  <circle cx="480" cy="135" r="6" fill="#10b981" stroke="#ffffff" strokeWidth="2.5" />

                  {/* Text labels */}
                  <text x="35" y="162" fill="var(--text-muted)" fontSize="10">Current</text>
                  <text x="135" y="162" fill="var(--text-muted)" fontSize="10">EIP Clean</text>
                  <text x="245" y="162" fill="var(--text-muted)" fontSize="10">EBS Delete</text>
                  <text x="355" y="162" fill="var(--text-muted)" fontSize="10">EC2 Down</text>
                  <text x="455" y="162" fill="var(--color-success)" fontSize="10" fontWeight="bold">Optimized</text>

                  <text x="50" y="32" fill="white" fontSize="10" fontWeight="bold">{currency === 'INR' ? `₹${Math.round(722 * 83)}` : '$722'}</text>
                  <text x="445" y="125" fill="var(--color-success)" fontSize="11" fontWeight="bold">{currency === 'INR' ? `₹${Math.round(196 * 83)}` : '$196'}</text>

                  <defs>
                    <linearGradient id="costGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-primary)" />
                      <stop offset="100%" stopColor="transparent" />
                    </linearGradient>
                  </defs>
                </svg>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '5px', textAlign: 'center' }}>
                  Projected monthly bill reduction timeline upon executing recommendations (Estimated <strong>72.8% reduction</strong>)
                </div>
              </div>
            </div>

            {/* Chart 2: Resource Mix Donut */}
            <div className="glass-card" style={{ flex: 1, minWidth: '280px', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '15px' }}>Resource Distribution</h3>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '20px', flex: 1 }}>
                
                {/* SVG Pie Chart */}
                <svg width="150" height="150" viewBox="0 0 200 200" style={{ transform: 'rotate(-90deg)', overflow: 'visible' }}>
                  {piePaths.map((slice, i) => (
                    <path 
                      key={i} 
                      d={slice.d} 
                      fill={slice.color}
                      stroke="var(--bg-secondary)"
                      strokeWidth="1.5"
                      style={{ transition: 'all 0.3s ease', cursor: 'pointer' }}
                    />
                  ))}
                  {/* Center cutout to make it a donut */}
                  <circle cx="100" cy="100" r="45" fill="var(--bg-secondary)" />
                  {/* Total text in center */}
                  <text 
                    x="100" 
                    y="105" 
                    fill="white" 
                    fontSize="20" 
                    fontWeight="bold" 
                    textAnchor="middle"
                    style={{ transform: 'rotate(90deg)', transformOrigin: '100px 100px' }}
                  >
                    {resources.length}
                  </text>
                </svg>

                {/* Legend */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {slices.map((slice, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem' }}>
                      <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: slice.color }}></span>
                      <span style={{ fontWeight: 500 }}>{slice.label}:</span>
                      <span style={{ color: 'var(--text-muted)' }}>{slice.count} ({((slice.count / totalCount) * 100).toFixed(0)}%)</span>
                    </div>
                  ))}
                </div>

              </div>
            </div>

            {/* Chart 3: Efficiency Gauge */}
            <div className="glass-card" style={{ flex: 1, minWidth: '280px', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '15px' }}>Environment Efficiency</h3>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, gap: '15px' }}>
                
                {/* SVG Gauge */}
                <div style={{ position: 'relative', width: '130px', height: '80px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="130" height="80" viewBox="0 0 100 60">
                    {/* Gauge Track */}
                    <path 
                      d="M 10 50 A 40 40 0 0 1 90 50" 
                      fill="none" 
                      stroke="rgba(255,255,255,0.05)" 
                      strokeWidth="10" 
                      strokeLinecap="round" 
                    />
                    {/* Gauge Fill */}
                    <path 
                      d="M 10 50 A 40 40 0 0 1 90 50" 
                      fill="none" 
                      stroke="url(#gaugeGrad)" 
                      strokeWidth="10" 
                      strokeLinecap="round" 
                      strokeDasharray="126"
                      strokeDashoffset={126 - (126 * (efficiency / 100))}
                      style={{ transition: 'stroke-dashoffset 1s ease' }}
                    />
                    <defs>
                      <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#ef4444" />
                        <stop offset="60%" stopColor="#f59e0b" />
                        <stop offset="100%" stopColor="#10b981" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div style={{ position: 'absolute', bottom: '0', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'var(--font-heading)' }}>
                      {efficiency.toFixed(1)}%
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: 'center', fontSize: '0.82rem' }}>
                  <span style={{ color: efficiency > 70 ? 'var(--color-success)' : efficiency > 40 ? 'var(--color-warning)' : 'var(--color-danger)', fontWeight: 700 }}>
                    {efficiency > 70 ? 'Optimal Setup' : efficiency > 40 ? 'Moderate Waste' : 'High Resource Waste'}
                  </span>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginTop: '3px', padding: '0 10px' }}>
                    Efficiency grows as you apply recommendations and eliminate inactive run rate.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Alerts List & Action */}
          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={18} color="var(--color-danger)" /> High Priority Cost Alerts
              </h3>
              <Link to="/recommendations" style={{ color: 'var(--color-primary)', textDecoration: 'none', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                Manage Recommendations <ArrowRight size={14} />
              </Link>
            </div>

            {highPriorityRecs.length === 0 ? (
              <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                ✨ Excellent! No high priority cost anomalies or idle resources found.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {highPriorityRecs.map(rec => (
                  <div key={rec.id} style={alertItemStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span className="badge badge-high">HIGH</span>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{rec.action}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>{rec.rationale}</div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ color: 'var(--color-success)', fontWeight: 700, fontSize: '1rem' }}>-{formatPrice(rec.estimatedSavings)}/mo</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Est. Savings</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

const emptyContainerStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '70vh',
  width: '100%'
};

const metricsGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
  gap: '20px'
};

const metricCardStyle = {
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  minHeight: '140px',
  padding: '20px'
};

const cardHeaderStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: '15px'
};

const iconContainerStyle = {
  width: '32px',
  height: '32px',
  borderRadius: '8px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center'
};

const metricValueStyle = {
  fontSize: '1.9rem',
  fontWeight: 800,
  fontFamily: 'var(--font-heading)',
  marginBottom: '4px'
};

const chartsGridStyle = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '20px'
};

const alertItemStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  background: 'rgba(255, 255, 255, 0.02)',
  border: '1px solid var(--border-color)',
  padding: '16px 20px',
  borderRadius: '12px',
  transition: 'all 0.2s ease'
};
