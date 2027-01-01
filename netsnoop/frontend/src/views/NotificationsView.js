import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';

function NotificationsView({ onSelectDevice }) {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      const res = await axios.get('http://localhost:8000/api/notifications');
      setNotifications(res.data.notifications || []);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleClearAll = async () => {
    try {
      await axios.post('http://localhost:8000/api/notifications/clear');
      setNotifications([]);
      toast.info('All notifications cleared.', { theme: 'dark' });
    } catch (err) {
      toast.error('Failed to clear notifications.');
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await axios.post(`http://localhost:8000/api/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const filteredNotifs = notifications.filter(n => {
    if (filter === 'All') return true;
    if (filter === 'Warnings') return n.type === 'warning' || n.type === 'error';
    if (filter === 'Info') return n.type === 'info' || n.type === 'success';
    return true;
  });

  return (
    <div className="view-container" style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', color: '#fefae0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            Security Alerts & Notifications
            <span style={{ fontSize: '0.85rem', background: 'rgba(141, 160, 87, 0.25)', color: '#fefae0', border: '1px solid rgba(141, 160, 87, 0.5)', padding: '3px 10px', borderRadius: '12px' }}>
              {notifications.length} events
            </span>
          </h2>
          <p style={{ color: '#d4cfb4', fontSize: '0.9rem', marginTop: '0.5rem' }}>
            Audit log of detected subnet activity, rogue devices, port exposures, and firewall actions.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button 
            onClick={fetchNotifications}
            style={{ background: 'rgba(141, 160, 87, 0.2)', color: '#fefae0', border: '1px solid rgba(141, 160, 87, 0.5)', padding: '0.6rem 1.2rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
          >
            Refresh
          </button>
          {notifications.length > 0 && (
            <button 
              onClick={handleClearAll}
              style={{ background: 'rgba(188, 108, 37, 0.2)', color: '#dda15e', border: '1px solid rgba(188, 108, 37, 0.5)', padding: '0.6rem 1.2rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
            >
              Clear Log
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid rgba(254, 250, 224, 0.12)', paddingBottom: '0.75rem' }}>
        {['All', 'Warnings', 'Info'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              background: filter === f ? '#8da057' : 'transparent',
              color: filter === f ? '#0a0e07' : '#d4cfb4',
              border: filter === f ? '1px solid #8da057' : '1px solid transparent',
              padding: '0.5rem 1rem',
              borderRadius: '6px',
              fontWeight: filter === f ? 700 : 500,
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            {f} {f === 'Warnings' && `(${notifications.filter(n => n.type === 'warning').length})`}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#d4cfb4' }}>Loading security notifications...</div>
      ) : filteredNotifs.length === 0 ? (
        <div style={{ 
          background: 'rgba(18, 25, 14, 0.65)', 
          border: '1px solid rgba(254, 250, 224, 0.15)', 
          borderRadius: '12px', 
          padding: '4rem 2rem', 
          textAlign: 'center',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)'
        }}>
          <h3 style={{ margin: '0 0 0.5rem 0', color: '#fefae0' }}>All Clear! No Active Alerts</h3>
          <p style={{ color: '#d4cfb4', maxWidth: '400px', margin: '0 auto', fontSize: '0.9rem' }}>
            No security violations, unencrypted services, or rogue nodes are triggering warnings right now.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filteredNotifs.map((notif) => {
            const isWarning = notif.type === 'warning' || notif.type === 'error';
            const isSuccess = notif.type === 'success';
            const borderColor = isWarning ? '#bc6c25' : isSuccess ? '#8da057' : '#dda15e';

            return (
              <div 
                key={notif.id}
                onClick={() => handleMarkAsRead(notif.id)}
                style={{
                  background: 'rgba(18, 25, 14, 0.82)',
                  border: '1px solid rgba(254, 250, 224, 0.12)',
                  borderLeft: `4px solid ${borderColor}`,
                  borderRadius: '10px',
                  padding: '1.25rem 1.5rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  transition: 'transform 0.15s ease, background 0.15s ease',
                  opacity: notif.read ? 0.75 : 1,
                  boxShadow: '0 6px 18px rgba(0, 0, 0, 0.45)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: borderColor, marginTop: '8px', flexShrink: 0 }} />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                      <span style={{ fontWeight: 600, fontSize: '1rem', color: '#fefae0' }}>{notif.title}</span>
                      {!notif.read && (
                        <span style={{ fontSize: '0.7rem', background: '#8da057', color: '#0a0e07', padding: '2px 6px', borderRadius: '4px', fontWeight: 800 }}>
                          NEW
                        </span>
                      )}
                    </div>
                    <div style={{ color: '#d4cfb4', fontSize: '0.9rem', lineHeight: '1.4' }}>{notif.message}</div>
                  </div>
                </div>
                <div style={{ color: '#d4cfb4', fontSize: '0.8rem', whiteSpace: 'nowrap', marginLeft: '1rem' }}>
                  {notif.timestamp}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default NotificationsView;
