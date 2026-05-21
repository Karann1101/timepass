import React from 'react';
import './Reports.css';

const mockAuditData = [
  {
    id: 'EMP-4001',
    name: 'Chinmay Rane',
    site: 'Head Office',
    module: 'Safety Hazard Protocol Video',
    timestamp: '2023-10-25 14:32:01',
    status: 'Verified'
  },
  {
    id: 'EMP-4002',
    name: 'Sarah Jenkins',
    site: 'Northern Facility',
    module: 'Module 9 (LMS Content)',
    timestamp: '2023-10-25 15:10:44',
    status: 'Verified'
  },
  {
    id: 'EMP-4003',
    name: 'David Wu',
    site: 'East Wing',
    module: 'Chemical Handling',
    timestamp: '2023-10-25 16:05:12',
    status: 'Pending'
  },
  {
    id: 'EMP-4004',
    name: 'Elena Rostova',
    site: 'Head Office',
    module: 'Module 9 (LMS Content)',
    timestamp: '2023-10-26 09:15:30',
    status: 'Verified'
  },
  {
    id: 'EMP-4005',
    name: 'Marcus Thorne',
    site: 'Southern Plant',
    module: 'Emergency Evacuation',
    timestamp: '2023-10-26 10:45:00',
    status: 'Pending'
  }
];

const Reports = () => {
  return (
    <div className="reports-container">
      <header className="reports-header">
        <h1>Compliance Analytics & Operations</h1>
        <p>Enterprise Training Health & Operational Readiness Overview</p>
      </header>

      {/* Executive Metrics Ribbon */}
      <section className="metrics-ribbon">
        <div className="metric-card">
          <div className="metric-title">Average Completion Rate</div>
          <div className="metric-value-container">
            <span className="metric-value">84%</span>
            <span className="metric-trend positive">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight: '4px'}}>
                <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                <polyline points="17 6 23 6 23 12"></polyline>
              </svg>
              +4.2%
            </span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-title">Certified Personnel</div>
          <div className="metric-value-container">
            <span className="metric-value">1,402</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-title">Pending Compliances</div>
          <div className="metric-value-container">
            <span className="metric-value">42</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-title">Accumulated Training Volume</div>
          <div className="metric-value-container">
            <span className="metric-value">320<span style={{fontSize:'16px', color:'#9CA3AF', marginLeft:'8px'}}>Hours</span></span>
          </div>
        </div>
      </section>

      {/* Responsive Analytics Chart Panels */}
      <section className="charts-panel">
        <div className="chart-card">
          <div className="chart-title">Training Progression Curve</div>
          <div className="svg-container">
            <svg viewBox="0 0 500 300" width="100%" height="100%" preserveAspectRatio="none">
              <defs>
                <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(59, 130, 246, 0.5)" />
                  <stop offset="100%" stopColor="rgba(59, 130, 246, 0)" />
                </linearGradient>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>
              
              {/* Grid Lines */}
              <g stroke="#1F2937" strokeWidth="1" strokeDasharray="4 4">
                {[50, 100, 150, 200, 250].map(y => (
                  <line key={y} x1="40" y1={y} x2="480" y2={y} />
                ))}
                {[100, 180, 260, 340, 420].map(x => (
                  <line key={x} x1={x} y1="20" x2={x} y2="280" />
                ))}
              </g>

              {/* Labels */}
              <g fill="#6B7280" fontSize="10" fontFamily="sans-serif">
                <text x="20" y="55">100</text>
                <text x="25" y="105">80</text>
                <text x="25" y="155">60</text>
                <text x="25" y="205">40</text>
                <text x="25" y="255">20</text>

                <text x="90" y="295">Jan</text>
                <text x="170" y="295">Feb</text>
                <text x="250" y="295">Mar</text>
                <text x="330" y="295">Apr</text>
                <text x="410" y="295">May</text>
              </g>

              {/* Data Area & Line */}
              <path 
                d="M 100 220 C 140 220, 140 180, 180 180 C 220 180, 220 150, 260 120 C 300 90, 300 130, 340 80 C 380 30, 380 60, 420 40 L 420 280 L 100 280 Z" 
                fill="url(#lineGrad)"
              />
              <path 
                d="M 100 220 C 140 220, 140 180, 180 180 C 220 180, 220 150, 260 120 C 300 90, 300 130, 340 80 C 380 30, 380 60, 420 40" 
                fill="none" 
                stroke="#3B82F6" 
                strokeWidth="3" 
                filter="url(#glow)"
              />
              
              {/* Data Points */}
              <g fill="#0B111E" stroke="#3B82F6" strokeWidth="2">
                <circle cx="100" cy="220" r="4" />
                <circle cx="180" cy="180" r="4" />
                <circle cx="260" cy="120" r="4" />
                <circle cx="340" cy="80" r="4" />
                <circle cx="420" cy="40" r="4" />
              </g>
            </svg>
          </div>
        </div>

        <div className="chart-card">
          <div className="chart-title">Compliance Density By Sector</div>
          <div className="svg-container">
            <svg viewBox="0 0 500 300" width="100%" height="100%" preserveAspectRatio="none">
              <defs>
                <linearGradient id="barNormal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4B5563" />
                  <stop offset="100%" stopColor="#374151" />
                </linearGradient>
                <linearGradient id="barHighlight" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B5CF6" />
                  <stop offset="100%" stopColor="#6D28D9" />
                </linearGradient>
                <filter id="highlightGlow">
                  <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>

              {/* Grid Lines */}
              <g stroke="#1F2937" strokeWidth="1" strokeDasharray="4 4">
                {[50, 100, 150, 200, 250].map(y => (
                  <line key={y} x1="40" y1={y} x2="480" y2={y} />
                ))}
              </g>
              <line x1="40" y1="280" x2="480" y2="280" stroke="#374151" strokeWidth="2" />

              {/* Labels */}
              <g fill="#6B7280" fontSize="10" fontFamily="sans-serif">
                <text x="15" y="55">100%</text>
                <text x="20" y="105">80%</text>
                <text x="20" y="155">60%</text>
                <text x="20" y="205">40%</text>
                <text x="20" y="255">20%</text>

                <text x="75" y="295">Mod 1</text>
                <text x="135" y="295">Mod 3</text>
                <text x="195" y="295">Mod 5</text>
                <text x="255" y="295">Mod 7</text>
                <text x="315" y="295" fill="#A78BFA" fontWeight="bold">Mod 9</text>
                <text x="375" y="295">Mod 10</text>
                <text x="435" y="295">Mod 12</text>
              </g>

              {/* Bars */}
              <rect x="70" y="120" width="30" height="160" rx="4" fill="url(#barNormal)" />
              <rect x="130" y="150" width="30" height="130" rx="4" fill="url(#barNormal)" />
              <rect x="190" y="80" width="30" height="200" rx="4" fill="url(#barNormal)" />
              <rect x="250" y="180" width="30" height="100" rx="4" fill="url(#barNormal)" />
              
              {/* Highlighted Bar (Module 9) */}
              <rect x="310" y="50" width="30" height="230" rx="4" fill="url(#barHighlight)" filter="url(#highlightGlow)" />
              <text x="325" y="40" fill="#C4B5FD" fontSize="12" fontWeight="bold" textAnchor="middle">98%</text>

              <rect x="370" y="100" width="30" height="180" rx="4" fill="url(#barNormal)" />
              <rect x="430" y="140" width="30" height="140" rx="4" fill="url(#barNormal)" />
            </svg>
          </div>
        </div>
      </section>

      {/* Granular Compliance Audit Stream */}
      <section className="audit-stream-container">
        <div className="audit-stream-header">
          <h2>Real-Time Compliance Audit Stream</h2>
        </div>
        <div style={{overflowX: 'auto'}}>
          <table className="audit-table">
            <thead>
              <tr>
                <th>Employee ID</th>
                <th>Trainee Full Name</th>
                <th>Assigned Site Group</th>
                <th>Completed Module Asset</th>
                <th>Timestamp Validation</th>
                <th>Status Badge</th>
              </tr>
            </thead>
            <tbody>
              {mockAuditData.map((row, index) => (
                <tr key={index}>
                  <td style={{fontFamily: 'monospace', color: '#9CA3AF'}}>{row.id}</td>
                  <td style={{fontWeight: 500, color: '#F9FAFB'}}>{row.name}</td>
                  <td>{row.site}</td>
                  <td>{row.module}</td>
                  <td style={{color: '#9CA3AF'}}>{row.timestamp}</td>
                  <td>
                    <span className={`status-badge ${row.status.toLowerCase()}`}>
                      <span className={`dot ${row.status.toLowerCase()}`}></span>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default Reports;
