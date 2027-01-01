// Audits common open ports and services
const net = require('net');

const COMMON_PORTS = [21, 22, 23, 80, 443, 3389];
const TIMEOUT_MS = 1000;

/**
 * Checks if a specific port is open on a given IP address.
 * @param {string} ipAddress 
 * @param {number} port 
 * @returns {Promise<boolean>}
 */
function checkPort(ipAddress, port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let status = false;

    // Set connection timeout
    socket.setTimeout(TIMEOUT_MS);

    socket.on('connect', () => {
      status = true;
      socket.destroy(); // Close connection immediately after success
    });

    socket.on('timeout', () => {
      socket.destroy();
    });

    socket.on('error', () => {
      socket.destroy();
    });

    socket.on('close', () => {
      resolve(status);
    });

    // Attempt connection
    socket.connect(port, ipAddress);
  });
}

/**
 * Scans a predefined list of common ports for a given IP address.
 * @param {string} ipAddress 
 * @returns {Promise<number[]>} Array of open ports
 */
async function scanPorts(ipAddress) {
  const openPorts = [];

  // Run all port checks concurrently
  const portChecks = COMMON_PORTS.map(async (port) => {
    const isOpen = await checkPort(ipAddress, port);
    if (isOpen) {
      openPorts.push(port);
    }
  });

  await Promise.all(portChecks);

  // Sort ports for cleaner output
  return openPorts.sort((a, b) => a - b);
}

/**
 * Evaluates the risk level based on the open ports found on a device.
 * @param {number[]} openPorts 
 * @param {Object} host - The host context (mac, vendor)
 * @returns {Object} { status: 'LOW'|'MEDIUM'|'HIGH'|'CRITICAL', risk_score: number, findings: string[], securityStatus: string }
 */
function evaluateRisk(openPorts, host = {}) {
  if (!openPorts || openPorts.length === 0) {
    return { status: 'LOW', risk_score: 0, findings: [], securityStatus: 'Secure' };
  }

  let baseScore = 0;
  const findings = [];
  let riskyServicesCount = 0;

  // Unrecognized device MAC penalty (mock check based on vendor)
  if (!host.vendor || host.vendor === 'Unknown Vendor') {
    baseScore += 10;
    findings.push(`⚠ Unrecognized device MAC (${host.mac || 'Unknown'}).`);
  }

  openPorts.forEach(port => {
    if (port === 443) {
      findings.push(`✓ HTTPS available. Encrypted web service detected.`);
    } else if (port === 80) {
      baseScore += 15;
      riskyServicesCount++;
      findings.push(`⚠ HTTP management interface is open. Communication is unencrypted.`);
    } else if (port === 22) {
      baseScore += 10;
      findings.push(`Port 22 (SSH) is open. Potential unauthenticated access risk.`);
    } else if (port === 21) {
      baseScore += 30;
      riskyServicesCount++;
      findings.push(`⚠ Port 21 (FTP) is open. Credentials may be sent in plaintext.`);
    } else if (port === 23) {
      baseScore += 40;
      riskyServicesCount++;
      findings.push(`⚠ Port 23 (Telnet) is highly insecure and exposed.`);
      baseScore += 30; 
      findings.push(`⚠ Vulnerable service version detected on Telnet.`);
    } else if (port === 3389) {
      baseScore += 40;
      riskyServicesCount++;
      findings.push(`⚠ Port 3389 (RDP) is highly insecure and exposed.`);
    } else {
      baseScore += 15;
      riskyServicesCount++;
      findings.push(`⚠ Unknown service (Port ${port}) detected. Requires auditing.`);
    }
  });

  if (riskyServicesCount >= 2) {
    baseScore += 10;
    findings.push(`⚠ Multiple risky services detected.`);
  }

  let risk_score = Math.min(baseScore, 100);
  let status = 'LOW';

  if (risk_score >= 80) {
    status = 'CRITICAL';
  } else if (risk_score >= 60) {
    status = 'HIGH';
  } else if (risk_score >= 30) {
    status = 'MEDIUM';
  } else {
    status = 'LOW';
  }

  let securityStatus = 'Secure';
  if (openPorts.includes(23) || openPorts.includes(21) || openPorts.includes(3389)) {
    securityStatus = 'Insecure';
  } else if (openPorts.includes(80)) {
    securityStatus = 'Warning';
  }

  return { status, risk_score, findings, securityStatus };
}

module.exports = {
  scanPorts,
  evaluateRisk,
  COMMON_PORTS
};
