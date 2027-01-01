import socket
import psutil
import platform
import subprocess
import re
import concurrent.futures

# ─────────────────────────────────────────────────────────────────────────────
# CONSTANTS
# ─────────────────────────────────────────────────────────────────────────────
COMMON_PORTS = [80, 443, 22, 21, 23, 3389, 8080, 53, 139, 445]
RISKY_PORTS  = {23, 21, 3389, 80}
PORT_TIMEOUT = 0.25  # seconds per port probe
SCAN_WORKERS = 40    # parallel threads for port scanning

# Partial MAC OUI → vendor name (first 8 chars of normalised MAC xx:xx:xx)
OUI_TABLE = {
    "d4:c1:9e": "TP-Link",
    "d0:65:78": "TP-Link",
    "a4:83:e7": "Apple",
    "a8:e2:91": "Apple",
    "20:4e:f6": "Intel",
    "10:68:38": "Intel",
    "10:5f:ad": "Intel",
    "f8:3d:c6": "Intel",
    "28:d0:43": "Intel",
    "d8:b3:2f": "Dell",
    "14:b5:cd": "Dell",
    "f8:89:d2": "Dell",
    "14:d4:24": "Dell",
    "b4:b5:b6": "Samsung",
    "24:b2:b9": "Realtek",
    "8c:c6:81": "Liteon",
    "28:0c:50": "Aruba Networks",
    "60:e9:aa": "Azurewave",
    "5c:b4:7e": "Liteon",
    "48:68:4a": "Motorola",
    "00:41:0e": "Cisco",
    "94:bb:43": "Qualcomm Atheros",
    "80:84:89": "Asus",
    "1c:ce:51": "Murata",
    "c8:b2:9b": "Espressif",
    "4c:5f:70": "Azurewave",
    "38:87:d5": "Acer",
    "dc:45:46": "Xiaomi",
    "98:54:1b": "Huawei",
    "98:fe:3e": "Samsung",
    "fc:5c:45": "Lenovo",
    "a0:d3:65": "Xiaomi",
    "82:95:c7": "Randomised/Private",
    "7e:b5:af": "Randomised/Private",
    "62:aa:60": "Randomised/Private",
    "72:24:2b": "Randomised/Private",
    "36:eb:04": "Randomised/Private",
    "c2:61:2b": "Randomised/Private",
}

_DEVICE_CACHE = []
_QUARANTINED = set()
_CUSTOM_NAMES = {}

# ─────────────────────────────────────────────────────────────────────────────
# HELPERS
# ─────────────────────────────────────────────────────────────────────────────
def set_custom_name(mac: str, custom_name: str, category: str = "Unknown"):
    global _DEVICE_CACHE, _CUSTOM_NAMES
    norm_mac = mac.replace("-", ":").lower()
    _CUSTOM_NAMES[norm_mac] = {"custom_name": custom_name, "category": category}
    for d in _DEVICE_CACHE:
        if d.get("mac", "").replace("-", ":").lower() == norm_mac:
            d["custom_name"] = custom_name
            d["category"] = category

def lookup_vendor(mac: str) -> str:
    oui = mac[:8].lower()
    return OUI_TABLE.get(oui, "Unknown")


def resolve_hostname(ip: str) -> str:
    try:
        old_to = socket.getdefaulttimeout()
        socket.setdefaulttimeout(0.3)
        try:
            name = socket.gethostbyaddr(ip)[0]
            return name
        finally:
            socket.setdefaulttimeout(old_to)
    except Exception:
        return f"Device-{ip.split('.')[-1]}"


def probe_port(ip: str, port: int) -> bool:
    try:
        with socket.create_connection((ip, port), timeout=PORT_TIMEOUT):
            return True
    except Exception:
        return False


def scan_ports(ip: str) -> list:
    """Return list of open ports from COMMON_PORTS using parallel probing."""
    open_ports = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=len(COMMON_PORTS)) as ex:
        future_map = {ex.submit(probe_port, ip, p): p for p in COMMON_PORTS}
        for f in concurrent.futures.as_completed(future_map):
            if f.result():
                open_ports.append(future_map[f])
    return sorted(open_ports)


def get_host_ip() -> str:
    """Reliably get the local Wi-Fi IP (prefer non-loopback)."""
    try:
        # Connect outward; doesn't actually send data, just picks the right interface
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except Exception:
        return socket.gethostbyname(socket.gethostname())


def get_host_mac(host_ip: str) -> str:
    for iface, addrs in psutil.net_if_addrs().items():
        ipv4_match = any(
            a.family == socket.AF_INET and a.address == host_ip for a in addrs
        )
        if ipv4_match:
            for a in addrs:
                if a.family == psutil.AF_LINK:
                    return a.address.replace("-", ":").lower()
    return "00:00:00:00:00:00"


def get_gateway_ip(host_ip: str) -> str:
    """Accurately detect the real default gateway on Windows / Linux."""
    try:
        if platform.system() == "Windows":
            out = subprocess.check_output("route print 0.0.0.0", shell=True).decode("utf-8", errors="ignore")
            m = re.search(r"0\.0\.0\.0\s+0\.0\.0\.0\s+(\d+\.\d+\.\d+\.\d+)", out)
            if m:
                return m.group(1)
        else:
            out = subprocess.check_output("ip route show default", shell=True).decode("utf-8", errors="ignore")
            m = re.search(r"default via (\d+\.\d+\.\d+\.\d+)", out)
            if m:
                return m.group(1)
    except Exception as e:
        print(f"[scanner] Error detecting gateway: {e}")

    parts = host_ip.split(".")
    if len(parts) == 4:
        parts[3] = "1"
        return ".".join(parts)
    return "192.168.1.1"


def sweep_subnet(host_ip: str, gateway_ip: str) -> None:
    """Actively sweep the local /24 subnet so the OS ARP table is populated with all live hosts."""
    def _probe(target_ip):
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            s.settimeout(0.04)
            s.sendto(b"", (target_ip, 53))
            s.close()
        except Exception:
            pass

    parts = host_ip.split(".")
    targets = [f"{parts[0]}.{parts[1]}.{parts[2]}.{i}" for i in range(1, 255)]
    gw_parts = gateway_ip.split(".")
    if len(gw_parts) == 4 and f"{gw_parts[0]}.{gw_parts[1]}.{gw_parts[2]}" != f"{parts[0]}.{parts[1]}.{parts[2]}":
        targets.extend([f"{gw_parts[0]}.{gw_parts[1]}.{gw_parts[2]}.{i}" for i in range(1, 35)])

    with concurrent.futures.ThreadPoolExecutor(max_workers=50) as ex:
        list(ex.map(_probe, targets))


def evaluate_device_risk(open_ports, auth_protocol, is_current_device):
    """
    Score a device based on its open ports.
    auth_protocol is always 'WPA2-Personal' for devices on your ABESEC network,
    so we base risk solely on dangerous open ports.
    """
    score = 0
    remediations = []

    if is_current_device:
        return 0, "secure", []

    unencrypted = [p for p in open_ports if p in RISKY_PORTS]
    if unencrypted:
        score += 30
        remediations.append({
            "title": "Unencrypted Management Ports Open",
            "description": f"Ports {unencrypted} are open. Consider closing or migrating to SSH/HTTPS.",
            "action_type": "Service Configuration",
            "priority": "High"
        })

    if 3389 in open_ports:
        score += 25
        remediations.append({
            "title": "RDP Exposed",
            "description": "Remote Desktop (port 3389) is visible on the network — brute-force risk.",
            "action_type": "Firewall Rule",
            "priority": "Critical"
        })

    if 23 in open_ports:
        score += 25
        remediations.append({
            "title": "Telnet Exposed",
            "description": "Telnet (port 23) is unencrypted. Replace with SSH.",
            "action_type": "Service Configuration",
            "priority": "Critical"
        })

    if 21 in open_ports:
        score += 15
        remediations.append({
            "title": "FTP Exposed",
            "description": "FTP (port 21) transmits data in plaintext. Use SFTP instead.",
            "action_type": "Service Configuration",
            "priority": "High"
        })

    score = min(100, score)
    status = "risky" if score > 0 else "secure"
    return score, status, remediations


# ─────────────────────────────────────────────────────────────────────────────
# ARP TABLE READER — reads REAL devices from your Wi-Fi network
# ─────────────────────────────────────────────────────────────────────────────
def parse_arp_table(host_ip: str, gateway_ip: str) -> list:
    devices = []
    try:
        output = subprocess.check_output("arp -a", shell=True).decode("utf-8", errors="ignore")
        for line in output.split("\n"):
            match = re.search(r"(\d+\.\d+\.\d+\.\d+)\s+([0-9a-fA-F-:]+)\s+dynamic", line)
            if not match:
                continue
            ip  = match.group(1)
            mac = match.group(2).replace("-", ":").lower()

            # Skip multicast, broadcast, and the host machine itself
            if (ip.endswith(".255") or ip.startswith("224.") or
                    ip.startswith("239.") or ip == host_ip):
                continue

            is_gateway = (ip == gateway_ip)
            vendor     = "Gateway Router" if is_gateway else lookup_vendor(mac)

            devices.append({
                "ip":         ip,
                "mac":        mac,
                "hostname":   None,      # resolved lazily below
                "vendor":     vendor,
                "is_current_device": False,
                "is_gateway": is_gateway,
            })
    except Exception as e:
        print(f"[scanner] ARP parse error: {e}")
    return devices


def resolve_hostnames_parallel(devices: list) -> None:
    """Resolve all hostnames in parallel (mutates in-place)."""
    with concurrent.futures.ThreadPoolExecutor(max_workers=SCAN_WORKERS) as ex:
        future_map = {ex.submit(resolve_hostname, d["ip"]): d for d in devices}
        for f in concurrent.futures.as_completed(future_map):
            future_map[f]["hostname"] = f.result()


def scan_ports_parallel(devices: list) -> None:
    """Port-scan all non-gateway devices in parallel (mutates in-place)."""
    targets = [d for d in devices if not d.get("is_gateway")]
    with concurrent.futures.ThreadPoolExecutor(max_workers=SCAN_WORKERS) as ex:
        future_map = {ex.submit(scan_ports, d["ip"]): d for d in targets}
        for f in concurrent.futures.as_completed(future_map):
            future_map[f]["open_ports"] = f.result()


# ─────────────────────────────────────────────────────────────────────────────
# PUBLIC API
# ─────────────────────────────────────────────────────────────────────────────

# In-memory cache so isolate_device() survives across calls
_DEVICE_CACHE: list = []
_QUARANTINED: set = set()


def scan_network(target_ip=None) -> list:
    global _DEVICE_CACHE, _QUARANTINED

    host_ip    = get_host_ip()
    host_mac   = get_host_mac(host_ip)
    gateway_ip = get_gateway_ip(host_ip)

    print(f"[scanner] Host IP={host_ip}  Gateway={gateway_ip}")

    # Actively sweep subnet to refresh ARP table
    try:
        sweep_subnet(host_ip, gateway_ip)
    except Exception as e:
        print(f"[scanner] Subnet sweep error: {e}")

    # ── 1. Build base device list from real ARP table ──────────────────────
    devices = []

    # Add this PC as first entry
    devices.append({
        "ip":               host_ip,
        "mac":              host_mac,
        "hostname":         socket.gethostname(),
        "vendor":           platform.system() + " PC (This Device)",
        "is_current_device": True,
        "is_gateway":       False,
    })

    # Add all real ARP neighbours
    arp_devices = parse_arp_table(host_ip, gateway_ip)
    devices.extend(arp_devices)

    # Ensure gateway exists even if ARP didn't return it
    if not any(d["is_gateway"] for d in devices):
        devices.append({
            "ip":         gateway_ip,
            "mac":        "00:00:00:00:00:00",
            "hostname":   "Gateway",
            "vendor":     "Gateway Router",
            "is_current_device": False,
            "is_gateway": True,
        })

    # ── 2. Resolve hostnames in parallel ──────────────────────────────────
    unresolved = [d for d in devices if d.get("hostname") is None]
    resolve_hostnames_parallel(unresolved)

    # ── 3. Port-scan every non-gateway device in parallel ─────────────────
    for d in devices:
        if d.get("is_gateway"):
            d.setdefault("open_ports", [])
    scan_ports_parallel(devices)

    # ── 4. Risk-score each device ─────────────────────────────────────────
    for d in devices:
        open_ports = d.get("open_ports", [])
        score, status, remediations = evaluate_device_risk(
            open_ports, "WPA2", d.get("is_current_device", False)
        )
        d.update({
            "status":          status,
            "open_ports":      open_ports,
            "auth_protocol":   "WPA2-Personal",   # your real network auth
            "firmware_status": "Unknown",
            "traffic_anomaly": False,
            "risk_score":      score,
            "remediations":    remediations,
        })

    # ── 5. Re-apply any quarantine decisions and custom names ─────────────
    for d in devices:
        mac = d.get("mac")
        if mac in _QUARANTINED:
            d["status"]      = "QUARANTINED"
            d["remediations"] = []
        if mac in _CUSTOM_NAMES:
            d["custom_name"] = _CUSTOM_NAMES[mac].get("custom_name")
            d["category"] = _CUSTOM_NAMES[mac].get("category")

    # Sort: host PC first, then gateway, then rest
    devices.sort(key=lambda d: (
        not d.get("is_current_device"),
        not d.get("is_gateway")
    ))

    _DEVICE_CACHE = devices
    return devices


def isolate_device(device_mac: str):
    global _DEVICE_CACHE, _QUARANTINED
    norm_mac = device_mac.replace("-", ":").lower()
    _QUARANTINED.add(norm_mac)
    for d in _DEVICE_CACHE:
        if d.get("mac", "").replace("-", ":").lower() == norm_mac:
            d["status"]      = "QUARANTINED"
            d["remediations"] = []
            return d
    return {"mac": norm_mac, "status": "QUARANTINED", "remediations": []}
