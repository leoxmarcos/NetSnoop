const { exec } = require('child_process');
const { lookupVendor } = require('./vendorLookup');
const { scanPorts, evaluateRisk } = require('./portScan');

// Handles subnet host discovery via ARP/ICMP on Windows

const dns = require('dns').promises;

/**
 * Runs the `arp -a` command and parses the output to find active IP and MAC addresses.
 * @returns {Promise<Array<{ip: string, mac: string, hostname: string | null}>>}
 */
function discoverHosts() {
  return new Promise((resolve, reject) => {
    exec('arp -a', (error, stdout) => {
      if (error) {
        console.error('Error executing arp -a:', error);
        return resolve([]); // Gracefully fail
      }

      const devices = [];
      const regex = /^\s*(\d{1,3}(?:\.\d{1,3}){3})\s+([0-9a-fA-F\-]{17})\s+(dynamic|static)/gm;
      let match;

      while ((match = regex.exec(stdout)) !== null) {
        const ip = match[1];
        const mac = match[2];
        
        if (ip.startsWith('224.') || ip.startsWith('239.') || ip.endsWith('.255')) {
          continue;
        }

        devices.push({ 
          ip, 
          mac: mac.replace(/-/g, ':').toUpperCase(),
          hostname: null // Will be resolved during deep scan
        });
      }

      resolve(devices);
    });
  });
}

/**
 * Aggressively tries to resolve the NetBIOS/hostname of a given IP.
 */
async function aggressiveHostnameLookup(ip) {
  // 0. Try mDNS
  const mdnsName = await new Promise((resolve) => {
    try {
      const mdns = require('multicast-dns')();
      let resolved = false;
      const timeout = setTimeout(() => {
        if (!resolved) {
          mdns.destroy();
          resolve(null);
        }
      }, 1000);

      mdns.on('response', (response) => {
        for (let answer of response.answers) {
          if (answer.type === 'PTR') {
             resolved = true;
             clearTimeout(timeout);
             mdns.destroy();
             return resolve(answer.data.replace('.local', ''));
          }
        }
      });
      mdns.query({
        questions: [{
          name: ip.split('.').reverse().join('.in-addr.arpa'),
          type: 'PTR'
        }]
      });
    } catch (err) {
      resolve(null);
    }
  });
  if (mdnsName) return mdnsName;

  // 1. Try standard DNS reverse lookup
  try {
    const hostnames = await dns.reverse(ip);
    if (hostnames && hostnames.length > 0) return hostnames[0];
  } catch (err) {}

  // 2. Try ping -a (Windows NetBIOS/DNS resolution fallback)
  const pingName = await new Promise((resolve) => {
    exec(`ping -n 1 -a ${ip}`, (error, stdout) => {
      if (!error && stdout) {
        const match = stdout.match(/Pinging\s+([^\s]+)\s+\[/i);
        if (match && match[1] && match[1] !== ip) {
          return resolve(match[1]);
        }
      }
      resolve(null);
    });
  });

  if (pingName) return pingName;

  // 2.5 Try nmap -sn (Aggressive hostname forcing)
  const nmapName = await new Promise((resolve) => {
    exec(`nmap -sn ${ip}`, (error, stdout) => {
      if (!error && stdout) {
        // Nmap scan report for HOSTNAME (192.168.X.X)
        const match = stdout.match(/Nmap scan report for ([^\s]+)\s*\(/i);
        if (match && match[1] && match[1] !== ip) {
          return resolve(match[1]);
        }
      }
      resolve(null);
    });
  });

  if (nmapName) return nmapName;

  // 3. Deep NetBIOS resolution via nbtstat (owner-assigned names like 'LivingRoom-TV')
  return new Promise((resolve) => {
    exec(`nbtstat -A ${ip}`, (error, stdout) => {
      if (!error && stdout) {
        // Look for the UNIQUE NetBIOS name (typically the computer/device name)
        const match = stdout.match(/^\s*([a-zA-Z0-9_\-]+)\s+<[0-9A-F]{2}>\s+UNIQUE/m);
        if (match && match[1]) {
          return resolve(match[1].trim());
        }
      }
      resolve(null);
    });
  });
}

/**
 * Performs a deep scan on a single device to find its vendor and open ports.
 * @param {Object} host - The basic device object {ip, mac, hostname}
 * @returns {Promise<Object>} The enriched device object
 */
async function deepScanDevice(host) {
  // Look up MAC vendor
  const vendor = await lookupVendor(host.mac);
  
  // Aggressive hostname extraction
  let hostname = await aggressiveHostnameLookup(host.ip);
  
  // Scan common open ports
  const open_ports = await scanPorts(host.ip);
  
  // Evaluate risk level
  const risk = evaluateRisk(open_ports, { ...host, vendor });

  // Smart naming fallback
  let smart_name = null;
  if (!hostname) {
    if (vendor && vendor !== 'Unknown Vendor' && vendor !== 'Unknown') {
      smart_name = `${vendor} Device`;
    } else {
      const ipParts = host.ip.split('.');
      smart_name = `Device-${ipParts[2]}.${ipParts[3]}`;
    }
  }

  return {
    ip: host.ip,
    mac: host.mac,
    vendor,
    hostname,
    smart_name,
    status: risk.status,
    risk_score: risk.risk_score,
    securityStatus: risk.securityStatus,
    open_ports,
    findings: risk.findings,
    action: risk.status === 'HIGH' || risk.status === 'CRITICAL' ? 'REVIEW' : 'NONE'
  };
}

module.exports = {
  discoverHosts,
  deepScanDevice
};
