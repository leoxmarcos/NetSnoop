from pydantic import BaseModel
from typing import List, Optional

class Remediation(BaseModel):
    title: str
    description: str
    action_type: str
    priority: str  # High, Medium, Low

class WifiNetwork(BaseModel):
    ssid: str
    bssid: Optional[str] = None
    auth_type: str
    signal: str

class WifiTelemetry(BaseModel):
    connected: Optional[WifiNetwork] = None
    available: List[WifiNetwork] = []

class Device(BaseModel):
    ip: str
    mac: str
    hostname: Optional[str] = None
    custom_name: Optional[str] = None
    category: Optional[str] = None
    status: str  # secure, risky, QUARANTINED
    vendor: Optional[str] = None
    open_ports: List[int] = []
    auth_protocol: str
    firmware_status: str
    traffic_anomaly: bool
    risk_score: int
    remediations: List[Remediation] = []
    is_current_device: bool = False
    is_gateway: bool = False

class NetworkStats(BaseModel):
    total: int
    online: int
    secure: int
    risky: int

class Node(BaseModel):
    id: str
    name: str
    status: str
    vendor: Optional[str] = None
    is_current_device: bool = False
    is_gateway: bool = False

class Link(BaseModel):
    source: str
    target: str

class Topology(BaseModel):
    nodes: List[Node]
    links: List[Link]
