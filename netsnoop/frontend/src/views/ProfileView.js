import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { UserAvatar } from '../UserProfileMenu';

function ProfileView({ onLogout, wifiSsid }) {
  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('netsnoop_profile');
      if (saved) return JSON.parse(saved);
      const authUser = localStorage.getItem('user');
      const parsed = authUser ? JSON.parse(authUser) : null;
      return {
        name: parsed?.username || 'Administrator',
        email: `${(parsed?.username || 'admin').toLowerCase()}@netsnoop.local`,
        role: 'Network Administrator',
        organization: 'NetSnoop Security Operations',
        clearance: 'Super Admin (Full Privileges)',
        location: 'Local Host Station'
      };
    } catch (e) {
      return {
        name: 'Administrator',
        email: 'admin@netsnoop.local',
        role: 'Network Administrator',
        organization: 'NetSnoop Security Operations',
        clearance: 'Super Admin (Full Privileges)',
        location: 'Local Host Station'
      };
    }
  });

  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [organization, setOrganization] = useState(profile.organization || 'NetSnoop Security Operations');

  const handleSave = (e) => {
    e.preventDefault();
    const updated = {
      ...profile,
      name: name.trim() || 'Administrator',
      email: email.trim() || 'admin@netsnoop.local',
      organization: organization.trim() || 'NetSnoop Security Operations'
    };
    setProfile(updated);
    localStorage.setItem('netsnoop_profile', JSON.stringify(updated));
    toast.success('Profile details saved successfully!', { theme: 'dark' });
  };

  return (
    <div className="view-container" style={{ padding: '2rem', maxWidth: '1100px', margin: '0 auto', color: '#fefae0' }}>
      {/* Top Banner Card */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(18, 25, 14, 0.95) 0%, rgba(10, 14, 8, 0.98) 100%)',
        border: '1px solid rgba(254, 250, 224, 0.2)',
        borderRadius: '16px',
        padding: '2.5rem 2rem',
        marginBottom: '2rem',
        boxShadow: '0 15px 35px rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(16px)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Decorative background glow */}
        <div style={{
          position: 'absolute',
          top: '-60px',
          right: '-60px',
          width: '240px',
          height: '240px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(141, 160, 87, 0.35) 0%, transparent 70%)',
          pointerEvents: 'none'
        }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem', position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            <div style={{ position: 'relative' }}>
              <UserAvatar size={72} />
              <span style={{
                position: 'absolute',
                bottom: '2px',
                right: '2px',
                width: '16px',
                height: '16px',
                borderRadius: '50%',
                background: '#8da057',
                border: '3px solid #0a0e07',
                boxShadow: '0 0 8px #8da057'
              }} />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: '1.8rem', fontWeight: 700, color: '#fefae0' }}>
                  {profile.name}
                </h1>
                <span style={{
                  background: 'rgba(141, 160, 87, 0.25)',
                  color: '#fefae0',
                  border: '1px solid rgba(141, 160, 87, 0.5)',
                  padding: '3px 10px',
                  borderRadius: '12px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}>
                  {profile.role}
                </span>
              </div>

            </div>
          </div>

          {/* Quick Logout Button */}
          <div>
            <button
              onClick={onLogout}
              style={{
                background: 'rgba(188, 108, 37, 0.2)',
                color: '#dda15e',
                border: '1px solid rgba(188, 108, 37, 0.5)',
                padding: '0.75rem 1.5rem',
                borderRadius: '8px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.95rem',
                transition: 'all 0.2s ease',
                boxShadow: '0 4px 15px rgba(20, 28, 12, 0.4)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(188, 108, 37, 0.35)';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(188, 108, 37, 0.2)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              Log Out
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Account Info + Permissions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem', marginBottom: '2rem' }}>
        {/* Card 1: Edit Account Information */}
        <div style={{
          background: 'rgba(18, 25, 14, 0.82)',
          border: '1px solid rgba(254, 250, 224, 0.15)',
          borderRadius: '14px',
          padding: '2rem',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)'
        }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#fefae0', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            Profile Details
          </h2>
          <p style={{ color: '#d4cfb4', fontSize: '0.85rem', marginBottom: '1.75rem' }}>
            Update your administrative contact information and display preferences.
          </p>

          <form onSubmit={handleSave}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '1.75rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#fefae0', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                  Display Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    background: 'rgba(10, 14, 8, 0.85)',
                    border: '1px solid rgba(254, 250, 224, 0.2)',
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    color: '#fefae0',
                    fontSize: '0.95rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#fefae0', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    background: 'rgba(10, 14, 8, 0.85)',
                    border: '1px solid rgba(254, 250, 224, 0.2)',
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    color: '#fefae0',
                    fontSize: '0.95rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#fefae0', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                  Organization / Unit
                </label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'rgba(10, 14, 8, 0.85)',
                    border: '1px solid rgba(254, 250, 224, 0.2)',
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    color: '#fefae0',
                    fontSize: '0.95rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              style={{
                background: 'linear-gradient(135deg, #8da057 0%, #68793b 100%)',
                color: '#0a0e07',
                border: '1px solid rgba(254, 250, 224, 0.3)',
                padding: '0.75rem 1.75rem',
                borderRadius: '8px',
                fontWeight: 700,
                cursor: 'pointer',
                fontSize: '0.95rem',
                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.5)'
              }}
            >
              Save Profile Changes
            </button>
          </form>
        </div>

        {/* Card 2: Security Clearance & Active Permissions */}
        <div style={{
          background: 'rgba(18, 25, 14, 0.82)',
          border: '1px solid rgba(254, 250, 224, 0.15)',
          borderRadius: '14px',
          padding: '2rem',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)'
        }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#fefae0', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            Administrative Permissions
          </h2>
          <p style={{ color: '#d4cfb4', fontSize: '0.85rem', marginBottom: '1.75rem' }}>
            Current authorization level and active network security capabilities.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.75rem' }}>
            {[
              { label: 'Subnet Discovery & ARP Sweeper', level: 'Granted', desc: 'Read ARP neighbor caches and detect endpoints in real-time.' },
              { label: 'Multi-threaded Port Scanner', level: 'Granted', desc: 'Execute TCP SYN/Connect probes on network ports 1-65535.' },
              { label: 'Firewall Device Quarantine', level: 'Granted', desc: 'Simulate MAC-level isolation and push firewall drop rules.' },
              { label: 'VLAN & Logical Segmentation', level: 'Granted', desc: 'Categorize endpoints into Core, IoT, Client, and Guest VLANs.' }
            ].map((perm, idx) => (
              <div key={idx} style={{
                background: 'rgba(10, 14, 8, 0.75)',
                border: '1px solid rgba(254, 250, 224, 0.1)',
                borderRadius: '8px',
                padding: '0.85rem 1rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                  <span style={{ fontWeight: 600, color: '#fefae0', fontSize: '0.9rem' }}>{perm.label}</span>
                  <span style={{ fontSize: '0.75rem', background: 'rgba(141, 160, 87, 0.2)', color: '#8da057', border: '1px solid rgba(141, 160, 87, 0.5)', padding: '2px 8px', borderRadius: '4px', fontWeight: 700 }}>
                    {perm.level}
                  </span>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#d4cfb4' }}>{perm.desc}</div>
              </div>
            ))}
          </div>

          <div style={{
            background: 'rgba(10, 14, 8, 0.75)',
            border: '1px solid rgba(254, 250, 224, 0.1)',
            borderRadius: '8px',
            padding: '1rem',
            fontSize: '0.8rem',
            color: '#d4cfb4'
          }}>
            <div>Active Session: <strong style={{ color: '#dda15e' }}>Authenticated (24h Token)</strong></div>
            <div style={{ marginTop: '0.25rem' }}>Connected Interface: <strong style={{ color: '#fefae0' }}>{wifiSsid || 'Default Gateway'}</strong></div>
          </div>
        </div>
      </div>

      {/* Danger Zone: Logout Section */}
      <div style={{
        background: 'rgba(188, 108, 37, 0.12)',
        border: '1px solid rgba(188, 108, 37, 0.35)',
        borderRadius: '14px',
        padding: '1.75rem 2rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1.5rem'
      }}>
        <div>
          <h3 style={{ margin: '0 0 0.35rem 0', color: '#bc6c25', fontSize: '1.15rem', fontWeight: 700 }}>
            Session Termination
          </h3>
          <p style={{ margin: 0, color: '#d4cfb4', fontSize: '0.88rem' }}>
            Sign out of this administrative session. You will be redirected to the sign-in screen.
          </p>
        </div>

        <button
          onClick={onLogout}
          style={{
            background: '#bc6c25',
            color: '#fefae0',
            border: '1px solid rgba(254, 250, 224, 0.2)',
            padding: '0.75rem 1.75rem',
            borderRadius: '8px',
            fontWeight: 700,
            cursor: 'pointer',
            fontSize: '0.95rem',
            boxShadow: '0 4px 15px rgba(188, 108, 37, 0.4)',
            transition: 'background 0.2s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = '#a25b1e'}
          onMouseLeave={(e) => e.currentTarget.style.background = '#bc6c25'}
        >
          Log Out of <span className="brand-title-gradient" style={{ fontSize: '1rem', marginLeft: '0.25rem' }}>NetSnoop</span>
        </button>
      </div>
    </div>
  );
}

export default ProfileView;
