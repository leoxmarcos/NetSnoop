import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';

function SegmentsView({ onSelectDevice }) {
  const [segments, setSegments] = useState([]);
  const [selectedSegment, setSelectedSegment] = useState('Core Infrastructure');
  const [loading, setLoading] = useState(true);

  const fetchSegments = async () => {
    try {
      const res = await axios.get('http://localhost:8000/api/segments');
      const list = res.data.segments || [];
      setSegments(list);
      if (list.length > 0 && !selectedSegment) {
        setSelectedSegment(list[0].name);
      }
    } catch (err) {
      console.error('Failed to load segments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSegments();
  }, []);

  const handleReassign = async (mac, newSegment) => {
    try {
      await axios.post('http://localhost:8000/api/segments/assign', {
        mac,
        segment: newSegment
      });
      toast.success(`Assigned device to ${newSegment}!`, { theme: 'dark' });
      fetchSegments();
    } catch (err) {
      toast.error('Failed to reassign device segment.');
    }
  };

  const currentSegmentObj = segments.find(s => s.name === selectedSegment) || segments[0];

  return (
    <div className="view-container" style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', color: '#fefae0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            Network Segmentation & VLAN Policy
          </h2>
          <p style={{ color: '#d4cfb4', fontSize: '0.9rem', marginTop: '0.5rem' }}>
            Isolate sensitive hosts, separate untrusted IoT hardware, and govern traffic policies across logical segments.
          </p>
        </div>
        <button 
          onClick={fetchSegments}
          style={{ background: 'rgba(141, 160, 87, 0.2)', color: '#fefae0', border: '1px solid rgba(141, 160, 87, 0.5)', padding: '0.6rem 1.2rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
        >
          Refresh
        </button>
      </div>

      {/* Segment Category Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '2.5rem' }}>
        {segments.map(seg => {
          const isSelected = seg.name === selectedSegment;
          return (
            <div 
              key={seg.name}
              onClick={() => setSelectedSegment(seg.name)}
              style={{
                background: isSelected ? 'rgba(141, 160, 87, 0.22)' : 'rgba(18, 25, 14, 0.82)',
                border: isSelected ? '2px solid #8da057' : '1px solid rgba(254, 250, 224, 0.12)',
                borderTop: `4px solid ${isSelected ? '#dda15e' : '#8da057'}`,
                borderRadius: '10px',
                padding: '1.25rem',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                backdropFilter: 'blur(10px)',
                boxShadow: isSelected ? '0 10px 25px rgba(141, 160, 87, 0.25)' : '0 8px 20px rgba(0, 0, 0, 0.5)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontWeight: 700, color: '#fefae0', fontSize: '1.05rem' }}>{seg.name}</span>
                <span style={{ fontSize: '0.75rem', background: 'rgba(254, 250, 224, 0.1)', color: '#dda15e', padding: '2px 8px', borderRadius: '4px', fontFamily: 'monospace' }}>
                  {seg.vlan}
                </span>
              </div>
              <div style={{ color: '#d4cfb4', fontSize: '0.85rem', marginBottom: '1rem', minHeight: '38px' }}>
                {seg.description}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(254, 250, 224, 0.08)', paddingTop: '0.75rem' }}>
                <span style={{ fontSize: '0.9rem', color: '#fefae0', fontWeight: 600 }}>
                  {seg.device_count} device{seg.device_count === 1 ? '' : 's'}
                </span>
                {seg.risky_count > 0 ? (
                  <span style={{ background: 'rgba(188, 108, 37, 0.25)', color: '#bc6c25', fontSize: '0.75rem', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
                    {seg.risky_count} at risk
                  </span>
                ) : (
                  <span style={{ color: '#8da057', fontSize: '0.75rem', fontWeight: 600 }}>
                    Healthy
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Segment Devices Table */}
      {currentSegmentObj && (
        <div style={{ background: 'rgba(18, 25, 14, 0.82)', border: '1px solid rgba(254, 250, 224, 0.12)', borderRadius: '10px', padding: '1.5rem', backdropFilter: 'blur(10px)', boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div>
              <h3 style={{ fontSize: '1.2rem', margin: 0, color: '#fefae0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                Devices in {currentSegmentObj.name}
                <span style={{ fontSize: '0.8rem', background: 'rgba(141, 160, 87, 0.25)', color: '#dda15e', border: '1px solid rgba(141, 160, 87, 0.5)', padding: '2px 8px', borderRadius: '4px' }}>
                  {currentSegmentObj.vlan}
                </span>
              </h3>
              <p style={{ color: '#d4cfb4', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                Use the policy reassign selector below to dynamically isolate or categorize endpoints.
              </p>
            </div>
          </div>

          {currentSegmentObj.devices.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#d4cfb4' }}>
              No devices currently assigned to this segment.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ background: 'rgba(10, 14, 8, 0.95)', borderBottom: '1px solid rgba(254, 250, 224, 0.12)', color: '#d4cfb4', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '0.9rem' }}>Device</th>
                  <th style={{ padding: '0.9rem' }}>IP Address</th>
                  <th style={{ padding: '0.9rem' }}>Hardware / MAC</th>
                  <th style={{ padding: '0.9rem' }}>Security Posture</th>
                  <th style={{ padding: '0.9rem' }}>Reassign Segment</th>
                </tr>
              </thead>
              <tbody>
                {currentSegmentObj.devices.map((d, i) => {
                  const isRisky = d.status === 'risky' || d.status === 'HIGH' || d.status === 'CRITICAL';
                  const isQuarantined = d.status === 'QUARANTINED';

                  return (
                    <tr key={d.mac || i} style={{ borderBottom: '1px solid rgba(254, 250, 224, 0.06)' }}>
                      <td style={{ padding: '0.9rem' }}>
                        <span style={{ fontWeight: 600, color: '#fefae0' }}>
                          {d.custom_name || d.hostname || d.ip}
                        </span>
                        {d.is_current_device && <span style={{ marginLeft: '0.5rem', background: 'rgba(141, 160, 87, 0.25)', color: '#fefae0', border: '1px solid rgba(141, 160, 87, 0.5)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75rem' }}>This PC</span>}
                        {d.is_gateway && <span style={{ marginLeft: '0.5rem', background: 'rgba(141, 160, 87, 0.25)', color: '#dda15e', border: '1px solid rgba(141, 160, 87, 0.5)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75rem' }}>Gateway</span>}
                        <div style={{ fontSize: '0.75rem', color: '#d4cfb4' }}>{d.vendor || 'Unknown Hardware'}</div>
                      </td>
                      <td style={{ padding: '0.9rem', fontFamily: 'monospace', color: '#dda15e' }}>{d.ip}</td>
                      <td style={{ padding: '0.9rem', fontFamily: 'monospace', color: '#fefae0' }}>{d.mac}</td>
                      <td style={{ padding: '0.9rem' }}>
                        <span style={{
                          background: isQuarantined ? 'rgba(64, 74, 48, 0.4)' : isRisky ? 'rgba(188, 108, 37, 0.25)' : 'rgba(141, 160, 87, 0.2)',
                          color: isQuarantined ? '#d4cfb4' : isRisky ? '#bc6c25' : '#8da057',
                          border: `1px solid ${isQuarantined ? 'rgba(254, 250, 224, 0.2)' : isRisky ? 'rgba(188, 108, 37, 0.6)' : 'rgba(141, 160, 87, 0.5)'}`,
                          padding: '3px 8px',
                          borderRadius: '4px',
                          fontSize: '0.8rem',
                          fontWeight: 600
                        }}>
                          {isQuarantined ? 'Quarantined' : isRisky ? 'Risky' : 'Secure'}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem' }}>
                        <select
                          value={currentSegmentObj.name}
                          onChange={(e) => handleReassign(d.mac, e.target.value)}
                          style={{
                            background: 'rgba(10, 14, 8, 0.85)',
                            border: '1px solid rgba(254, 250, 224, 0.2)',
                            color: '#fefae0',
                            padding: '0.4rem 0.6rem',
                            borderRadius: '4px',
                            fontSize: '0.8rem',
                            outline: 'none',
                            cursor: 'pointer'
                          }}
                        >
                          {segments.map(s => (
                            <option key={s.name} value={s.name}>{s.name} ({s.vlan})</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

export default SegmentsView;
