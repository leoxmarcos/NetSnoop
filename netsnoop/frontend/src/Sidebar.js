import React, { useState } from 'react';
import { toast } from 'react-toastify';

function Sidebar({ device, onRescan }) {
  if (!device) {
    return (
      <div className="sidebar empty">
        <p>Select a node on the map to view detailed information.</p>
      </div>
    );
  }

  const isOpenPorts = device.open_ports && device.open_ports.length > 0;
  const isRisky = device.status === 'CRITICAL' || device.status === 'HIGH' || device.status === 'MEDIUM';

  const handleQuarantine = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8000/api/quarantine', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ mac: device.mac })
      });
      
      if (response.ok) {
        toast.success(`Network rule simulated: Blocked MAC ${device.mac} at router firewall.`, { theme: 'dark', autoClose: 5000 });
      } else {
        toast.error(`Failed to quarantine device.`, { theme: 'dark' });
      }
    } catch (err) {
      console.error(err);
      toast.error('Network error during quarantine request.', { theme: 'dark' });
    }
  };

  const isQuarantined = device.status === 'QUARANTINED';
  const [showQuarantineModal, setShowQuarantineModal] = useState(false);

  if (isRisky || isQuarantined) {
    return (
      <div className="sidebar" style={{ overflowY: 'auto', position: 'relative' }}>
        
        {showQuarantineModal && (
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', zIndex: 50, display: 'flex', flexDirection: 'column', padding: '1rem', justifyContent: 'center' }}>
            <h3 style={{ color: '#ef4444', marginBottom: '1rem' }}>Action Required</h3>
            <p style={{ color: '#cbd5e1', fontSize: '0.9rem', lineHeight: '1.5', marginBottom: '1.5rem' }}>
              This feature requires an authorized network gateway/firewall integration. Recommended manual action: Disconnect the device from the network or block it using router controls.
            </p>
            <button onClick={() => setShowQuarantineModal(false)} style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '0.5rem', borderRadius: '4px', cursor: 'pointer' }}>Dismiss</button>
          </div>
        )}

        <h3 style={{ color: isQuarantined ? '#94a3b8' : '#ef4444', borderBottom: `1px solid ${isQuarantined ? 'rgba(148, 163, 184, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`, paddingBottom: '0.5rem', margin: '0 0 1rem 0' }}>
          {isQuarantined ? 'Device Quarantined' : 'High Risk Device Detected'}
        </h3>
        
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
            <span style={{ color: '#94a3b8', fontSize: '0.85rem', textTransform: 'uppercase' }}>Device Name</span>
            <span style={{ color: '#f8fafc', fontWeight: 'bold' }}>{device.custom_name || device.hostname || 'Unknown Device'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
            <span style={{ color: '#94a3b8', fontSize: '0.85rem', textTransform: 'uppercase' }}>IP Address</span>
            <span style={{ fontFamily: 'Courier New, monospace', color: '#f8fafc', fontWeight: 'bold' }}>{device.ip}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
            <span style={{ color: '#94a3b8', fontSize: '0.85rem', textTransform: 'uppercase' }}>MAC Address</span>
            <span style={{ fontFamily: 'Courier New, monospace', color: '#f8fafc' }}>{device.mac || device.id}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#94a3b8', fontSize: '0.85rem', textTransform: 'uppercase' }}>Vendor</span>
            <span style={{ color: '#f8fafc' }}>{device.vendor || 'Unknown Vendor'}</span>
          </div>
        </div>

        <div id="security-findings" style={{ marginBottom: '1.5rem' }}>
          <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: '#f8fafc' }}>Why?</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem', color: '#cbd5e1' }}>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <span style={{ color: '#10b981' }}>✓</span> <span>Device discovered on local network</span>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <span style={{ color: '#10b981' }}>✓</span> <span>Vendor identified: {device.vendor || 'Unknown Vendor'}</span>
            </div>
            
            {device.open_ports?.includes(80) && (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <span>HTTP — Port 80: Review whether required</span>
              </div>
            )}
            
            {device.open_ports?.includes(443) && (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <span>HTTPS — Port 443: Encrypted service detected</span>
              </div>
            )}

            {device.open_ports?.includes(23) && (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <span>Telnet — Port 23: High risk service detected</span>
              </div>
            )}
            
            {/* Fallback for other findings provided by backend */}
            {device.findings && device.findings.length > 0 && !device.open_ports?.includes(80) && !device.open_ports?.includes(23) && !device.open_ports?.includes(443) && (
              device.findings.map((finding, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '0.5rem' }}>
                   <span style={{ color: finding.includes('✓') ? '#10b981' : '#f59e0b' }}>{finding.includes('✓') ? '✓' : '!'}</span> <span>{finding.replace(/[✓⚠]/g, '').trim()}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: '#f8fafc' }}>Risk Score:</h4>
          <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden', marginBottom: '0.5rem' }}>
            <div style={{ width: `${Math.min(device.risk_score || 0, 100)}%`, height: '100%', background: isQuarantined ? '#64748b' : 'linear-gradient(90deg, #f59e0b, #ef4444)' }}></div>
          </div>
          <div style={{ fontSize: '0.9rem', fontWeight: 'bold', color: isQuarantined ? '#94a3b8' : '#ef4444', textAlign: 'right' }}>
            {isQuarantined ? 'QUARANTINED' : `Risk Score: ${device.risk_score || 0}/100`}
          </div>
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: '#f8fafc' }}>Recommended Actions:</h4>
          <ol style={{ paddingLeft: '1.2rem', margin: '0', fontSize: '0.85rem', color: '#94a3b8', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <li>Verify that this is an authorized device.</li>
            <li>Disable unnecessary services.</li>
            <li>Prefer encrypted management protocols.</li>
            <li>Update firmware.</li>
            <li>Review administrator credentials.</li>
            <li>Run another scan after remediation.</li>
          </ol>
        </div>

        <div style={{ marginTop: 'auto', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem' }}>
          <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '1rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Security Response
          </h4>
          
          <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: isQuarantined ? '#94a3b8' : '#f87171', fontWeight: 'bold' }}>
              {isQuarantined ? 'Device is isolated.' : 'Device requires attention'}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <button 
                onClick={() => {
                  const el = document.getElementById('security-findings');
                  if(el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                style={{ background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.2)', padding: '0.6rem', borderRadius: '6px', fontWeight: '500', cursor: 'pointer', textAlign: 'left', display: 'flex', justifyContent: 'space-between' }}
              >
                <span>View Findings</span>
                <span>→</span>
              </button>
              
              <button 
                onClick={() => onRescan && onRescan(device.mac)}
                style={{ background: 'linear-gradient(to right, #3b82f6, #2563eb)', color: 'white', border: 'none', padding: '0.6rem', borderRadius: '6px', fontWeight: '500', cursor: 'pointer', textAlign: 'center', display: 'flex', justifyContent: 'center', margin: '0.5rem 0' }}
              >
                <span>RUN SECURITY RE-SCAN</span>
              </button>

              <button 
                onClick={() => toast.success(`Device ${device.ip} marked as trusted.`, { theme: 'dark' })}
                style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '0.6rem', borderRadius: '6px', fontWeight: '500', cursor: 'pointer', textAlign: 'left', display: 'flex', justifyContent: 'space-between' }}
              >
                <span>Mark as Trusted</span>
                <span>✓</span>
              </button>

              <div style={{ marginTop: '0.5rem', borderTop: '1px dashed rgba(255,255,255,0.1)', paddingTop: '0.75rem' }}>
                <button 
                  onClick={() => setShowQuarantineModal(true)}
                  style={{ width: '100%', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.4)', padding: '0.6rem', borderRadius: '6px', fontWeight: '500', cursor: 'pointer', textAlign: 'left', display: 'flex', justifyContent: 'space-between' }}
                >
                  <span>[ QUARANTINE ]</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Fallback for non-risky devices
  return (
    <div className="sidebar" style={{ overflowY: 'auto' }}>
      <h3 style={{ margin: '0 0 1rem 0', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', paddingBottom: '0.5rem' }}>Device Details</h3>
      
      <div className="detail-group">
        <label>IP Address</label>
        <p className="detail-value highlight">{device.ip}</p>
      </div>
      
      <div className="detail-group">
        <label>MAC Address</label>
        <p className="detail-value">{device.mac || device.id}</p>
      </div>
      
      <div className="detail-group">
        <label>Vendor</label>
        <p className="detail-value">{device.vendor || 'Unknown Vendor'}</p>
      </div>
      
      <div className="detail-group">
        <label>Status</label>
        <p className={`status-badge ${device.status ? device.status.toLowerCase() : (isOpenPorts ? 'high' : 'normal')}`}>
          {device.status ? device.status.replace('_', ' ') : (isOpenPorts ? 'HIGH RISK' : 'LOW RISK')}
        </p>
      </div>
      
      <div className="detail-group">
        <label>Open Ports</label>
        {isOpenPorts ? (
          <ul className="ports-list">
            {device.open_ports.map((port) => (
              <li key={port} className="port-item">{port}</li>
            ))}
          </ul>
        ) : (
          <p className="detail-value" style={{ fontSize: '0.9rem' }}>No open ports detected.</p>
        )}
      </div>
    </div>
  );
}

export default Sidebar;
