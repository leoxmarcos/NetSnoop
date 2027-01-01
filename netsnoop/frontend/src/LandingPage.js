import React, { useState } from 'react';
import './LandingPage.css';
import step1Img from './assets/step1_setup.jpg';
import step2Img from './assets/step2_daemon.jpg';
import step3Img from './assets/step3_topology.jpg';

function LandingPage({ 
  onLaunch, 
  onLogin, 
  onSignUp, 
  onGoToDashboard, 
  onLogout, 
  isAuthenticated = false 
}) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedStep, setCopiedStep] = useState(null);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email || !email.includes('@')) return;
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setSubscribed(true);
      setEmail('');
    }, 600);
  };

  const handleCopyCode = (text, stepIndex) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedStep(stepIndex);
      setTimeout(() => setCopiedStep(null), 2000);
    }
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const step1Code = `git clone https://github.com/placeholder/netsnoop.git
cd netsnoop/python-backend
python -m venv venv
.\\venv\\Scripts\\activate   # On Linux/macOS: source venv/bin/activate
pip install -r requirements.txt`;

  const step2Code = `# Run with administrative / root privileges for raw socket access
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload`;

  const step3Code = `cd ../frontend
npm install
npm start
# Open http://localhost:3000 and click "Scan Network"`;

  return (
    <div className="landing-container">
      {/* Top Navigation Bar */}
      <header className="landing-navbar">
        <div className="nav-container">
          <div className="nav-brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <span className="brand-logo">
              <span className="brand-text">NetSnoop</span>
            </span>
            <span className="brand-engine-badge">
              <span className="pulse-dot"></span> LOCAL ENGINE
            </span>
          </div>

          <nav className="nav-links">
            <button type="button" onClick={() => scrollToSection('features')} className="nav-link-btn">Features</button>
            <button type="button" onClick={() => scrollToSection('how-it-works')} className="nav-link-btn">How It Works</button>
            <button type="button" onClick={() => scrollToSection('security')} className="nav-link-btn">Security</button>
            <button type="button" onClick={() => scrollToSection('newsletter')} className="nav-link-btn">Newsletter</button>
          </nav>

          <div className="nav-actions">
            {isAuthenticated ? (
              <>
                <button 
                  type="button" 
                  className="nav-btn nav-btn-primary" 
                  onClick={onGoToDashboard || onLaunch}
                >
                  Dashboard
                </button>
                {onLogout && (
                  <button 
                    type="button" 
                    className="nav-btn nav-btn-ghost" 
                    onClick={onLogout}
                  >
                    Logout
                  </button>
                )}
              </>
            ) : (
              <>
                <button 
                  type="button" 
                  className="nav-btn nav-btn-login" 
                  onClick={onLogin || onLaunch}
                >
                  Login
                </button>
                <button 
                  type="button" 
                  className="nav-btn nav-btn-signup" 
                  onClick={onSignUp || onLaunch}
                >
                  Sign Up
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-section" id="hero">
        <div className="glowing-orb orb-1"></div>
        <div className="glowing-orb orb-2"></div>
        <div className="glowing-orb orb-3"></div>

        <div className="hero-content">
          <div className="hero-badge">
            <span className="hero-badge-dot"></span>
            <span>Local Network Auditing & Real-Time Topology Suite</span>
          </div>

          <h1 className="hero-title">
            <span className="gradient-text">NetSnoop:</span> Visualize & Audit Every Device in Real-Time
          </h1>

          <p className="hero-subtitle">
            Autonomous multi-threaded ARP/ICMP subnet sweeps, instant CVE port vulnerability auditing, rogue DHCP monitoring, and animated D3 physics topology — running 100% locally with zero external cloud telemetry.
          </p>

          <div className="hero-actions">
            {isAuthenticated ? (
              <button className="cta-button" onClick={onGoToDashboard || onLaunch}>
                <span className="cta-text">Open Live Dashboard →</span>
                <div className="cta-glow"></div>
              </button>
            ) : (
              <button className="cta-button" onClick={onSignUp || onLaunch}>
                <span className="cta-text">Get Started Free →</span>
                <div className="cta-glow"></div>
              </button>
            )}

            <button className="secondary-button" onClick={() => scrollToSection('how-it-works')}>
              <span>Quick Setup Guide ↓</span>
            </button>
          </div>

          {/* Key Metrics Strip */}
          <div className="hero-stats-strip">
            <div className="stat-card">
              <span className="stat-value">&lt; 3.0s</span>
              <span className="stat-label">Subnet Sweep Latency</span>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-card">
              <span className="stat-value">45,000+</span>
              <span className="stat-label">OUI Vendor Signatures</span>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-card">
              <span className="stat-value">Zero</span>
              <span className="stat-label">Cloud Telemetry / 100% Local</span>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-card">
              <span className="stat-value">D3 Radial</span>
              <span className="stat-label">Physics Force Topology</span>
            </div>
          </div>
        </div>

        {/* Live Interactive Preview Card Mockup */}
        <div className="hero-preview-container">
          <div className="preview-window">
            <div className="preview-window-header">
              <div className="window-dots">
                <span className="window-dot red"></span>
                <span className="window-dot yellow"></span>
                <span className="window-dot green"></span>
              </div>
              <div className="preview-window-title">
                <span className="brand-text">NetSnoop</span> Live Topology & Probe Feed
              </div>
              <div className="preview-window-status">
                <span className="pulse-dot"></span> STREAMING
              </div>
            </div>

            <div className="preview-window-body">
              <div className="preview-graph-visual">
                <div className="simulated-gateway">
                  <div className="node-ring"></div>
                  <div className="gateway-node">
                    <span className="gw-label">GATEWAY (192.168.1.1)</span>
                  </div>
                </div>

                <div className="simulated-satellite sat-1">
                  <div className="sat-dot secure"></div>
                  <div className="sat-info">
                    <span className="sat-title">Desktop-Workstation</span>
                    <span className="sat-meta">192.168.1.14 • Intel OUI • Secure</span>
                  </div>
                </div>

                <div className="simulated-satellite sat-2">
                  <div className="sat-dot warning"></div>
                  <div className="sat-info">
                    <span className="sat-title">ESP32-SmartSocket</span>
                    <span className="sat-meta">192.168.1.42 • Espressif • Port 23 Open</span>
                  </div>
                </div>

                <div className="simulated-satellite sat-3">
                  <div className="sat-dot secure"></div>
                  <div className="sat-info">
                    <span className="sat-title">MacBook-Pro-M2</span>
                    <span className="sat-meta">192.168.1.88 • Apple • Secure</span>
                  </div>
                </div>

                <div className="simulated-satellite sat-4">
                  <div className="sat-dot secure"></div>
                  <div className="sat-info">
                    <span className="sat-title">Ubuntu-Lab-Server</span>
                    <span className="sat-meta">192.168.1.105 • Linux • Ports 22, 80</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities Section */}
      <section className="features-section" id="features">
        <div className="section-header-wrap">
          <span className="section-pill">ENTERPRISE-GRADE CAPABILITIES</span>
          <h2 className="section-heading">Everything You Need for Total Network Visibility</h2>
          <p className="section-subtext">
            Designed for network administrators, penetration testers, and homelab enthusiasts who require granular real-time visibility without bloated agents or external subscriptions.
          </p>
        </div>

        <div className="features-grid">
          <div className="feature-card">
            <h3>Multi-Threaded ARP Sweeper</h3>
            <p>Rapidly broadcasts raw ARP/ICMP packets across your local /24 subnet or custom CIDR range to detect active hosts in under three seconds.</p>
            <div className="feature-tags">
              <span className="tag-pill">Scapy</span>
              <span className="tag-pill">ARP/ICMP</span>
              <span className="tag-pill">Sub-Second</span>
            </div>
          </div>

          <div className="feature-card">
            <h3>Dynamic D3.js Force Map</h3>
            <p>Physics-directed force graph dynamically organizes nodes around the router gateway. Includes full mouse zoom, pan, node drag-pinning, and 760px expand mode.</p>
            <div className="feature-tags">
              <span className="tag-pill">D3.js v7</span>
              <span className="tag-pill">Zoom & Pan</span>
              <span className="tag-pill">Force Physics</span>
            </div>
          </div>

          <div className="feature-card">
            <h3>Port Vulnerability Engine</h3>
            <p>Autonomous socket scanner probes high-risk services (SSH, Telnet, HTTP, SMB, RDP) and calculates a weighted risk severity score (Low, Medium, High, Critical).</p>
            <div className="feature-tags">
              <span className="tag-pill">CVE Heuristics</span>
              <span className="tag-pill">Port Audit</span>
              <span className="tag-pill">Risk Scoring</span>
            </div>
          </div>

          <div className="feature-card">
            <h3>Rogue DHCP & Gateway Watchdog</h3>
            <p>Monitors broadcast DHCP traffic to detect rogue servers, unauthorized address leases, and potential ARP cache poisoning attempts.</p>
            <div className="feature-tags">
              <span className="tag-pill">DHCP Sniffer</span>
              <span className="tag-pill">Anti-Spoof</span>
              <span className="tag-pill">Security Guard</span>
            </div>
          </div>

          <div className="feature-card">
            <h3>IEEE OUI Hardware Matching</h3>
            <p>Instant vendor identification matching MAC addresses against over 45,000 IEEE manufacturer records, combined with NetBIOS host discovery.</p>
            <div className="feature-tags">
              <span className="tag-pill">IEEE OUI</span>
              <span className="tag-pill">NetBIOS</span>
              <span className="tag-pill">Asset Tagging</span>
            </div>
          </div>

          <div className="feature-card">
            <h3>WebSocket Real-Time Stream</h3>
            <p>Zero-latency bi-directional WebSocket connection feeds live updates, connection drops, and risk alerts straight to your browser without page refresh.</p>
            <div className="feature-tags">
              <span className="tag-pill">WebSockets</span>
              <span className="tag-pill">FastAPI</span>
              <span className="tag-pill">Live React Feed</span>
            </div>
          </div>
        </div>
      </section>

      {/* "How It Works" Section */}
      <section className="how-it-works-section" id="how-it-works">
        <div className="section-header-wrap">
          <span className="section-pill">DEVELOPER-FRIENDLY SETUP</span>
          <h2 className="section-heading">How It Works in 3 Simple Steps</h2>
          <p className="section-subtext">
            Get your NetSnoop network auditing platform up and running in minutes on Windows, macOS, or Linux.
          </p>
        </div>

        <div className="steps-container">
          {/* Step 1 */}
          <div className="step-card">
            <div className="step-image-wrap">
              <img src={step1Img} alt="Step 1: Clone & Prepare Environment" className="step-bg-image" />
              <div className="step-image-gradient" />
            </div>

            {/* Resting Preview Bar */}
            <div className="step-preview-bar">
              <span className="step-badge">STEP 01</span>
              <h3 className="step-preview-title">Clone & Prepare Environment</h3>
              <div className="step-hover-prompt">
                <span>Hover to reveal setup code</span>
                <span className="prompt-arrow">↑</span>
              </div>
            </div>

            {/* Hover Reveal Content Drawer */}
            <div className="step-hover-content">
              <div className="step-hover-inner">
                <span className="step-badge">STEP 01</span>
                <h3>Clone & Prepare Environment</h3>
                <p>Set up a Python 3.10+ virtual environment and install Scapy, FastAPI, Uvicorn, and network packet capture dependencies.</p>
                <div className="code-block-container">
                  <div className="code-header">
                    <span>Terminal — Setup Backend</span>
                    <button 
                      type="button" 
                      className="copy-btn" 
                      onClick={() => handleCopyCode(step1Code, 1)}
                    >
                      {copiedStep === 1 ? '✓ Copied' : 'Copy'}
                    </button>
                  </div>
                  <pre className="code-snippet"><code>{step1Code}</code></pre>
                </div>
              </div>
            </div>
          </div>

          {/* Step 2 */}
          <div className="step-card">
            <div className="step-image-wrap">
              <img src={step2Img} alt="Step 2: Launch FastAPI Core Daemon" className="step-bg-image" />
              <div className="step-image-gradient" />
            </div>

            {/* Resting Preview Bar */}
            <div className="step-preview-bar">
              <span className="step-badge">STEP 02</span>
              <h3 className="step-preview-title">Launch FastAPI Core Daemon</h3>
              <div className="step-hover-prompt">
                <span>Hover to reveal setup code</span>
                <span className="prompt-arrow">↑</span>
              </div>
            </div>

            {/* Hover Reveal Content Drawer */}
            <div className="step-hover-content">
              <div className="step-hover-inner">
                <span className="step-badge">STEP 02</span>
                <h3>Launch FastAPI Core Daemon</h3>
                <p>Execute the core backend server with appropriate permissions for raw network sockets and background packet sniffer threads.</p>
                <div className="code-block-container">
                  <div className="code-header">
                    <span>Terminal — Start Server</span>
                    <button 
                      type="button" 
                      className="copy-btn" 
                      onClick={() => handleCopyCode(step2Code, 2)}
                    >
                      {copiedStep === 2 ? '✓ Copied' : 'Copy'}
                    </button>
                  </div>
                  <pre className="code-snippet"><code>{step2Code}</code></pre>
                </div>
              </div>
            </div>
          </div>

          {/* Step 3 */}
          <div className="step-card">
            <div className="step-image-wrap">
              <img src={step3Img} alt="Step 3: Start Frontend & Scan Network" className="step-bg-image" />
              <div className="step-image-gradient" />
            </div>

            {/* Resting Preview Bar */}
            <div className="step-preview-bar">
              <span className="step-badge">STEP 03</span>
              <h3 className="step-preview-title">Start Frontend & Scan Network</h3>
              <div className="step-hover-prompt">
                <span>Hover to reveal setup code</span>
                <span className="prompt-arrow">↑</span>
              </div>
            </div>

            {/* Hover Reveal Content Drawer */}
            <div className="step-hover-content">
              <div className="step-hover-inner">
                <span className="step-badge">STEP 03</span>
                <h3>Start Frontend & Scan Network</h3>
                <p>Launch the React console on port 3000, trigger an automated ARP sweep, and watch your local network map assemble in real-time.</p>
                <div className="code-block-container">
                  <div className="code-header">
                    <span>Terminal — Frontend Console</span>
                    <button 
                      type="button" 
                      className="copy-btn" 
                      onClick={() => handleCopyCode(step3Code, 3)}
                    >
                      {copiedStep === 3 ? '✓ Copied' : 'Copy'}
                    </button>
                  </div>
                  <pre className="code-snippet"><code>{step3Code}</code></pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Security & Ethics Section */}
      <section className="disclaimer-section" id="security">
        <div className="disclaimer-box">
          <div className="disclaimer-text">
            <h4>Security, Privacy & Authorized Auditing Policy</h4>
            <p>
              NetSnoop is built exclusively for authorized network administration, home lab inventory, and educational security research. Never execute intrusive port probes or deep scans against networks you do not own or without explicit written permission. All packet capture and vendor lookups run 100% locally on your machine with zero external cloud transmission.
            </p>
          </div>
        </div>
      </section>

      {/* Newsletter / Early Access Section */}
      <section className="newsletter-section" id="newsletter">
        <div className="newsletter-card">
          <div className="newsletter-content">
            <span className="section-pill">STAY INFORMED</span>
            <h2 className="newsletter-title">Subscribe for CVE Bulletins & Signature Packs</h2>
            <p className="newsletter-subtitle">
              Get notified when new hardware OUI vendor tables, rogue DHCP detection heuristics, and security audit signatures are released. No spam, ever.
            </p>

            {subscribed ? (
              <div className="newsletter-success">
                <span className="success-icon">✓</span>
                <div>
                  <strong>You're subscribed!</strong>
                  <p>Check your inbox soon for the latest NetSnoop release notes and security advisories.</p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="newsletter-form">
                <div className="input-wrapper">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address..."
                    required
                    className="newsletter-input"
                  />
                </div>
                <button type="submit" className="newsletter-submit-btn" disabled={submitting}>
                  {submitting ? 'Subscribing...' : 'Subscribe Free'}
                </button>
              </form>
            )}

            <div className="newsletter-reassurance">
              <span>100% privacy protected</span>
              <span>•</span>
              <span>One-click unsubscribe</span>
              <span>•</span>
              <span>Zero third-party trackers</span>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="footer-content">
          <div className="footer-col-brand">
            <div className="footer-brand-title">
              <span className="brand-text">NetSnoop</span>
            </div>
            <p className="footer-brand-desc">
              Next-generation local network inspection and reactive D3 physics topology platform.
            </p>
            <div className="footer-status-pill">
              <span className="pulse-dot"></span> System Operational
            </div>
          </div>

          <div className="footer-col">
            <h4>Navigation</h4>
            <button type="button" onClick={() => scrollToSection('hero')} className="footer-link-btn">Overview</button>
            <button type="button" onClick={() => scrollToSection('features')} className="footer-link-btn">Capabilities</button>
            <button type="button" onClick={() => scrollToSection('how-it-works')} className="footer-link-btn">How It Works</button>
            <button type="button" onClick={() => scrollToSection('security')} className="footer-link-btn">Security Policy</button>
          </div>

          <div className="footer-col">
            <h4>Access</h4>
            {isAuthenticated ? (
              <>
                <button type="button" onClick={onGoToDashboard || onLaunch} className="footer-link-btn">Go to Dashboard</button>
                {onLogout && (
                  <button type="button" onClick={onLogout} className="footer-link-btn">Sign Out</button>
                )}
              </>
            ) : (
              <>
                <button type="button" onClick={onLogin || onLaunch} className="footer-link-btn">Sign In</button>
                <button type="button" onClick={onSignUp || onLaunch} className="footer-link-btn">Create Account</button>
              </>
            )}
            <button type="button" onClick={() => scrollToSection('newsletter')} className="footer-link-btn">Security Newsletter</button>
          </div>

          <div className="footer-col">
            <h4>Open Source</h4>
            <a 
              href="https://github.com/placeholder/netsnoop" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="github-link"
            >
              GitHub Repository ↗
            </a>
            <span className="footer-license-note">Licensed under MIT. Crafted with React & FastAPI.</span>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="footer-copy">
            <span className="brand-text">NetSnoop</span> &copy; {new Date().getFullYear()} — Built for High-Performance Local Network Auditing.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
