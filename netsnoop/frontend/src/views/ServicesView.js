import React, { useState, useEffect } from 'react';
import axios from 'axios';

function ServicesView({ onSelectDevice }) {
  const [data, setData] = useState({ system_services: [], discovered_network_services: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('All');
  const [search, setSearch] = useState('');

  const fetchServices = async () => {
    try {
      const res = await axios.get('http://localhost:8000/api/services');
      setData(res.data);
    } catch (err) {
      console.error('Failed to load services:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
    const interval = setInterval(fetchServices, 8000);
    return () => clearInterval(interval);
  }, []);

  const discovered = data.discovered_network_services || [];
  const systemServices = data.system_services || [];

  const filteredDiscovered = discovered.filter(s => {
    const matchesCategory = activeTab === 'All' || s.service_type === activeTab;
    const q = search.toLowerCase();
    const matchesSearch = !q || 
      s.service_name.toLowerCase().includes(q) || 
      String(s.port).includes(q) || 
      s.device_name.toLowerCase().includes(q) ||
      s.ip.includes(q);
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="view-container" style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', color: '#fefae0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            Services & Open Port Directory
          </h2>
          <p style={{ color: '#d4cfb4', fontSize: '0.9rem', marginTop: '0.5rem' }}>
            Overview of core background audit engines and network services exposed across all detected devices.
          </p>
        </div>
        <button 
          onClick={fetchServices}
          style={{ background: 'rgba(141, 160, 87, 0.2)', color: '#fefae0', border: '1px solid rgba(141, 160, 87, 0.5)', padding: '0.6rem 1.2rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
        >
          Refresh
        </button>
      </div>

      {/* 1. Core Background System Daemons */}
      <div style={{ marginBottom: '2.5rem' }}>
        <h3 style={{ fontSize: '1.1rem', color: '#fefae0', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          Active <span className="brand-title-gradient" style={{ fontSize: '1.1rem' }}>NetSnoop</span> Background Services
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
          {systemServices.map(srv => (
            <div 
              key={srv.id}
              style={{
                background: 'rgba(18, 25, 14, 0.82)',
                border: '1px solid rgba(254, 250, 224, 0.15)',
                borderRadius: '10px',
                padding: '1.25rem',
                backdropFilter: 'blur(10px)',
                boxShadow: '0 8px 20px rgba(0, 0, 0, 0.5)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                <span style={{ fontWeight: 600, color: '#fefae0', fontSize: '0.95rem' }}>{srv.name}</span>
                <span style={{ 
                  background: 'rgba(141, 160, 87, 0.2)', 
                  color: '#8da057', 
                  border: '1px solid rgba(141, 160, 87, 0.5)',
                  fontSize: '0.75rem', 
                  padding: '2px 8px', 
                  borderRadius: '12px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#8da057', boxShadow: '0 0 6px #8da057' }}></span>
                  {srv.status}
                </span>
              </div>
              <div style={{ color: '#d4cfb4', fontSize: '0.85rem', marginBottom: '0.75rem', minHeight: '38px' }}>
                {srv.description}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#d4cfb4', borderTop: '1px solid rgba(254, 250, 224, 0.08)', paddingTop: '0.5rem' }}>
                <span>Port: <strong style={{ color: '#dda15e' }}>{srv.port}</strong></span>
                <span>Type: <strong style={{ color: '#fefae0' }}>{srv.category}</strong></span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Discovered Network Services */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
          <h3 style={{ fontSize: '1.1rem', color: '#fefae0', margin: 0 }}>
            Discovered Network Services ({filteredDiscovered.length})
          </h3>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <input 
              type="text"
              placeholder="Search service, port, IP..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                background: 'rgba(10, 14, 8, 0.85)',
                border: '1px solid rgba(254, 250, 224, 0.2)',
                color: '#fefae0',
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                fontSize: '0.85rem',
                outline: 'none',
                width: '220px'
              }}
            />
            <div style={{ display: 'flex', gap: '4px', background: 'rgba(10, 14, 8, 0.7)', padding: '4px', borderRadius: '8px' }}>
              {['All', 'Web', 'Remote Admin', 'File Sharing'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    background: activeTab === tab ? '#8da057' : 'transparent',
                    color: activeTab === tab ? '#0a0e07' : '#d4cfb4',
                    border: 'none',
                    padding: '4px 10px',
                    borderRadius: '4px',
                    fontSize: '0.8rem',
                    fontWeight: activeTab === tab ? 700 : 500,
                    cursor: 'pointer'
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#d4cfb4' }}>Probing open services...</div>
        ) : filteredDiscovered.length === 0 ? (
          <div style={{ 
            background: 'rgba(18, 25, 14, 0.6)', 
            border: '1px solid rgba(254, 250, 224, 0.15)', 
            borderRadius: '10px', 
            padding: '3rem', 
            textAlign: 'center',
            color: '#d4cfb4'
          }}>
            No open services matching the current filter.
          </div>
        ) : (
          <div style={{ background: 'rgba(18, 25, 14, 0.82)', border: '1px solid rgba(254, 250, 224, 0.12)', borderRadius: '10px', overflow: 'hidden', boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ background: 'rgba(10, 14, 8, 0.95)', borderBottom: '1px solid rgba(254, 250, 224, 0.12)', color: '#d4cfb4', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '1rem' }}>Port</th>
                  <th style={{ padding: '1rem' }}>Service</th>
                  <th style={{ padding: '1rem' }}>Category</th>
                  <th style={{ padding: '1rem' }}>Host Device</th>
                  <th style={{ padding: '1rem' }}>IP Address</th>
                  <th style={{ padding: '1rem' }}>Security Exposure</th>
                </tr>
              </thead>
              <tbody>
                {filteredDiscovered.map((svc, idx) => {
                  const isRisky = svc.risk_level.toLowerCase().includes('critical') || svc.risk_level.toLowerCase().includes('high');
                  const isMod = svc.risk_level.toLowerCase().includes('moderate');

                  return (
                    <tr 
                      key={idx}
                      style={{ borderBottom: '1px solid rgba(254, 250, 224, 0.06)', transition: 'background 0.15s' }}
                    >
                      <td style={{ padding: '1rem' }}>
                        <span style={{ 
                          background: 'rgba(10, 14, 8, 0.8)', 
                          color: '#dda15e', 
                          border: '1px solid rgba(254, 250, 224, 0.2)',
                          padding: '3px 8px', 
                          borderRadius: '4px', 
                          fontFamily: 'monospace',
                          fontWeight: 700 
                        }}>
                          {svc.port}/{svc.protocol}
                        </span>
                      </td>
                      <td style={{ padding: '1rem', fontWeight: 600, color: '#fefae0' }}>
                        {svc.service_name}
                      </td>
                      <td style={{ padding: '1rem', color: '#d4cfb4' }}>
                        {svc.service_type}
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <span style={{ color: '#fefae0', fontWeight: 500 }}>{svc.device_name}</span>
                        <span style={{ display: 'block', fontSize: '0.75rem', color: '#d4cfb4' }}>{svc.vendor}</span>
                      </td>
                      <td style={{ padding: '1rem', fontFamily: 'monospace', color: '#dda15e' }}>
                        {svc.ip}
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <span style={{
                          background: isRisky ? 'rgba(188, 108, 37, 0.25)' : isMod ? 'rgba(221, 161, 94, 0.25)' : 'rgba(141, 160, 87, 0.2)',
                          color: isRisky ? '#bc6c25' : isMod ? '#dda15e' : '#8da057',
                          border: `1px solid ${isRisky ? 'rgba(188, 108, 37, 0.6)' : isMod ? 'rgba(221, 161, 94, 0.6)' : 'rgba(141, 160, 87, 0.5)'}`,
                          padding: '3px 8px',
                          borderRadius: '4px',
                          fontSize: '0.8rem',
                          fontWeight: 600
                        }}>
                          {svc.risk_level}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default ServicesView;
