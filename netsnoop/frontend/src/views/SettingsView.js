import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';

function SettingsView({ onLogout }) {
  const [settings, setSettings] = useState({
    refresh_interval: 10,
    auto_quarantine: false,
    alert_threshold: 'High',
    theme: 'dark',
    api_base_url: 'http://localhost:8000',
    notifications_enabled: true,
    sound_alerts: false
  });
  const [loading, setLoading] = useState(true);
  const [testingApi, setTestingApi] = useState(false);
  const [apiStatus, setApiStatus] = useState(null);

  const fetchSettings = async () => {
    try {
      const res = await axios.get('http://localhost:8000/api/settings');
      setSettings(res.data);
    } catch (err) {
      console.error('Failed to load settings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:8000/api/settings', settings);
      localStorage.setItem('netsnoop_settings', JSON.stringify(settings));
      toast.success('Configuration saved successfully!', { theme: 'dark' });
    } catch (err) {
      toast.error('Failed to save settings.');
    }
  };

  const testApiConnection = async () => {
    setTestingApi(true);
    setApiStatus(null);
    try {
      const start = Date.now();
      await axios.get(`${settings.api_base_url}/api/network-info`, { timeout: 3000 });
      const latency = Date.now() - start;
      setApiStatus({ success: true, latency });
      toast.success(`Backend online! Latency: ${latency}ms`, { theme: 'dark' });
    } catch (err) {
      setApiStatus({ success: false });
      toast.error('Could not reach backend API server.');
    } finally {
      setTestingApi(false);
    }
  };

  return (
    <div className="view-container" style={{ padding: '2rem', maxWidth: '1000px', margin: '0 auto', color: '#fefae0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="brand-title-gradient" style={{ fontSize: '1.75rem' }}>NetSnoop</span> System Settings
          </h2>
          <p style={{ color: '#d4cfb4', fontSize: '0.9rem', marginTop: '0.5rem' }}>
            Manage background polling intervals, threat response rules, API connections, and user session credentials.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave}>
        {/* Polling & Discovery Settings */}
        <div style={{
          background: 'rgba(18, 25, 14, 0.82)',
          border: '1px solid rgba(254, 250, 224, 0.15)',
          borderRadius: '12px',
          padding: '1.75rem',
          marginBottom: '1.5rem',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)'
        }}>
          <h3 style={{ fontSize: '1.1rem', color: '#fefae0', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            Subnet Discovery & Polling Rules
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: '#fefae0', fontWeight: 600, marginBottom: '0.5rem' }}>
                ARP REFRESH INTERVAL (SECONDS)
              </label>
              <select
                value={settings.refresh_interval}
                onChange={(e) => setSettings({ ...settings, refresh_interval: Number(e.target.value) })}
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
                <option value={5}>5 seconds (High Frequency / Testing)</option>
                <option value={10}>10 seconds (Recommended Standard)</option>
                <option value={30}>30 seconds (Low Resource Usage)</option>
                <option value={60}>60 seconds (Minimal Background Probing)</option>
              </select>
              <span style={{ fontSize: '0.75rem', color: '#d4cfb4', marginTop: '0.25rem', display: 'block' }}>
                Interval at which the backend executes native ARP table queries and broadcasts WebSocket topology.
              </span>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: '#fefae0', fontWeight: 600, marginBottom: '0.5rem' }}>
                RISK ALERT THRESHOLD
              </label>
              <select
                value={settings.alert_threshold}
                onChange={(e) => setSettings({ ...settings, alert_threshold: e.target.value })}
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
                <option value="Low">Low (Trigger alert on any open port)</option>
                <option value="Medium">Medium (Unencrypted Web or File Services)</option>
                <option value="High">High (Cleartext passwords, Telnet, FTP, RDP)</option>
                <option value="Critical">Critical Only (Severe CVE exposures)</option>
              </select>
            </div>
          </div>

          <div style={{ marginTop: '1.25rem', paddingTop: '1.25rem', borderTop: '1px solid rgba(254, 250, 224, 0.08)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={settings.auto_quarantine}
                onChange={(e) => setSettings({ ...settings, auto_quarantine: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: '#bc6c25', cursor: 'pointer' }}
              />
              <div>
                <span style={{ fontWeight: 600, color: '#fefae0', fontSize: '0.9rem' }}>
                  Enable Automated Quarantine Policy
                </span>
                <span style={{ display: 'block', color: '#d4cfb4', fontSize: '0.8rem' }}>
                  Automatically enforce simulated firewall isolation on devices detected running cleartext Telnet (23) or exposed RDP (3389).
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Backend API Configuration */}
        <div style={{
          background: 'rgba(18, 25, 14, 0.82)',
          border: '1px solid rgba(254, 250, 224, 0.15)',
          borderRadius: '12px',
          padding: '1.75rem',
          marginBottom: '1.5rem',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)'
        }}>
          <h3 style={{ fontSize: '1.1rem', color: '#fefae0', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            FastAPI Backend Server
          </h3>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div style={{ flex: '1', minWidth: '260px' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', color: '#fefae0', fontWeight: 600, marginBottom: '0.5rem' }}>
                API BASE URL
              </label>
              <input
                type="text"
                value={settings.api_base_url}
                onChange={(e) => setSettings({ ...settings, api_base_url: e.target.value })}
                style={{
                  width: '100%',
                  background: 'rgba(10, 14, 8, 0.85)',
                  border: '1px solid rgba(254, 250, 224, 0.2)',
                  color: '#dda15e',
                  padding: '0.65rem 1rem',
                  borderRadius: '6px',
                  fontSize: '0.9rem',
                  outline: 'none',
                  fontFamily: 'monospace'
                }}
              />
            </div>
            <button
              type="button"
              onClick={testApiConnection}
              disabled={testingApi}
              style={{
                background: 'rgba(141, 160, 87, 0.2)',
                color: '#fefae0',
                border: '1px solid rgba(141, 160, 87, 0.5)',
                padding: '0.65rem 1.25rem',
                borderRadius: '6px',
                fontWeight: 600,
                cursor: 'pointer',
                fontSize: '0.9rem'
              }}
            >
              {testingApi ? 'Testing...' : 'Test Connection'}
            </button>
          </div>

          {apiStatus && (
            <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: apiStatus.success ? '#8da057' : '#bc6c25' }}>
              {apiStatus.success ? `Backend reachable (${apiStatus.latency}ms ping)` : 'Could not establish connection'}
            </div>
          )}
        </div>

        {/* User Session & Actions */}
        <div style={{
          background: 'rgba(18, 25, 14, 0.82)',
          border: '1px solid rgba(254, 250, 224, 0.15)',
          borderRadius: '12px',
          padding: '1.75rem',
          marginBottom: '2rem',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)'
        }}>
          <div>
            <div style={{ fontWeight: 600, color: '#fefae0', fontSize: '1rem' }}>
              Logged in as: <strong style={{ color: '#dda15e' }}>Network Administrator</strong>
            </div>
            <div style={{ color: '#d4cfb4', fontSize: '0.8rem', marginTop: '0.25rem' }}>
              Session Token: <span style={{ fontFamily: 'monospace', color: '#fefae0' }}>netsnoop_auth_token_demo_12345</span>
            </div>
          </div>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              style={{
                background: 'rgba(188, 108, 37, 0.2)',
                color: '#dda15e',
                border: '1px solid rgba(188, 108, 37, 0.5)',
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.85rem'
              }}
            >
              Log Out of NetSnoop
            </button>
          )}
        </div>

        {/* Save Button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
          <button
            type="submit"
            style={{
              background: 'linear-gradient(135deg, #8da057 0%, #68793b 100%)',
              color: '#0a0e07',
              border: '1px solid rgba(254, 250, 224, 0.3)',
              padding: '0.75rem 2rem',
              borderRadius: '8px',
              fontWeight: 700,
              cursor: 'pointer',
              fontSize: '1rem',
              boxShadow: '0 4px 15px rgba(0, 0, 0, 0.5)'
            }}
          >
            Save All Preferences
          </button>
        </div>
      </form>
    </div>
  );
}

export default SettingsView;
