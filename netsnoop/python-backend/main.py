import asyncio
import json
import socket
import time
from typing import List, Set, Optional, Dict, Any
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from models import Device, NetworkStats, Topology, Node, Link, Remediation, WifiTelemetry
from scanner import scan_network, isolate_device, set_custom_name, get_host_ip, get_gateway_ip
from wifi_scanner import get_wifi_telemetry

app = FastAPI(title="NetSnoop API", version="2.0.0")

# Setup CORS to allow requests from the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Global State & WebSocket Manager ──────────────────────────────────────────
class ConnectionManager:
    def __init__(self):
        self.active_connections: Set[WebSocket] = set()

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.add(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.discard(websocket)

    async def broadcast(self, message: dict):
        for connection in list(self.active_connections):
            try:
                await connection.send_text(json.dumps(message))
            except Exception:
                self.disconnect(connection)

manager = ConnectionManager()

# In-memory store for notifications & user settings
_NOTIFICATIONS: List[Dict[str, Any]] = [
    {
        "id": "notif-1",
        "title": "System Initialized",
        "message": "NetSnoop live network audit daemon successfully started.",
        "type": "info",
        "timestamp": "Just now",
        "read": False
    },
    {
        "id": "notif-2",
        "title": "Wi-Fi Link Established",
        "message": "Monitoring wireless telemetry on active network interface.",
        "type": "success",
        "timestamp": "1m ago",
        "read": False
    }
]

_SETTINGS: Dict[str, Any] = {
    "refresh_interval": 10,
    "auto_quarantine": False,
    "alert_threshold": "High",
    "theme": "dark",
    "api_base_url": "http://localhost:8000",
    "notifications_enabled": True,
    "sound_alerts": False
}

_DEVICE_SEGMENTS: Dict[str, str] = {}

def add_notification(title: str, message: str, notif_type: str = "info"):
    global _NOTIFICATIONS
    notif = {
        "id": f"notif-{int(time.time() * 1000)}",
        "title": title,
        "message": message,
        "type": notif_type,
        "timestamp": "Just now",
        "read": False
    }
    _NOTIFICATIONS.insert(0, notif)
    if len(_NOTIFICATIONS) > 50:
        _NOTIFICATIONS.pop()

# ── Background Scanning Loop ──────────────────────────────────────────────────
async def background_scan_task():
    global _NOTIFICATIONS
    last_device_count = 0
    while True:
        try:
            # Perform the scan
            devices = await asyncio.to_thread(scan_network)
            
            # Calculate stats
            total = len(devices)
            online = total
            secure = sum(1 for d in devices if d.get('status') == 'secure')
            risky = sum(1 for d in devices if d.get('status') == 'risky')
            
            if last_device_count > 0 and total > last_device_count:
                add_notification("New Node Discovered", f"A new endpoint joined the subnet ({total} total devices).", "info")
            last_device_count = total

            stats = {
                "total": total,
                "online": online,
                "secure": secure,
                "atRisk": risky
            }

            # Build dynamic topology (Gateway -> Host, Gateway -> Others)
            nodes = []
            links = []
            gateway_id = None
            
            for d in devices:
                if d.get("is_gateway"):
                    gateway_id = d["mac"]

            for d in devices:
                nodes.append({
                    "id": d["mac"],
                    "name": d.get("custom_name") or d.get("hostname") or d["ip"],
                    "status": d["status"],
                    "vendor": d["vendor"],
                    "is_current_device": d.get("is_current_device", False),
                    "is_gateway": d.get("is_gateway", False)
                })
                if gateway_id and d["mac"] != gateway_id:
                    links.append({"source": gateway_id, "target": d["mac"]})
                    
            topology = {
                "nodes": nodes,
                "links": links
            }

            # Get real Wi-Fi telemetry from the host machine
            wifi = await asyncio.to_thread(get_wifi_telemetry)

            # Broadcast the new state to all connected clients
            update_payload = {
                "type": "scan_update",
                "stats": stats,
                "topology": topology,
                "devices": devices,
                "wifi": wifi
            }
            
            await manager.broadcast(update_payload)

        except Exception as e:
            print(f"[background_scan_task] Error during scan cycle: {e}")
        
        interval = _SETTINGS.get("refresh_interval", 10)
        await asyncio.sleep(interval)

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(background_scan_task())

# ── Standard Core Endpoints ───────────────────────────────────────────────────
@app.get("/api/stats", response_model=NetworkStats)
def get_stats():
    devices = scan_network()
    secure = sum(1 for d in devices if d.get('status') == 'secure')
    risky = sum(1 for d in devices if d.get('status') == 'risky')
    return NetworkStats(
        total=len(devices),
        online=len(devices),
        secure=secure,
        risky=risky
    )

@app.get("/api/devices", response_model=List[Device])
def get_devices():
    devices = scan_network()
    # Apply segment overrides
    for d in devices:
        if d["mac"] in _DEVICE_SEGMENTS:
            d["category"] = _DEVICE_SEGMENTS[d["mac"]]
    devices.sort(key=lambda d: not d.get('is_current_device', False))
    return devices

@app.post("/api/devices/{device_mac}/isolate")
def isolate_endpoint(device_mac: str):
    device = isolate_device(device_mac)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    add_notification("Device Quarantined", f"Device {device.get('hostname') or device_mac} was isolated from the primary subnet.", "warning")
    return {"message": "Device isolated successfully", "device": device}

@app.get("/api/topology", response_model=Topology)
def get_topology():
    devices = scan_network()
    nodes = []
    links = []
    
    gateway_id = None
    for d in devices:
        if d.get("is_gateway"):
            gateway_id = d["mac"]

    for d in devices:
        nodes.append(Node(
            id=d["mac"],
            name=d.get("custom_name") or d.get("hostname") or d["ip"],
            status=d["status"],
            vendor=d["vendor"],
            is_current_device=d.get("is_current_device", False),
            is_gateway=d.get("is_gateway", False)
        ))
        if gateway_id and d["mac"] != gateway_id:
            links.append(Link(source=gateway_id, target=d["mac"]))
        
    return Topology(nodes=nodes, links=links)

# ── Authentication & Network Info ─────────────────────────────────────────────
class AuthRequest(BaseModel):
    username: str
    password: str

class QuarantineRequest(BaseModel):
    mac: str

class RenameRequest(BaseModel):
    mac: str
    custom_name: Optional[str] = None
    category: Optional[str] = None

@app.post("/api/login")
def login(req: AuthRequest):
    return {
        "token": "netsnoop_auth_token_demo_12345",
        "user": {"username": req.username, "role": "Network Administrator"}
    }

@app.post("/api/register")
def register(req: AuthRequest):
    return {
        "token": "netsnoop_auth_token_demo_12345",
        "user": {"username": req.username, "role": "Network Administrator"}
    }

@app.get("/api/network-info")
def get_network_info():
    wifi = get_wifi_telemetry()
    ssid = "Gateway"
    if wifi and wifi.get("connected") and wifi["connected"].get("ssid"):
        ssid = wifi["connected"]["ssid"]
    return {
        "ssid": ssid,
        "wifi": wifi
    }

@app.post("/api/quarantine")
def quarantine_endpoint(req: QuarantineRequest):
    device = isolate_device(req.mac)
    add_notification("Firewall Rule Applied", f"Quarantine enforced on MAC {req.mac}.", "warning")
    return {"message": "Device quarantined successfully", "device": device}

@app.post("/api/device/rename")
def rename_endpoint(req: RenameRequest):
    set_custom_name(req.mac, req.custom_name or "", req.category or "Unknown")
    if req.category:
        _DEVICE_SEGMENTS[req.mac] = req.category
    add_notification("Device Profile Updated", f"Updated label for {req.mac} to '{req.custom_name}'.", "info")
    return {"message": "Device renamed successfully"}

@app.get("/api/wifi", response_model=WifiTelemetry)
def get_wifi():
    return get_wifi_telemetry()

# ── Notifications View Endpoints ──────────────────────────────────────────────
@app.get("/api/notifications")
def get_notifications():
    return {"notifications": _NOTIFICATIONS}

@app.post("/api/notifications/clear")
def clear_notifications():
    global _NOTIFICATIONS
    _NOTIFICATIONS = []
    return {"message": "All notifications cleared", "notifications": []}

@app.post("/api/notifications/{notif_id}/read")
def mark_notification_read(notif_id: str):
    for n in _NOTIFICATIONS:
        if n["id"] == notif_id:
            n["read"] = True
            break
    return {"status": "ok"}

# ── Services View Endpoints ───────────────────────────────────────────────────
@app.get("/api/services")
def get_services():
    devices = scan_network()
    
    # 1. Daemon / Background Engine Services
    system_services = [
        {
            "id": "srv-arp-scanner",
            "name": "Network Discovery Engine",
            "category": "Core System",
            "status": "Running",
            "port": "Native ARP/ICMP",
            "description": "Continuous subnet sweep & ARP table cache analyzer",
            "health": "Optimal"
        },
        {
            "id": "srv-websocket",
            "name": "Live WebSocket Telemetry Broadcaster",
            "category": "Streaming",
            "status": "Running",
            "port": 8000,
            "description": f"Broadcasts real-time state ({len(manager.active_connections)} client connected)",
            "health": "Optimal"
        },
        {
            "id": "srv-port-scanner",
            "name": "Parallel Port Auditor",
            "category": "Security",
            "status": "Running",
            "port": "Multi-threaded",
            "description": "Probing ports across common services (HTTP, SSH, RDP, SMB)",
            "health": "Optimal"
        },
        {
            "id": "srv-wifi-telemetry",
            "name": "WLAN Telemetry Monitor",
            "category": "Radio Interface",
            "status": "Running",
            "port": "netsh / 802.11",
            "description": "Signal strength and nearby BSSID capture service",
            "health": "Optimal"
        }
    ]

    # 2. Network services discovered on endpoints
    service_signatures = {
        80: {"name": "HTTP Web Server", "protocol": "TCP", "risk": "Moderate (Unencrypted)", "type": "Web"},
        443: {"name": "HTTPS Secure Web", "protocol": "TCP", "risk": "Low (Encrypted)", "type": "Web"},
        22: {"name": "SSH Remote Shell", "protocol": "TCP", "risk": "Low (Encrypted)", "type": "Remote Admin"},
        21: {"name": "FTP File Transfer", "protocol": "TCP", "risk": "High (Plaintext)", "type": "File Transfer"},
        23: {"name": "Telnet Remote Terminal", "protocol": "TCP", "risk": "Critical (Plaintext)", "type": "Remote Admin"},
        53: {"name": "DNS Resolver", "protocol": "UDP/TCP", "risk": "Low", "type": "Infrastructure"},
        139: {"name": "NetBIOS Session Service", "protocol": "TCP", "risk": "Moderate", "type": "File Sharing"},
        445: {"name": "SMB File Sharing", "protocol": "TCP", "risk": "High (SMBv1/Bruteforce)", "type": "File Sharing"},
        3389: {"name": "RDP Remote Desktop", "protocol": "TCP", "risk": "Critical (External Brute-force)", "type": "Remote Admin"},
        8080: {"name": "HTTP Alternate Web Proxy", "protocol": "TCP", "risk": "Moderate", "type": "Web"}
    }

    discovered_services = []
    for d in devices:
        for p in d.get("open_ports", []):
            sig = service_signatures.get(p, {"name": f"Unknown Service (Port {p})", "protocol": "TCP", "risk": "Unknown", "type": "Custom"})
            discovered_services.append({
                "port": p,
                "service_name": sig["name"],
                "service_type": sig["type"],
                "protocol": sig["protocol"],
                "risk_level": sig["risk"],
                "device_name": d.get("custom_name") or d.get("hostname") or d["ip"],
                "ip": d["ip"],
                "mac": d["mac"],
                "vendor": d["vendor"]
            })

    return {
        "system_services": system_services,
        "discovered_network_services": discovered_services
    }

# ── DHCP Monitor View Endpoints ───────────────────────────────────────────────
@app.get("/api/dhcp")
def get_dhcp_info():
    devices = scan_network()
    host_ip = get_host_ip()
    gateway_ip = get_gateway_ip(host_ip)

    # Construct subnet range info
    ip_parts = host_ip.split(".")
    base_subnet = f"{ip_parts[0]}.{ip_parts[1]}.{ip_parts[2]}" if len(ip_parts) == 4 else "192.168.1"

    leases = []
    for d in devices:
        is_gw = d.get("is_gateway", False)
        is_cur = d.get("is_current_device", False)
        
        lease_type = "Static Gateway" if is_gw else ("Static/Host" if is_cur else "Dynamic DHCP")
        lease_time = "Permanent" if is_gw else "24 Hours (Active)"
        
        leases.append({
            "ip": d["ip"],
            "mac": d["mac"],
            "hostname": d.get("custom_name") or d.get("hostname") or "Unknown",
            "vendor": d["vendor"],
            "lease_type": lease_type,
            "status": "In Use",
            "lease_time": lease_time,
            "is_current": is_cur,
            "is_gateway": is_gw
        })

    return {
        "gateway_ip": gateway_ip,
        "subnet_mask": "255.255.255.0",
        "subnet_cidr": f"{base_subnet}.0/24",
        "lease_pool_start": f"{base_subnet}.2",
        "lease_pool_end": f"{base_subnet}.254",
        "total_pool_size": 253,
        "active_leases_count": len(leases),
        "available_ips": max(0, 253 - len(leases)),
        "leases": leases
    }

# ── Segments View Endpoints ───────────────────────────────────────────────────
class SegmentAssignRequest(BaseModel):
    mac: str
    segment: str

@app.get("/api/segments")
def get_segments():
    devices = scan_network()
    
    def determine_segment(d):
        if d["mac"] in _DEVICE_SEGMENTS:
            return _DEVICE_SEGMENTS[d["mac"]]
        if d.get("status") == "QUARANTINED":
            return "Guest & Isolated"
        if d.get("is_gateway"):
            return "Core Infrastructure"
        
        v = (d.get("vendor") or "").lower()
        if any(brand in v for brand in ["cisco", "ubiquiti", "tp-link", "netgear", "aruba", "mikrotik"]):
            return "Core Infrastructure"
        if any(brand in v for brand in ["ring", "nest", "philips", "roku", "camera", "tv", "espressif", "liteon"]):
            return "IoT & Smart Home"
        return "Client Devices"

    segments = {
        "Core Infrastructure": {"description": "Gateways, Routers, Access Points, Managed Switches", "vlan": "VLAN 10", "color": "#3b82f6", "devices": []},
        "Client Devices": {"description": "User workstations, Laptops, Smartphones, and Tablets", "vlan": "VLAN 20", "color": "#10b981", "devices": []},
        "IoT & Smart Home": {"description": "Smart TVs, Cameras, Microcontrollers, and Appliances", "vlan": "VLAN 30", "color": "#f59e0b", "devices": []},
        "Guest & Isolated": {"description": "Quarantined endpoints and restricted guest devices", "vlan": "VLAN 99", "color": "#ef4444", "devices": []}
    }

    for d in devices:
        seg_name = determine_segment(d)
        if seg_name in segments:
            segments[seg_name]["devices"].append(d)
        else:
            segments["Client Devices"]["devices"].append(d)

    result = []
    for name, data in segments.items():
        total_dev = len(data["devices"])
        risky_dev = sum(1 for d in data["devices"] if d.get("status") == "risky" or d.get("status") == "HIGH")
        result.append({
            "name": name,
            "description": data["description"],
            "vlan": data["vlan"],
            "color": data["color"],
            "device_count": total_dev,
            "risky_count": risky_dev,
            "devices": data["devices"]
        })

    return {"segments": result}

@app.post("/api/segments/assign")
def assign_segment(req: SegmentAssignRequest):
    _DEVICE_SEGMENTS[req.mac] = req.segment
    set_custom_name(req.mac, custom_name="", category=req.segment)
    add_notification("Segment Policy Changed", f"Device {req.mac} assigned to segment '{req.segment}'.", "info")
    return {"message": "Segment updated successfully", "mac": req.mac, "segment": req.segment}

# ── Deep Scan View Endpoints ──────────────────────────────────────────────────
class DeepScanRequest(BaseModel):
    target_ip: Optional[str] = None
    scan_profile: str = "standard"  # "quick", "standard", "comprehensive"

EXTENDED_PORTS = [
    21, 22, 23, 25, 53, 80, 110, 135, 139, 143, 
    443, 445, 993, 995, 1433, 1521, 3306, 3389, 
    5000, 5432, 5900, 6379, 8000, 8080, 8443
]

def probe_single_port(ip: str, port: int, timeout: float = 0.5) -> bool:
    try:
        with socket.create_connection((ip, port), timeout=timeout):
            return True
    except Exception:
        return False

@app.post("/api/scan/deep")
async def trigger_deep_scan(req: DeepScanRequest):
    start_time = time.time()
    devices = scan_network()
    
    target_ips = [req.target_ip] if req.target_ip else [d["ip"] for d in devices if not d.get("is_gateway")]
    ports_to_probe = EXTENDED_PORTS if req.scan_profile == "comprehensive" else [80, 443, 22, 21, 23, 3389, 445, 8080]
    
    results = []
    
    for ip in target_ips:
        matching_device = next((d for d in devices if d["ip"] == ip), None)
        hostname = matching_device.get("hostname") if matching_device else ip
        vendor = matching_device.get("vendor") if matching_device else "Unknown"
        mac = matching_device.get("mac") if matching_device else "Unknown"

        open_p = []
        for p in ports_to_probe:
            # Probe asynchronously in thread pool
            is_open = await asyncio.to_thread(probe_single_port, ip, p)
            if is_open:
                open_p.append(p)
                
        # Risk assessment for deep scan
        risk_level = "Low"
        cve_warnings = []
        if 23 in open_p:
            risk_level = "Critical"
            cve_warnings.append("Telnet (Port 23) transmits all passwords and commands in cleartext.")
        if 21 in open_p:
            risk_level = "High" if risk_level != "Critical" else risk_level
            cve_warnings.append("FTP (Port 21) transmits unencrypted files and credentials.")
        if 3389 in open_p:
            risk_level = "High" if risk_level != "Critical" else risk_level
            cve_warnings.append("RDP (Port 3389) visible to local subnet; vulnerable to BlueKeep or credential stuffing.")
        if 445 in open_p:
            risk_level = "High" if risk_level != "Critical" else risk_level
            cve_warnings.append("SMB (Port 445) exposed. Check SMBv1 status (EternalBlue vulnerability mitigation).")
            
        results.append({
            "ip": ip,
            "mac": mac,
            "hostname": hostname,
            "vendor": vendor,
            "probed_ports_count": len(ports_to_probe),
            "open_ports": open_p,
            "risk_level": risk_level,
            "vulnerabilities": cve_warnings,
            "status": "Secure" if not open_p or (open_p == [443]) else ("Vulnerable" if cve_warnings else "Audited")
        })

    duration_ms = int((time.time() - start_time) * 1000)
    add_notification("Deep Port Audit Completed", f"Scanned {len(target_ips)} target(s) across {len(ports_to_probe)} ports in {duration_ms}ms.", "success")

    return {
        "status": "completed",
        "duration_ms": duration_ms,
        "profile": req.scan_profile,
        "scanned_ports": ports_to_probe,
        "targets_scanned": len(target_ips),
        "results": results
    }

# ── Settings View Endpoints ───────────────────────────────────────────────────
@app.get("/api/settings")
def get_settings():
    return _SETTINGS

@app.post("/api/settings")
def update_settings(new_settings: Dict[str, Any]):
    global _SETTINGS
    _SETTINGS.update(new_settings)
    add_notification("Configuration Saved", "Application and polling preferences updated.", "info")
    return {"message": "Settings updated successfully", "settings": _SETTINGS}

# ── WebSocket Topology Endpoint ───────────────────────────────────────────────
@app.websocket("/ws/topology")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        from scanner import _DEVICE_CACHE
        if _DEVICE_CACHE:
            wifi = get_wifi_telemetry()
            total = len(_DEVICE_CACHE)
            stats = {
                "total": total,
                "online": total,
                "secure": sum(1 for d in _DEVICE_CACHE if d.get('status') == 'secure'),
                "atRisk": sum(1 for d in _DEVICE_CACHE if d.get('status') == 'risky')
            }
            gateway_id = next((d["mac"] for d in _DEVICE_CACHE if d.get("is_gateway")), None)
            nodes = [{
                "id": d["mac"],
                "name": d.get("custom_name") or d.get("hostname") or d["ip"],
                "status": d["status"],
                "vendor": d["vendor"],
                "is_current_device": d.get("is_current_device", False),
                "is_gateway": d.get("is_gateway", False)
            } for d in _DEVICE_CACHE]
            links = [{"source": gateway_id, "target": d["mac"]} for d in _DEVICE_CACHE if gateway_id and d["mac"] != gateway_id]
            await websocket.send_text(json.dumps({
                "type": "scan_update",
                "stats": stats,
                "topology": {"nodes": nodes, "links": links},
                "devices": _DEVICE_CACHE,
                "wifi": wifi
            }))
    except Exception as e:
        print(f"[ws] Initial broadcast error: {e}")
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
