import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';

export function UserAvatar({ size = 36, onClick }) {
  return (
    <div 
      className="user-profile-avatar"
      onClick={onClick}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '50%',
        background: '#12180e',
        border: '1.5px solid rgba(254, 250, 224, 0.3)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.6)',
        transition: 'transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease',
        userSelect: 'none',
        flexShrink: 0
      }}
      title="User Profile & Settings"
    >
      <svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="#dda15e">
        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
      </svg>
    </div>
  );
}

function UserProfileMenu({ onLogout, onNavigate, onGoToLanding, wifiSsid }) {
  const [isOpen, setIsOpen] = useState(false);
  
  const getProfile = () => {
    try {
      const saved = localStorage.getItem('netsnoop_profile');
      if (saved) return JSON.parse(saved);
      const authUser = localStorage.getItem('user');
      const parsed = authUser ? JSON.parse(authUser) : null;
      return {
        name: parsed?.username || 'Administrator',
        email: `${(parsed?.username || 'admin').toLowerCase()}@netsnoop.local`,
        role: 'Network Administrator'
      };
    } catch (e) {
      return {
        name: 'Administrator',
        email: 'admin@netsnoop.local',
        role: 'Network Administrator'
      };
    }
  };

  const profile = getProfile();
  const menuRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleOpenProfilePage = () => {
    setIsOpen(false);
    onNavigate('profile');
  };

  const handleLogoutClick = () => {
    setIsOpen(false);
    toast.info('Logging out of NetSnoop...', { theme: 'dark', autoClose: 2000 });
    onLogout();
  };

  return (
    <div style={{ position: 'relative', zIndex: 1000 }} ref={menuRef}>
      {/* Clickable Profile Trigger (Matches User's Avatar Image) */}
      <div 
        onClick={() => setIsOpen(!isOpen)}
        style={{ position: 'relative', cursor: 'pointer' }}
      >
        <UserAvatar size={38} />
        {/* Glowing online indicator */}
        <span 
          style={{
            position: 'absolute',
            bottom: '0',
            right: '0',
            width: '10px',
            height: '10px',
            borderRadius: '50%',
            background: '#8da057',
            border: '2px solid #0a0e07',
            boxShadow: '0 0 8px #8da057'
          }}
        />
      </div>

      {/* Profile Dropdown Popover */}
      {isOpen && (
        <div style={{
          position: 'absolute',
          top: 'calc(100% + 12px)',
          right: 0,
          width: '320px',
          background: 'rgba(12, 16, 10, 0.98)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(254, 250, 224, 0.18)',
          borderRadius: '14px',
          boxShadow: '0 20px 45px rgba(0, 0, 0, 0.8), 0 0 1px rgba(254, 250, 224, 0.2)',
          zIndex: 1000,
          overflow: 'hidden',
          animation: 'fadeIn 0.18s ease-out',
          color: '#fefae0'
        }}>
          {/* Top User Header Card - Clicking this opens the full Profile page */}
          <div 
            onClick={handleOpenProfilePage}
            style={{
              padding: '1.25rem',
              background: 'linear-gradient(135deg, rgba(141, 160, 87, 0.3) 0%, rgba(18, 25, 14, 0.85) 100%)',
              borderBottom: '1px solid rgba(254, 250, 224, 0.12)',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              cursor: 'pointer',
              transition: 'background 0.2s ease'
            }}
            title="Click to view full Profile page"
            onMouseEnter={(e) => e.currentTarget.style.background = 'linear-gradient(135deg, rgba(141, 160, 87, 0.45) 0%, rgba(18, 25, 14, 0.95) 100%)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'linear-gradient(135deg, rgba(141, 160, 87, 0.3) 0%, rgba(18, 25, 14, 0.85) 100%)'}
          >
            <UserAvatar size={48} />
            <div style={{ overflow: 'hidden', flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: '1.05rem', color: '#fefae0', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                  {profile.name}
                </span>
                <span style={{ fontSize: '0.75rem', color: '#dda15e' }}>Open &rarr;</span>
              </div>
              <div style={{ color: '#d4cfb4', fontSize: '0.8rem', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                {profile.email}
              </div>
              <span style={{
                display: 'inline-block',
                marginTop: '4px',
                fontSize: '0.7rem',
                background: 'rgba(141, 160, 87, 0.25)',
                color: '#fefae0',
                padding: '2px 8px',
                borderRadius: '10px',
                fontWeight: 600,
                border: '1px solid rgba(141, 160, 87, 0.5)'
              }}>
                {profile.role}
              </span>
            </div>
          </div>

          {/* Quick Subnet & Session Info */}
          <div style={{
            padding: '0.75rem 1.25rem',
            background: 'rgba(10, 14, 8, 0.6)',
            borderBottom: '1px solid rgba(254, 250, 224, 0.08)',
            fontSize: '0.75rem',
            color: '#d4cfb4',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <span>Network: <strong style={{ color: '#fefae0' }}>{wifiSsid || 'Subnet Mesh'}</strong></span>
            <span style={{ color: '#fefae0', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#8da057' }}></span>
              Session Active
            </span>
          </div>

          {/* Navigation Items */}
          <div style={{ padding: '0.5rem' }}>
            <button
              onClick={handleOpenProfilePage}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.75rem 1rem',
                background: 'rgba(141, 160, 87, 0.2)',
                border: '1px solid rgba(141, 160, 87, 0.5)',
                borderRadius: '8px',
                color: '#fefae0',
                fontSize: '0.9rem',
                cursor: 'pointer',
                textAlign: 'left',
                fontWeight: 600,
                marginBottom: '0.4rem',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(141, 160, 87, 0.35)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(141, 160, 87, 0.2)'}
            >
              <span>Open Profile Page</span>
            </button>

            <button
              onClick={() => {
                setIsOpen(false);
                onNavigate('settings');
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.65rem 1rem',
                background: 'transparent',
                border: 'none',
                borderRadius: '8px',
                color: '#fefae0',
                fontSize: '0.88rem',
                cursor: 'pointer',
                textAlign: 'left',
                fontWeight: 500,
                transition: 'background 0.15s ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(254, 250, 224, 0.08)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
            >
              <span>System & Scan Settings</span>
            </button>

            <button
              onClick={() => {
                setIsOpen(false);
                onNavigate('notifications');
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.65rem 1rem',
                background: 'transparent',
                border: 'none',
                borderRadius: '8px',
                color: '#fefae0',
                fontSize: '0.88rem',
                cursor: 'pointer',
                textAlign: 'left',
                fontWeight: 500,
                transition: 'background 0.15s ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(254, 250, 224, 0.08)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
            >
              <span>Security Event Log</span>
            </button>

            {onGoToLanding && (
              <button
                onClick={() => {
                  setIsOpen(false);
                  onGoToLanding();
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.65rem 1rem',
                  background: 'transparent',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#8da057',
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontWeight: 600,
                  transition: 'background 0.15s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(141, 160, 87, 0.12)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <span>Public Landing Page</span>
              </button>
            )}

            <div style={{ height: '1px', background: 'rgba(254, 250, 224, 0.12)', margin: '0.4rem 0' }} />

            {/* Logout Option Button */}
            <button
              onClick={handleLogoutClick}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.75rem 1rem',
                background: 'rgba(188, 108, 37, 0.2)',
                border: '1px solid rgba(188, 108, 37, 0.45)',
                borderRadius: '8px',
                color: '#dda15e',
                fontSize: '0.9rem',
                cursor: 'pointer',
                textAlign: 'left',
                fontWeight: 600,
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(188, 108, 37, 0.35)';
                e.currentTarget.style.borderColor = '#dda15e';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(188, 108, 37, 0.2)';
                e.currentTarget.style.borderColor = 'rgba(188, 108, 37, 0.45)';
              }}
            >
              <span>Log Out of <span className="brand-title-gradient" style={{ fontSize: '0.9rem' }}>NetSnoop</span></span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserProfileMenu;
