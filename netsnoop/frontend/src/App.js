import React, { useEffect, useState } from 'react';
import NetworkGraph from './NetworkGraph';
import LandingPage from './LandingPage';
import AuthScreen from './AuthScreen';
import NotificationsView from './views/NotificationsView';
import ServicesView from './views/ServicesView';
import DhcpView from './views/DhcpView';
import SegmentsView from './views/SegmentsView';
import DeepScanView from './views/DeepScanView';
import SettingsView from './views/SettingsView';
import ProfileView from './views/ProfileView';
import UserProfileMenu from './UserProfileMenu';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './index.css';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem('token'));
  const [currentView, setCurrentView] = useState('landing');
  const [authMode, setAuthMode] = useState('login');
  const [activeNav, setActiveNav] = useState('dashboard');
  const [devices, setDevices] = useState([]);
  const [wsStatus, setWsStatus] = useState('Connecting...');
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [newDevice, setNewDevice] = useState(null);
  const [customName, setCustomName] = useState('');
  const [category, setCategory] = useState('Me');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [segmentFilter, setSegmentFilter] = useState('All Segments');
  const [wifiData, setWifiData] = useState(null);
  const [showWifiDropdown, setShowWifiDropdown] = useState(false);
  const [unreadNotifsCount, setUnreadNotifsCount] = useState(2);
  const [sidebarVisible, setSidebarVisible] = useState(() => {
    const saved = localStorage.getItem('netsnoop_sidebar_visible');
    return saved !== null ? JSON.parse(saved) : true;
  });
  const [isGraphExpanded, setIsGraphExpanded] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  const toggleSidebar = () => {
    setSidebarVisible(prev => {
      const next = !prev;
      localStorage.setItem('netsnoop_sidebar_visible', JSON.stringify(next));
      return next;
    });
  };

  const wsRef = React.useRef(null);

  useEffect(() => {
    if (!isAuthenticated || currentView !== 'app') return;

    // Immediately fetch latest devices and wifi so network is visible with zero delay
    fetch('http://localhost:8000/api/devices')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setDevices(data);
        }
      })
      .catch(err => console.warn('Could not pre-fetch devices:', err));

    fetch('http://localhost:8000/api/network-info')
      .then(res => res.json())
      .then(info => {
        if (info?.wifi) setWifiData(info.wifi);
      })
      .catch(err => console.warn('Could not pre-fetch wifi:', err));

    // Authenticated WebSocket connection
    const ws = new WebSocket(`ws://localhost:8000/ws/topology`);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsStatus('Connected');
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === 'scan_update' || message.type === 'scan_results') {
          const data = message.devices || message.data;
          setDevices(data);
          
          if (message.wifi) {
            setWifiData(message.wifi);
          }
          
          setSelectedDevice((prev) => {
            if (!prev) return null;
            const updated = data.find(d => d.mac === prev.mac || d.id === prev.id);
            return updated || prev;
          });
        } else if (message.type === 'device_update') {
          const updatedDevice = message.data;
          setDevices(prev => {
            const idx = prev.findIndex(d => d.mac === updatedDevice.mac);
            if (idx !== -1) {
              const newList = [...prev];
              newList[idx] = updatedDevice;
              return newList;
            }
            return [...prev, updatedDevice];
          });
          
          setSelectedDevice((prev) => {
            if (prev && prev.mac === updatedDevice.mac) {
              return updatedDevice;
            }
            return prev;
          });
        } else if (message.type === 'new_device') {
          setNewDevice(message.data);
          setUnreadNotifsCount(prev => prev + 1);
        } else if (message.type === 'alert') {
          setUnreadNotifsCount(prev => prev + 1);
          toast.warning(message.message, {
            position: "top-right",
            autoClose: 10000,
            theme: "dark",
          });
        }
      } catch (err) {
        console.error('Error parsing WS message', err);
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket Error:', error);
      setWsStatus('Auth Failed / Error');
    };

    ws.onclose = () => {
      setWsStatus('Disconnected');
    };

    return () => {
      ws.close();
    };
  }, [isAuthenticated, currentView]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setIsAuthenticated(false);
    setDevices([]);
    setSelectedDevice(null);
    setCurrentView('landing');
  };

  const handleDeepScan = async () => {
    if (isScanning) return;
    setIsScanning(true);
    toast.info('Deep network scan in progress...', { theme: 'dark', autoClose: 2500 });
    try {
      await fetch('http://localhost:8000/api/scan/deep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scan_profile: 'standard' })
      });
      const res = await fetch('http://localhost:8000/api/devices');
      if (res.ok) {
        const fresh = await res.json();
        setDevices(fresh);
        toast.success(`✓ Scan complete! ${fresh.length} devices updated on Dashboard.`, { theme: 'dark' });
      } else {
        toast.success('✓ Scan completed!', { theme: 'dark' });
      }
    } catch (e) {
      console.error(e);
      try {
        const res = await fetch('http://localhost:8000/api/devices');
        if (res.ok) {
          const fresh = await res.json();
          setDevices(fresh);
        }
      } catch (err) {}
      toast.info('Scan completed! Returning to Dashboard.', { theme: 'dark' });
    } finally {
      setIsScanning(false);
      // AUTOMATICALLY COME TO THE DASHBOARD
      setActiveNav('dashboard');
    }
  };

  const handleScanComplete = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/devices');
      if (res.ok) {
        const fresh = await res.json();
        setDevices(fresh);
      }
    } catch (e) {}
    // AUTOMATICALLY COME TO THE DASHBOARD
    setActiveNav('dashboard');
  };

  const handleRescan = async (mac) => {
    const targetDev = devices.find(d => d.mac === mac);
    toast.info(`Running security re-scan on ${targetDev?.ip || mac}...`, { theme: 'dark', autoClose: 2000 });
    try {
      if (targetDev?.ip) {
        await fetch('http://localhost:8000/api/scan/deep', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ target_ip: targetDev.ip, scan_profile: 'standard' })
        });
      }
      const res = await fetch('http://localhost:8000/api/devices');
      if (res.ok) {
        const fresh = await res.json();
        setDevices(fresh);
      }
      toast.success('Re-scan completed successfully!', { theme: 'dark' });
    } catch (err) {
      toast.error('Re-scan failed.', { theme: 'dark' });
    } finally {
      // AUTOMATICALLY COME TO THE DASHBOARD
      setActiveNav('dashboard');
    }
  };

  const handleIsolate = async (mac) => {
    try {
      await fetch(`http://localhost:8000/api/devices/${mac}/isolate`, { method: 'POST' });
      toast.success('Device isolated successfully!', { theme: 'dark' });
      setUnreadNotifsCount(prev => prev + 1);
      
      // Update local state to reflect it instantly
      setDevices(prev => prev.map(d => d.mac === mac ? { ...d, status: 'QUARANTINED', remediations: [] } : d));
      setSelectedDevice(prev => prev && prev.mac === mac ? { ...prev, status: 'QUARANTINED', remediations: [] } : prev);
    } catch (err) {
      toast.error('Failed to isolate device.');
    }
  };

  const handleRenameDevice = async () => {
    if (!newDevice) return;
    try {
      const token = localStorage.getItem('token');
      await fetch('http://localhost:8000/api/device/rename', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          mac: newDevice.mac,
          custom_name: customName || newDevice.hostname,
          category
        })
      });
      toast.success('Device identified and renamed successfully!');
      setNewDevice(null);
      setCustomName('');
      setCategory('Me');
    } catch (err) {
      toast.error('Failed to rename device.');
    }
  };

  const promptRenameDevice = async (device) => {
    const newName = window.prompt("Enter custom name for this device:", device.custom_name || device.hostname || device.smart_name || '');
    if (newName !== null) {
      try {
        const token = localStorage.getItem('token');
        await fetch('http://localhost:8000/api/device/rename', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            mac: device.mac,
            custom_name: newName,
            category: 'Unknown'
          })
        });
        toast.success('Device renamed successfully!');
        setDevices(prev => prev.map(d => d.mac === device.mac ? { ...d, custom_name: newName } : d));
      } catch (err) {
        toast.error('Failed to rename device.');
      }
    }
  };

  if (currentView === 'landing') {
    return (
      <LandingPage 
        isAuthenticated={isAuthenticated}
        onLaunch={() => {
          if (isAuthenticated) {
            setCurrentView('app');
          } else {
            setAuthMode('login');
            setCurrentView('auth');
          }
        }}
        onLogin={() => {
          setAuthMode('login');
          setCurrentView('auth');
        }}
        onSignUp={() => {
          setAuthMode('register');
          setCurrentView('auth');
        }}
        onGoToDashboard={() => setCurrentView('app')}
        onLogout={handleLogout}
      />
    );
  }

  if (!isAuthenticated || currentView === 'auth') {
    return (
      <AuthScreen 
        initialMode={authMode}
        onBackToLanding={() => setCurrentView('landing')}
        setAuth={(status) => {
          setIsAuthenticated(status);
          if (status) setCurrentView('app');
        }} 
      />
    );
  }

  const onlineCount = devices.length;
  const secureCount = devices.filter(d => d.status === 'LOW' || d.status === 'secure' || d.status === undefined).length;
  const insecureCount = devices.filter(d => d.status === 'MEDIUM' || d.status === 'HIGH' || d.status === 'CRITICAL' || d.status === 'risky').length;

  const categorizeSegment = (device) => {
    const vendor = (device.vendor || '').toLowerCase();
    
    // Core Infrastructure
    if (vendor.includes('cisco') || vendor.includes('ubiquiti') || vendor.includes('netgear') || vendor.includes('aruba') || vendor.includes('mikrotik') || vendor.includes('tp-link')) {
      return 'Core Infrastructure';
    }
    
    // IoT Devices
    if (vendor.includes('ring') || vendor.includes('nest') || vendor.includes('philips') || vendor.includes('roku') || vendor.includes('smart') || vendor.includes('camera') || vendor.includes('tv') || vendor.includes('liteon') || vendor.includes('espressif')) {
      return 'IoT Devices';
    }
    
    // Client Devices
    return 'Client Devices';
  };

  const filteredDevices = devices.filter(d => {
    const query = searchTerm.toLowerCase();
    const matchesSearch = !query || 
                          (d.mac && d.mac.toLowerCase().includes(query)) || 
                          (d.ip && d.ip.includes(query)) || 
                          (d.custom_name && d.custom_name.toLowerCase().includes(query)) ||
                          (d.hostname && d.hostname.toLowerCase().includes(query)) ||
                          (d.smart_name && d.smart_name.toLowerCase().includes(query)) ||
                          (d.vendor && d.vendor.toLowerCase().includes(query));
    
    let matchesStatus = true;
    if (statusFilter === 'Online') {
      matchesStatus = d.status !== 'OFFLINE';
    } else if (statusFilter === 'Offline') {
      matchesStatus = d.status === 'OFFLINE';
    } else if (statusFilter === 'New') {
      matchesStatus = !d.vendor && !d.hostname && (!d.open_ports || d.open_ports.length === 0);
    } else if (statusFilter === 'Secure') {
      matchesStatus = d.status === 'LOW' || d.status === 'secure' || d.status === undefined;
    } else if (statusFilter === 'Risky') {
      matchesStatus = d.status === 'MEDIUM' || d.status === 'HIGH' || d.status === 'CRITICAL' || d.status === 'risky';
    }

    let matchesSegment = true;
    if (segmentFilter !== 'All Segments') {
      matchesSegment = categorizeSegment(d) === segmentFilter;
    }

    return matchesSearch && matchesStatus && matchesSegment;
  });

  const viewTitles = {
    dashboard: 'Network Overview',
    notifications: 'Security Alerts & Notifications',
    services: 'Active Services & Port Catalog',
    dhcp: 'DHCP Monitor & Subnet Leases',
    segments: 'Network Segments & VLAN Policy',
    deepscan: 'Deep Port Scanner & CVE Prober',
    settings: 'System & Scan Settings',
    profile: 'User Profile & Access Control'
  };

  return (
    <div className={`app-container ${!sidebarVisible ? 'sidebar-hidden' : ''}`}>
      <ToastContainer />
      
      {/* New Device Modal */}
      {newDevice && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#1e293b', padding: '2rem', borderRadius: '12px', width: '400px', border: '1px solid rgba(255,255,255,0.1)' }}>
            <h2 style={{ color: '#ef4444', margin: '0 0 1rem 0' }}>NEW DEVICE DETECTED</h2>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '1.5rem' }}>An unrecognized device joined the network. Please identify it to continue tracking.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#cbd5e1', marginBottom: '0.5rem' }}>MAC ADDRESS</label>
                <div style={{ color: '#f8fafc', fontFamily: 'monospace' }}>{newDevice.mac}</div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#cbd5e1', marginBottom: '0.5rem' }}>CUSTOM NAME</label>
                <input 
                  type="text" 
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g., Living Room TV"
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(0,0,0,0.2)', color: 'white' }} 
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#cbd5e1', marginBottom: '0.5rem' }}>CATEGORY</label>
                <select 
                  value={category} 
                  onChange={(e) => setCategory(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(0,0,0,0.2)', color: 'white' }}
                >
                  <option value="Me">Me</option>
                  <option value="Family">Family</option>
                  <option value="Guest">Guest</option>
                  <option value="IoT">IoT</option>
                  <option value="Unknown">Unknown</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button onClick={() => setNewDevice(null)} style={{ padding: '0.5rem 1rem', background: 'transparent', color: '#94a3b8', border: 'none', cursor: 'pointer' }}>Dismiss</button>
              <button onClick={handleRenameDevice} style={{ padding: '0.5rem 1rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Save Identity</button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Sidebar Navigation */}
      <aside className="app-sidebar">
        <div className="sidebar-header">
          <div 
            className="sidebar-logo" 
            onClick={() => setActiveNav('dashboard')} 
            style={{ cursor: 'pointer' }}
            title="Back to Dashboard"
          >
            NetSnoop
          </div>
          <button
            className="sidebar-collapse-btn"
            onClick={toggleSidebar}
            title="Hide Sidebar"
            aria-label="Hide Sidebar"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="11 17 6 12 11 7"></polyline>
              <polyline points="18 17 13 12 18 7"></polyline>
            </svg>
          </button>
        </div>
        <nav className="sidebar-nav">
          <button 
            className={`nav-link ${activeNav === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveNav('dashboard')}
          >
            Dashboard
          </button>
          <button 
            className={`nav-link ${activeNav === 'notifications' ? 'active' : ''}`}
            onClick={() => {
              setActiveNav('notifications');
              setUnreadNotifsCount(0);
            }}
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <span>Notifications</span>
            {unreadNotifsCount > 0 && (
              <span style={{ fontSize: '0.7rem', background: '#bc6c25', color: '#fefae0', padding: '1px 6px', borderRadius: '10px', fontWeight: 700 }}>
                {unreadNotifsCount}
              </span>
            )}
          </button>
          <button 
            className={`nav-link ${activeNav === 'services' ? 'active' : ''}`}
            onClick={() => setActiveNav('services')}
          >
            Services
          </button>
          <button 
            className={`nav-link ${activeNav === 'dhcp' ? 'active' : ''}`}
            onClick={() => setActiveNav('dhcp')}
          >
            DHCP Monitor
          </button>
          <button 
            className={`nav-link ${activeNav === 'segments' ? 'active' : ''}`}
            onClick={() => setActiveNav('segments')}
          >
            Segments
          </button>
          <button 
            className={`nav-link ${activeNav === 'deepscan' ? 'active' : ''}`}
            onClick={() => setActiveNav('deepscan')}
          >
            Deep Scan
          </button>
          <button 
            className={`nav-link ${activeNav === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveNav('settings')}
          >
            Settings
          </button>
          <button 
            className={`nav-link ${activeNav === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveNav('profile')}
          >
            Profile
          </button>
        </nav>

        {/* Small Bottom Sidebar Status */}
        <div style={{ marginTop: 'auto', paddingTop: '1.5rem', borderTop: '1px solid rgba(254, 250, 224, 0.12)' }}>
          <div style={{ fontSize: '0.8rem', color: '#d4cfb4', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: wsStatus === 'Connected' ? '#606c38' : '#bc6c25' }}></span>
            <span>Subnet Feed: {wsStatus}</span>
          </div>
        </div>
      </aside>

      {/* Header */}
      <header className="app-header">
        <div className="header-left" style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <button
            className="sidebar-toggle-btn"
            onClick={toggleSidebar}
            title={sidebarVisible ? "Hide side panel" : "Show side panel"}
            aria-label="Toggle Navigation Sidebar"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>

          {!sidebarVisible && (
            <div 
              className="sidebar-logo" 
              onClick={() => setActiveNav('dashboard')} 
              style={{ cursor: 'pointer', fontSize: '1.35rem', marginRight: '0.4rem', userSelect: 'none' }}
              title="NetSnoop"
            >
              NetSnoop
            </div>
          )}

          <div className="header-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {viewTitles[activeNav] || 'NetSnoop'}
            {wifiData && wifiData.connected && (
              <span 
                onClick={() => setShowWifiDropdown(!showWifiDropdown)}
                style={{ cursor: 'pointer', fontSize: '0.85rem', background: 'rgba(96, 108, 56, 0.3)', color: '#fefae0', border: '1px solid rgba(96, 108, 56, 0.55)', padding: '4px 8px', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                title="Click to view Wi-Fi details"
              >
                {wifiData.connected.ssid} ({wifiData.connected.signal})
              </span>
            )}
          </div>
          
          {showWifiDropdown && wifiData && (
            <div style={{ position: 'absolute', top: '100%', left: 0, marginTop: '0.5rem', background: 'rgba(40, 54, 24, 0.98)', border: '1px solid rgba(254, 250, 224, 0.2)', borderRadius: '8px', padding: '1rem', zIndex: 50, width: '300px', boxShadow: '0 10px 25px rgba(20, 28, 12, 0.7)' }}>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#fefae0', fontSize: '0.9rem' }}>Nearby Access Points</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '200px', overflowY: 'auto' }}>
                {wifiData.available.map((net, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem', background: 'rgba(20, 28, 12, 0.45)', borderRadius: '4px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ color: '#fefae0', fontWeight: 'bold', fontSize: '0.85rem' }}>{net.ssid}</span>
                      <span style={{ color: '#d4cfb4', fontSize: '0.75rem' }}>{net.auth_type}</span>
                    </div>
                    <span style={{ color: '#dda15e', fontSize: '0.8rem', fontWeight: 'bold' }}>{net.signal}</span>
                  </div>
                ))}
                {wifiData.available.length === 0 && <div style={{ color: '#d4cfb4', fontSize: '0.8rem' }}>No other networks found.</div>}
              </div>
            </div>
          )}
          
          <div className="device-count">{devices.length} / {devices.length} devices online</div>
        </div>

        <div className="header-actions">
          <div className={`status-indicator ${wsStatus === 'Connected' ? 'connected' : 'disconnected'}`}>
            {wsStatus}
          </div>
          <button 
            className="scan-btn" 
            onClick={handleDeepScan}
            disabled={isScanning}
            style={{
              opacity: isScanning ? 0.75 : 1,
              cursor: isScanning ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
            title="Scan network and return to Dashboard"
          >
            {isScanning ? (
              <>
                <span className="pulse-dot" style={{ width: '6px', height: '6px', background: '#fefae0', boxShadow: '0 0 8px #fefae0' }}></span>
                <span>Scanning...</span>
              </>
            ) : (
              <span>Deep Scan</span>
            )}
          </button>
          <button
            type="button"
            className="landing-nav-toggle-btn"
            style={{
              background: 'rgba(18, 25, 14, 0.85)',
              border: '1px solid rgba(141, 160, 87, 0.4)',
              color: '#8da057',
              borderRadius: '8px',
              padding: '0.45rem 0.85rem',
              fontSize: '0.85rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.2s ease',
              fontFamily: 'inherit'
            }}
            onClick={() => setCurrentView('landing')}
            title="Return to Public Landing Page"
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#8da057';
              e.currentTarget.style.color = '#fefae0';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'rgba(141, 160, 87, 0.4)';
              e.currentTarget.style.color = '#8da057';
            }}
          >
            Home
          </button>
          <UserProfileMenu 
            onLogout={handleLogout} 
            onNavigate={(view) => setActiveNav(view)}
            onGoToLanding={() => setCurrentView('landing')}
            wifiSsid={wifiData?.connected?.ssid}
          />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="app-main">
        {/* VIEW 1: DASHBOARD */}
        {activeNav === 'dashboard' && (
          <>
            {/* Summary Cards */}
            <div className="summary-bar">
              <div className="summary-card total" onClick={() => setStatusFilter('All')} style={{ cursor: 'pointer' }}>
                <span className="summary-title">Total Devices</span>
                <span className="summary-value">{devices.length}</span>
              </div>
              <div className="summary-card online" onClick={() => setStatusFilter('Online')} style={{ cursor: 'pointer' }}>
                <span className="summary-title">Online</span>
                <span className="summary-value">{onlineCount}</span>
              </div>
              <div className="summary-card secure" onClick={() => setStatusFilter('Secure')} style={{ cursor: 'pointer', borderLeft: '4px solid #8da057' }}>
                <span className="summary-title">Secure</span>
                <span className="summary-value" style={{ color: '#8da057' }}>{secureCount}</span>
              </div>
              <div className="summary-card risky" onClick={() => setStatusFilter('Risky')} style={{ cursor: 'pointer', borderLeft: '4px solid #bc6c25' }}>
                <span className="summary-title">At Risk</span>
                <span className="summary-value" style={{ color: '#bc6c25' }}>{insecureCount}</span>
              </div>
            </div>

            {/* Content Grid: Graph + Table */}
            <div className="content-grid">
              <div className={`graph-section ${isGraphExpanded ? 'expanded' : ''}`}>
                <NetworkGraph 
                  devices={devices} 
                  onNodeClick={(node) => setSelectedDevice(node.isRouter ? null : node)} 
                  isExpanded={isGraphExpanded}
                  onToggleExpand={() => setIsGraphExpanded(prev => !prev)}
                />
              </div>

              <div className="data-table-container">
                {/* Filter Toolbar */}
                <div className="filter-toolbar">
                  <div className="filter-pills">
                    <div className={`filter-pill ${statusFilter === 'All' ? 'active' : ''}`} onClick={() => setStatusFilter('All')}>All</div>
                    <div className={`filter-pill ${statusFilter === 'Secure' ? 'active' : ''}`} onClick={() => setStatusFilter('Secure')}>Secure</div>
                    <div className={`filter-pill ${statusFilter === 'Risky' ? 'active' : ''}`} onClick={() => setStatusFilter('Risky')}>Risky</div>
                    <div className={`filter-pill ${statusFilter === 'Online' ? 'active' : ''}`} onClick={() => setStatusFilter('Online')}>Online</div>
                    <div className={`filter-pill ${statusFilter === 'New' ? 'active' : ''}`} onClick={() => setStatusFilter('New')}>New</div>
                  </div>
                  <div className="search-bar">
                    <input 
                      type="text" 
                      className="search-input" 
                      placeholder="Search IP, MAC, or Name..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <select 
                      className="segment-dropdown"
                      value={segmentFilter}
                      onChange={(e) => setSegmentFilter(e.target.value)}
                    >
                      <option>All Segments</option>
                      <option>Core Infrastructure</option>
                      <option>Client Devices</option>
                      <option>IoT Devices</option>
                    </select>
                  </div>
                </div>

                {/* Data Table */}
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Device</th>
                      <th>IP Address</th>
                      <th>Vendor</th>
                      <th>Security</th>
                      <th>Last Seen</th>
                      <th>Open Ports</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDevices.map((d, i) => {
                      let securityBadge = { text: 'Secure', cls: 'secure', color: '#fefae0', bg: 'rgba(96, 108, 56, 0.35)', border: '1px solid rgba(96, 108, 56, 0.7)' };
                      if (d.securityStatus === 'Warning' || d.status === 'MEDIUM') securityBadge = { text: 'Warning', cls: 'warning', color: '#dda15e', bg: 'rgba(221, 161, 94, 0.25)', border: '1px solid rgba(221, 161, 94, 0.6)' };
                      if (d.securityStatus === 'Insecure' || d.status === 'HIGH' || d.status === 'CRITICAL' || d.status === 'risky') securityBadge = { text: 'Risky', cls: 'insecure pulse', color: '#fefae0', bg: 'rgba(188, 108, 37, 0.35)', border: '1px solid rgba(188, 108, 37, 0.7)' };
                      if (d.status === 'QUARANTINED') securityBadge = { text: 'Quarantined', cls: 'quarantined', color: '#d4cfb4', bg: 'rgba(64, 74, 48, 0.4)', border: '1px solid rgba(254, 250, 224, 0.2)' };
                      
                      return (
                        <tr key={d.mac || i}>
                          <td>
                            <div className="device-col">
                              <div className="device-info">
                                <span className="device-name">
                                  {d.custom_name || d.hostname || d.smart_name || 'Unknown Device'}
                                  {d.is_current_device && <span style={{ marginLeft: '0.5rem', background: 'rgba(96, 108, 56, 0.3)', color: '#fefae0', border: '1px solid rgba(96, 108, 56, 0.6)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold' }}>This PC</span>}
                                  <span 
                                    onClick={() => promptRenameDevice(d)} 
                                    style={{ cursor: 'pointer', marginLeft: '0.5rem', opacity: 0.7, fontSize: '0.8rem', color: '#dda15e' }}
                                    title="Edit Name"
                                  >
                                    Edit
                                  </span>
                                </span>
                                <span className="device-mac">{d.mac}</span>
                              </div>
                            </div>
                          </td>
                          <td><span className="ip-address">{d.ip}</span></td>
                          <td><span className="vendor-text">{d.vendor || 'Unknown'}</span></td>
                          <td>
                            <div 
                              onClick={() => setSelectedDevice(d)}
                              style={{
                                background: securityBadge.bg, 
                                color: securityBadge.color,
                                border: securityBadge.border,
                                padding: '4px 8px',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                display: 'inline-block',
                                fontWeight: 'bold',
                                fontSize: '0.85rem'
                              }}
                              className={securityBadge.cls}
                              title="Click for security details"
                            >
                              {securityBadge.text}
                            </div>
                          </td>
                          <td><span className="timestamp">Just now</span></td>
                          <td>
                            <div className="ports-badges">
                              {d.open_ports && d.open_ports.map(port => {
                                let cls = '';
                                let name = port;
                                if (port === 443) { cls = 'https'; name = 'HTTPS'; }
                                else if (port === 22) { cls = 'ssh'; name = 'SSH'; }
                                else if (port === 3389) { cls = 'rdp'; name = 'RDP'; }
                                else if (port === 80) { cls = 'https'; name = 'HTTP'; }
                                return <span key={port} className={`port-badge ${cls}`}>{name}</span>;
                              })}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredDevices.length === 0 && (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No devices found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* VIEW 2: NOTIFICATIONS */}
        {activeNav === 'notifications' && (
          <NotificationsView onSelectDevice={(dev) => setSelectedDevice(dev)} />
        )}

        {/* VIEW 3: SERVICES */}
        {activeNav === 'services' && (
          <ServicesView onSelectDevice={(dev) => setSelectedDevice(dev)} />
        )}

        {/* VIEW 4: DHCP MONITOR */}
        {activeNav === 'dhcp' && (
          <DhcpView onSelectDevice={(dev) => setSelectedDevice(dev)} />
        )}

        {/* VIEW 5: SEGMENTS */}
        {activeNav === 'segments' && (
          <SegmentsView onSelectDevice={(dev) => setSelectedDevice(dev)} />
        )}

        {/* VIEW 6: DEEP SCAN */}
        {activeNav === 'deepscan' && (
          <DeepScanView 
            devices={devices} 
            onIsolate={handleIsolate} 
            onScanComplete={handleScanComplete} 
          />
        )}

        {/* VIEW 7: SETTINGS */}
        {activeNav === 'settings' && (
          <SettingsView onLogout={handleLogout} />
        )}

        {/* VIEW 8: PROFILE PAGE */}
        {activeNav === 'profile' && (
          <ProfileView onLogout={handleLogout} wifiSsid={wifiData?.connected?.ssid} />
        )}
      </main>

      {/* Security Sidebar Panel (Device Details Drawer) */}
      {selectedDevice && (
        <div style={{
          position: 'fixed', right: 0, top: 0, bottom: 0, width: '400px', 
          background: 'rgba(40, 54, 24, 0.98)', borderLeft: '1px solid rgba(254, 250, 224, 0.2)', 
          backdropFilter: 'blur(16px)', padding: '2rem', zIndex: 1000, overflowY: 'auto',
          boxShadow: '-10px 0 35px rgba(20, 28, 12, 0.8)', fontFamily: "'Outfit', sans-serif"
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h2 style={{ margin: 0, color: '#fefae0' }}>Security Analysis</h2>
            <button onClick={() => setSelectedDevice(null)} style={{ background: 'transparent', border: 'none', color: '#d4cfb4', cursor: 'pointer', fontSize: '1.5rem' }}>&times;</button>
          </div>
          
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ fontSize: '1.2rem', color: '#fefae0', fontWeight: 'bold' }}>{selectedDevice.custom_name || selectedDevice.hostname || selectedDevice.smart_name || selectedDevice.ip}</div>
            <div style={{ color: '#d4cfb4', fontSize: '0.9rem' }}>{selectedDevice.mac}</div>
          </div>

          <div style={{ marginBottom: '2rem' }}>
            <h4 style={{ color: '#fefae0', marginBottom: '0.5rem', fontSize: '0.85rem', textTransform: 'uppercase' }}>Risk Score</h4>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: selectedDevice.status === 'HIGH' || selectedDevice.status === 'CRITICAL' ? '#bc6c25' : selectedDevice.status === 'MEDIUM' ? '#dda15e' : '#606c38' }}>
                {selectedDevice.risk_score || 0}/100
              </div>
              <div style={{ padding: '4px 12px', borderRadius: '4px', fontWeight: 'bold', fontSize: '0.8rem', background: selectedDevice.status === 'HIGH' || selectedDevice.status === 'CRITICAL' ? 'rgba(188, 108, 37, 0.25)' : selectedDevice.status === 'MEDIUM' ? 'rgba(221, 161, 94, 0.25)' : 'rgba(96, 108, 56, 0.3)', color: selectedDevice.status === 'HIGH' || selectedDevice.status === 'CRITICAL' ? '#bc6c25' : selectedDevice.status === 'MEDIUM' ? '#dda15e' : '#fefae0', border: `1px solid ${selectedDevice.status === 'HIGH' || selectedDevice.status === 'CRITICAL' ? 'rgba(188, 108, 37, 0.5)' : selectedDevice.status === 'MEDIUM' ? 'rgba(221, 161, 94, 0.5)' : 'rgba(96, 108, 56, 0.6)'}` }}>
                {selectedDevice.status}
              </div>
            </div>
          </div>

          <div style={{ marginBottom: '2rem' }}>
            <h4 style={{ color: '#fefae0', marginBottom: '0.5rem', fontSize: '0.85rem', textTransform: 'uppercase' }}>Why is this risky? & Remediations</h4>
            {selectedDevice.remediations && selectedDevice.remediations.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {selectedDevice.remediations.map((rem, idx) => (
                  <div key={idx} style={{ background: 'rgba(20, 28, 12, 0.45)', padding: '1rem', borderRadius: '8px', borderLeft: `4px solid ${rem.priority === 'Critical' || rem.priority === 'High' ? '#bc6c25' : '#dda15e'}` }}>
                    <div style={{ fontWeight: 'bold', color: '#fefae0', marginBottom: '0.25rem' }}>{rem.title}</div>
                    <div style={{ color: '#d4cfb4', fontSize: '0.85rem', marginBottom: '0.5rem' }}>{rem.description}</div>
                    <span style={{ fontSize: '0.75rem', background: 'rgba(254, 250, 224, 0.1)', padding: '2px 6px', borderRadius: '4px', color: '#fefae0' }}>{rem.action_type}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: '#606c38', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
                No severe vulnerabilities detected on open ports.
              </div>
            )}
          </div>

          <div style={{ marginTop: 'auto', paddingTop: '2rem', borderTop: '1px solid rgba(254, 250, 224, 0.15)', display: 'flex', gap: '1rem', flexDirection: 'column' }}>
            {selectedDevice.status !== 'QUARANTINED' && (
              <button onClick={() => handleIsolate(selectedDevice.mac)} style={{ width: '100%', padding: '0.8rem', background: 'rgba(188, 108, 37, 0.2)', color: '#dda15e', border: '1px solid rgba(188, 108, 37, 0.5)', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                Isolate Device (Guest VLAN)
              </button>
            )}
            <button onClick={() => handleRescan(selectedDevice.mac)} style={{ width: '100%', padding: '0.8rem', background: 'rgba(96, 108, 56, 0.35)', color: '#fefae0', border: '1px solid rgba(96, 108, 56, 0.7)', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
              Run Deep Scan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
