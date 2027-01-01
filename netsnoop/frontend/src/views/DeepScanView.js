import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';

function DeepScanView({ devices = [], onIsolate, onScanComplete }) {
  const [targetIp, setTargetIp] = useState('');
  const [profile, setProfile] = useState('comprehensive');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [redirecting, setRedirecting] = useState(false);

  const handleStartScan = async () => {
    setScanning(true);
    setScanResult(null);
    setRedirecting(false);
    try {
      const payload = {
        target_ip: targetIp || null,
        scan_profile: profile
      };
      const res = await axios.post('http://localhost:8000/api/scan/deep', payload);
      setScanResult(res.data);
      toast.success(`Deep scan completed in ${res.data.duration_ms}ms! Returning to Dashboard...`, { theme: 'dark' });

      // Automatically return to the Dashboard
      if (onScanComplete) {
        setRedirecting(true);
        setTimeout(() => {
          onScanComplete(res.data);
        }, 1800);
      }
    } catch (err) {
      console.error(err);
      toast.error('Deep scan failed to complete.');
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="view-container" style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', color: '#fefae0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            Deep Port Scanner & Vulnerability Prober
          </h2>
          <p style={{ color: '#d4cfb4', fontSize: '0.9rem', marginTop: '0.5rem' }}>
            Execute multi-threaded TCP SYN/Connect probes to detect open services, identify legacy cleartext protocols, and surface CVE attack surfaces.
          </p>
        </div>
      </div>

      {/* Scan Config Panel */}
      <div style={{
        background: 'rgba(18, 25, 14, 0.82)',
        border: '1px solid rgba(254, 250, 224, 0.15)',
        borderRadius: '12px',
        padding: '1.5rem',
        marginBottom: '2rem',
        backdropFilter: 'blur(10px)',
        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)'
      }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: '#fefae0', fontWeight: 600, marginBottom: '0.5rem' }}>
              TARGET SCOPE
            </label>
            <select
              value={targetIp}
              onChange={(e) => setTargetIp(e.target.value)}
              style={{
                width: '100%',
                background: 'rgba(10, 14, 8, 0.85)',
                border: '1px solid rgba(254, 250, 224, 0.2)',
                color: '#fefae0',
                padding: '0.65rem 1rem',
                borderRadius: '6px',
                fontSize: '0.9rem',
                outline: 'none'
              }}
            >
              <option value="">All Discovered Subnet Devices ({devices.length} hosts)</option>
              {devices.map(d => (
                <option key={d.ip} value={d.ip}>
                  {d.custom_name || d.hostname || d.ip} ({d.ip} - {d.vendor || 'Unknown'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: '#fefae0', fontWeight: 600, marginBottom: '0.5rem' }}>
              AUDIT PROFILE
            </label>
            <select
              value={profile}
              onChange={(e) => setProfile(e.target.value)}
              style={{
                width: '100%',
                background: 'rgba(10, 14, 8, 0.85)',
                border: '1px solid rgba(254, 250, 224, 0.2)',
                color: '#fefae0',
                padding: '0.65rem 1rem',
                borderRadius: '6px',
                fontSize: '0.9rem',
                outline: 'none'
              }}
            >
              <option value="quick">Quick Probe (Top 8 Web & Admin Ports)</option>
              <option value="comprehensive">Comprehensive Audit (Top 25 Enterprise Ports: DB, SMB, RDP, Telnet)</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button
              onClick={handleStartScan}
              disabled={scanning}
              style={{
                width: '100%',
                background: scanning ? '#404a30' : 'linear-gradient(135deg, #8da057 0%, #68793b 100%)',
                color: scanning ? '#fefae0' : '#0a0e07',
                border: '1px solid rgba(254, 250, 224, 0.3)',
                padding: '0.65rem 1.5rem',
                borderRadius: '6px',
                fontWeight: 700,
                cursor: scanning ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                fontSize: '0.95rem',
                boxShadow: scanning ? 'none' : '0 4px 15px rgba(0, 0, 0, 0.5)'
              }}
            >
              {scanning ? 'Scanning Target Ports...' : 'Launch Deep Audit'}
            </button>
          </div>
        </div>

        <div style={{ fontSize: '0.8rem', color: '#d4cfb4', display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
          <span>Probing: <strong style={{ color: '#dda15e' }}>{profile === 'comprehensive' ? '25 Extended Ports' : '8 Core Ports'}</strong></span>
          <span>Engine: <strong style={{ color: '#fefae0' }}>Multi-threaded Non-blocking TCP Socket Prober</strong></span>
          <span>Safe: <strong style={{ color: '#8da057' }}>Read-only banner probe (Non-destructive)</strong></span>
        </div>
      </div>

      {/* Scanning Indicator */}
      {scanning && (
        <div style={{
          background: 'rgba(18, 25, 14, 0.82)',
          border: '1px solid rgba(141, 160, 87, 0.4)',
          borderRadius: '12px',
          padding: '3rem 2rem',
          textAlign: 'center',
          backdropFilter: 'blur(10px)',
          marginBottom: '2rem',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)'
        }}>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#8da057', letterSpacing: '0.1em' }}>SCANNING IN PROGRESS</div>
          <h3 style={{ margin: '1rem 0 0.5rem 0', color: '#fefae0' }}>Conducting Multi-Port Network Probe</h3>
          <p style={{ color: '#d4cfb4', fontSize: '0.9rem', maxWidth: '450px', margin: '0 auto' }}>
            Connecting across TCP ports to detect unencrypted daemons, databases, and remote access listeners...
          </p>
        </div>
      )}

      {/* Scan Results */}
      {scanResult && (
        <div>
          {redirecting && (
            <div style={{
              background: 'rgba(141, 160, 87, 0.2)',
              border: '1px solid rgba(141, 160, 87, 0.5)',
              borderRadius: '10px',
              padding: '0.85rem 1.25rem',
              marginBottom: '1.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              boxShadow: '0 4px 15px rgba(0, 0, 0, 0.4)'
            }}>
              <span style={{ color: '#fefae0', fontSize: '0.92rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#8da057', boxShadow: '0 0 8px #8da057', display: 'inline-block' }}></span>
                Scan finished! Automatically redirecting to Dashboard...
              </span>
              {onScanComplete && (
                <button
                  type="button"
                  onClick={() => onScanComplete(scanResult)}
                  style={{
                    background: 'linear-gradient(135deg, #8da057 0%, #68793b 100%)',
                    border: 'none',
                    color: '#0a0e07',
                    padding: '6px 14px',
                    borderRadius: '6px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: '0.85rem'
                  }}
                >
                  Return to Dashboard Now ➔
                </button>
              )}
            </div>
          )}

          {/* Header Summary */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ margin: 0, color: '#fefae0', fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              Scan Findings ({scanResult.targets_scanned} target{scanResult.targets_scanned === 1 ? '' : 's'})
              <span style={{ fontSize: '0.8rem', background: 'rgba(141, 160, 87, 0.25)', color: '#fefae0', border: '1px solid rgba(141, 160, 87, 0.5)', padding: '3px 8px', borderRadius: '4px' }}>
                Completed in {scanResult.duration_ms}ms
              </span>
            </h3>
            <span style={{ fontSize: '0.85rem', color: '#d4cfb4' }}>
              Profile: <strong style={{ color: '#dda15e' }}>{scanResult.profile}</strong> ({scanResult.scanned_ports.length} ports checked per host)
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {scanResult.results.map((r, i) => {
              const isVulnerable = r.risk_level === 'Critical' || r.risk_level === 'High';
              const cardBorder = isVulnerable ? '#bc6c25' : '#8da057';

              return (
                <div
                  key={r.ip || i}
                  style={{
                    background: 'rgba(18, 25, 14, 0.82)',
                    border: '1px solid rgba(254, 250, 224, 0.12)',
                    borderLeft: `4px solid ${cardBorder}`,
                    borderRadius: '10px',
                    padding: '1.25rem 1.5rem',
                    backdropFilter: 'blur(10px)',
                    boxShadow: '0 8px 20px rgba(0, 0, 0, 0.5)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '1.1rem', color: '#fefae0' }}>
                          {r.hostname}
                        </span>
                        <span style={{ fontFamily: 'monospace', color: '#dda15e', fontSize: '0.9rem' }}>
                          {r.ip}
                        </span>
                        <span style={{ fontFamily: 'monospace', color: '#fefae0', fontSize: '0.8rem' }}>
                          {r.mac}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#d4cfb4', marginTop: '0.25rem' }}>
                        Hardware: <strong>{r.vendor}</strong>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span style={{
                        background: isVulnerable ? 'rgba(188, 108, 37, 0.25)' : 'rgba(141, 160, 87, 0.2)',
                        color: isVulnerable ? '#bc6c25' : '#8da057',
                        border: `1px solid ${isVulnerable ? 'rgba(188, 108, 37, 0.6)' : 'rgba(141, 160, 87, 0.5)'}`,
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '0.85rem',
                        fontWeight: 700
                      }}>
                        {isVulnerable ? `${r.risk_level} Exposure` : 'Secure'}
                      </span>
                      {isVulnerable && onIsolate && (
                        <button
                          onClick={() => onIsolate(r.mac)}
                          style={{
                            background: 'rgba(188, 108, 37, 0.2)',
                            color: '#dda15e',
                            border: '1px solid rgba(188, 108, 37, 0.5)',
                            padding: '4px 10px',
                            borderRadius: '4px',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          Isolate Host
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Open Ports */}
                  <div style={{ marginBottom: '1rem' }}>
                    <span style={{ fontSize: '0.8rem', color: '#fefae0', fontWeight: 600, display: 'block', marginBottom: '0.5rem' }}>
                      DETECTED LISTENING PORTS ({r.open_ports.length}):
                    </span>
                    {r.open_ports.length === 0 ? (
                      <span style={{ fontSize: '0.85rem', color: '#d4cfb4', fontStyle: 'italic' }}>
                        No open ports detected in this probe scope. Stealth firewall active.
                      </span>
                    ) : (
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {r.open_ports.map(p => (
                          <span
                            key={p}
                            style={{
                              background: [21, 23, 3389, 445].includes(p) ? 'rgba(188, 108, 37, 0.25)' : 'rgba(10, 14, 8, 0.8)',
                              color: [21, 23, 3389, 445].includes(p) ? '#bc6c25' : '#dda15e',
                              border: `1px solid ${[21, 23, 3389, 445].includes(p) ? 'rgba(188, 108, 37, 0.6)' : 'rgba(254, 250, 224, 0.2)'}`,
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontFamily: 'monospace',
                              fontSize: '0.8rem',
                              fontWeight: 700
                            }}
                          >
                            Port {p}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Vulnerability Guidance */}
                  {r.vulnerabilities && r.vulnerabilities.length > 0 && (
                    <div style={{ background: 'rgba(188, 108, 37, 0.15)', border: '1px solid rgba(188, 108, 37, 0.35)', borderRadius: '6px', padding: '0.75rem 1rem' }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#dda15e', marginBottom: '0.35rem' }}>
                        Security Findings & Exploit Mitigations:
                      </div>
                      <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.85rem', color: '#fefae0' }}>
                        {r.vulnerabilities.map((v, vIdx) => (
                          <li key={vIdx} style={{ marginBottom: '0.25rem' }}>{v}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default DeepScanView;
