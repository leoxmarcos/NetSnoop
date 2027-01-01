import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';

function DhcpView({ onSelectDevice }) {
  const [dhcpData, setDhcpData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchDhcp = async () => {
    try {
      const res = await axios.get('http://localhost:8000/api/dhcp');
      setDhcpData(res.data);
    } catch (err) {
      console.error('Failed to load DHCP data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDhcp();
    const interval = setInterval(fetchDhcp, 10000);
    return () => clearInterval(interval);
  }, []);

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    toast.success(`Copied ${label} to clipboard!`, { theme: 'dark', autoClose: 2000 });
  };

  const leases = dhcpData?.leases || [];
  const filteredLeases = leases.filter(l => {
    const q = searchTerm.toLowerCase();
    return !q || 
      l.ip.includes(q) || 
      l.mac.toLowerCase().includes(q) || 
      l.hostname.toLowerCase().includes(q) ||
      (l.vendor && l.vendor.toLowerCase().includes(q));
  });

  const poolUtilization = dhcpData ? Math.round((dhcpData.active_leases_count / dhcpData.total_pool_size) * 100) : 0;

  return (
    <div className="view-container" style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', color: '#fefae0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            DHCP Lease Monitor & Subnet Leases
          </h2>
          <p style={{ color: '#d4cfb4', fontSize: '0.9rem', marginTop: '0.5rem' }}>
            Real-time IP address allocations, gateway coordination, and dynamic lease assignments.
          </p>
        </div>
        <button 
          onClick={fetchDhcp}
          style={{ background: 'rgba(141, 160, 87, 0.2)', color: '#fefae0', border: '1px solid rgba(141, 160, 87, 0.5)', padding: '0.6rem 1.2rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
        >
          Refresh Leases
        </button>
      </div>

      {/* Summary Metrics Bar */}
      {dhcpData && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          <div style={{ background: 'rgba(18, 25, 14, 0.82)', border: '1px solid rgba(254, 250, 224, 0.15)', borderRadius: '10px', padding: '1.25rem', borderLeft: '4px solid #dda15e', boxShadow: '0 8px 20px rgba(0, 0, 0, 0.5)' }}>
            <div style={{ color: '#d4cfb4', fontSize: '0.8rem', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Default Gateway</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#fefae0', fontFamily: 'monospace' }}>{dhcpData.gateway_ip}</div>
            <div style={{ fontSize: '0.75rem', color: '#d4cfb4', marginTop: '0.25rem' }}>Primary Router Interface</div>
          </div>

          <div style={{ background: 'rgba(18, 25, 14, 0.82)', border: '1px solid rgba(254, 250, 224, 0.15)', borderRadius: '10px', padding: '1.25rem', borderLeft: '4px solid #8da057', boxShadow: '0 8px 20px rgba(0, 0, 0, 0.5)' }}>
            <div style={{ color: '#d4cfb4', fontSize: '0.8rem', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Subnet Scope</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#fefae0', fontFamily: 'monospace' }}>{dhcpData.subnet_cidr}</div>
            <div style={{ fontSize: '0.75rem', color: '#d4cfb4', marginTop: '0.25rem' }}>Mask: {dhcpData.subnet_mask}</div>
          </div>

          <div style={{ background: 'rgba(18, 25, 14, 0.82)', border: '1px solid rgba(254, 250, 224, 0.15)', borderRadius: '10px', padding: '1.25rem', borderLeft: '4px solid #bc6c25', boxShadow: '0 8px 20px rgba(0, 0, 0, 0.5)' }}>
            <div style={{ color: '#d4cfb4', fontSize: '0.8rem', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Pool Allocation</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#fefae0' }}>
              {dhcpData.active_leases_count} / {dhcpData.total_pool_size}
              <span style={{ fontSize: '0.9rem', color: '#dda15e', marginLeft: '0.5rem' }}>({poolUtilization}%)</span>
            </div>
            {/* Progress Bar */}
            <div style={{ width: '100%', height: '6px', background: 'rgba(254, 250, 224, 0.1)', borderRadius: '3px', marginTop: '0.5rem', overflow: 'hidden' }}>
              <div style={{ width: `${poolUtilization}%`, height: '100%', background: '#bc6c25', borderRadius: '3px' }}></div>
            </div>
          </div>

          <div style={{ background: 'rgba(18, 25, 14, 0.82)', border: '1px solid rgba(254, 250, 224, 0.15)', borderRadius: '10px', padding: '1.25rem', borderLeft: '4px solid #8da057', boxShadow: '0 8px 20px rgba(0, 0, 0, 0.5)' }}>
            <div style={{ color: '#d4cfb4', fontSize: '0.8rem', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Available Free IPs</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#dda15e' }}>{dhcpData.available_ips}</div>
            <div style={{ fontSize: '0.75rem', color: '#d4cfb4', marginTop: '0.25rem' }}>Pool: {dhcpData.lease_pool_start} - {dhcpData.lease_pool_end}</div>
          </div>
        </div>
      )}

      {/* Leases Table */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
          <h3 style={{ fontSize: '1.1rem', color: '#fefae0', margin: 0 }}>
            Assigned Leases & Dynamic Bindings ({filteredLeases.length})
          </h3>
          <input 
            type="text"
            placeholder="Search IP, MAC, hostname..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              background: 'rgba(10, 14, 8, 0.85)',
              border: '1px solid rgba(254, 250, 224, 0.2)',
              color: '#fefae0',
              padding: '0.5rem 1rem',
              borderRadius: '6px',
              fontSize: '0.85rem',
              outline: 'none',
              width: '240px'
            }}
          />
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#d4cfb4' }}>Loading DHCP leases...</div>
        ) : filteredLeases.length === 0 ? (
          <div style={{ background: 'rgba(18, 25, 14, 0.65)', borderRadius: '10px', padding: '3rem', textAlign: 'center', color: '#d4cfb4' }}>
            No leases found matching your search.
          </div>
        ) : (
          <div style={{ background: 'rgba(18, 25, 14, 0.82)', border: '1px solid rgba(254, 250, 224, 0.12)', borderRadius: '10px', overflow: 'hidden', boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ background: 'rgba(10, 14, 8, 0.95)', borderBottom: '1px solid rgba(254, 250, 224, 0.12)', color: '#d4cfb4', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '1rem' }}>Assigned IP</th>
                  <th style={{ padding: '1rem' }}>MAC Hardware Address</th>
                  <th style={{ padding: '1rem' }}>Host / Device Name</th>
                  <th style={{ padding: '1rem' }}>Vendor / Hardware</th>
                  <th style={{ padding: '1rem' }}>Lease Type</th>
                  <th style={{ padding: '1rem' }}>Status</th>
                  <th style={{ padding: '1rem' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeases.map((l, idx) => (
                  <tr key={l.mac || idx} style={{ borderBottom: '1px solid rgba(254, 250, 224, 0.06)' }}>
                    <td style={{ padding: '1rem' }}>
                      <span 
                        onClick={() => copyToClipboard(l.ip, 'IP')} 
                        style={{ fontFamily: 'monospace', color: '#dda15e', fontWeight: 600, cursor: 'pointer' }}
                        title="Click to copy IP"
                      >
                        {l.ip}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span 
                        onClick={() => copyToClipboard(l.mac, 'MAC')} 
                        style={{ fontFamily: 'monospace', color: '#fefae0', cursor: 'pointer' }}
                        title="Click to copy MAC"
                      >
                        {l.mac}
                      </span>
                    </td>
                    <td style={{ padding: '1rem', fontWeight: 600, color: '#fefae0' }}>
                      {l.hostname}
                      {l.is_current && <span style={{ marginLeft: '0.5rem', background: 'rgba(141, 160, 87, 0.25)', color: '#fefae0', border: '1px solid rgba(141, 160, 87, 0.5)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75rem' }}>This PC</span>}
                      {l.is_gateway && <span style={{ marginLeft: '0.5rem', background: 'rgba(141, 160, 87, 0.25)', color: '#dda15e', border: '1px solid rgba(141, 160, 87, 0.5)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75rem' }}>Gateway</span>}
                    </td>
                    <td style={{ padding: '1rem', color: '#d4cfb4' }}>
                      {l.vendor || 'Unknown'}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ 
                        background: l.is_gateway ? 'rgba(141, 160, 87, 0.2)' : 'rgba(254, 250, 224, 0.08)',
                        color: l.is_gateway ? '#dda15e' : '#fefae0',
                        padding: '3px 8px',
                        borderRadius: '4px',
                        fontSize: '0.8rem'
                      }}>
                        {l.lease_type}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#fefae0', fontSize: '0.85rem', fontWeight: 600 }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#8da057', boxShadow: '0 0 6px #8da057' }}></span>
                        {l.status}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <button
                        onClick={() => copyToClipboard(`${l.ip} ${l.mac} ${l.hostname}`, 'Device Details')}
                        style={{ background: 'rgba(141, 160, 87, 0.2)', border: '1px solid rgba(141, 160, 87, 0.5)', color: '#fefae0', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem' }}
                      >
                        Copy Info
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default DhcpView;
