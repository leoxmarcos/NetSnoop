# NetSnoop 🔍🌐

**NetSnoop** is a real-time local network discovery, security auditing, and topology visualization platform. It continuously scans your local area network (LAN), catalogs active devices, performs port-level risk assessments, visualizes network infrastructure via an interactive D3 graph, and streams live telemetry via WebSockets.

---

## ✨ Features

- **⚡ Real-Time Network Discovery:**
  - Automated ARP and ICMP sweeping across the subnet.
  - MAC address vendor resolution (OUI lookup for Apple, Intel, Dell, TP-Link, Samsung, Cisco, and more).
  - Hostname resolution and gateway identification.

- **🛡️ Vulnerability & Risk Auditing:**
  - Fast, multi-threaded port scanner for common and risky ports (`21` FTP, `23` Telnet, `80` HTTP, `443` HTTPS, `3389` RDP, etc.).
  - Automated risk scoring (`Secure` vs `At Risk`) with tailored remediation advice.
  - One-click simulated device isolation/quarantine.

- **🕸️ Interactive D3.js Network Topology:**
  - Force-directed graph representing the gateway and connected endpoints.
  - Node status badges, vendor labeling, and current device indicators.
  - Interactive click-to-inspect device drawer with granular network details.

- **📶 Live Wi-Fi Telemetry:**
  - Real-time Wi-Fi status monitoring (Connected SSID, BSSID, Signal Strength %, and Authentication/Cipher type).
  - Detection and listing of nearby available access points.

- **🏷️ Device Organization & Tagging:**
  - Custom device labeling and categorical tagging (`Me`, `Family`, `IoT`, `Guest`, `Unknown`).
  - Searchable inventory table with status filters.

- **🔄 Live WebSocket Updates:**
  - Live bi-directional streaming updating stats, topology, and telemetry every 10 seconds without manual page refreshes.

---

## 🏗️ Architecture & Tech Stack

```
                     ┌────────────────────────────────┐
                     │     React 18 Frontend (SPA)     │
                     │  (D3.js Graph + Tailwind / CSS) │
                     │       http://localhost:3000     │
                     └───────────────┬────────────────┘
                                     │
                    HTTP REST & WebSocket (ws://)
                                     │
                     ┌───────────────▼────────────────┐
                     │     Python FastAPI Backend     │
                     │  (Uvicorn + Sockets + Scapy)   │
                     │       http://localhost:8000     │
                     └───────────────┬────────────────┘
                                     │
            ┌────────────────────────┼────────────────────────┐
            ▼                        ▼                        ▼
     [ARP / Subnet]            [Port Probing]        [Wi-Fi Telemetry]
     Local Network             Multi-threaded         netsh wlan / CLI
```

### Stack Components

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, D3.js (v7), React-Toastify, Axios |
| **Network Engine & API** | Python 3.10+, FastAPI, Uvicorn, WebSockets, Psutil, Scapy, Pydantic |
| **Auxiliary Node Services** | Node.js, Express, Prisma ORM, BullMQ, Redis (for deep background scans) |

---

## 📁 Repository Structure

```
NetaSnoop_project/
└── netsnoop/
    ├── python-backend/           # Primary Network Scanner & FastAPI Server
    │   ├── main.py               # FastAPI entrypoint, REST routes & WebSocket handler
    │   ├── scanner.py            # ARP discovery, multi-threaded port scanner, risk engine
    │   ├── wifi_scanner.py       # Wi-Fi interface & telemetry extractor
    │   ├── models.py             # Pydantic data models
    │   └── requirements.txt      # Python dependencies
    │
    ├── frontend/                 # React Web Application
    │   ├── public/
    │   └── src/
    │       ├── App.js            # Main dashboard, state & WebSocket management
    │       ├── NetworkGraph.js   # D3.js force-directed topology visualizer
    │       ├── Sidebar.js        # Device inspector drawer & quarantine controller
    │       ├── AuthScreen.js     # User authentication & registration modal
    │       ├── LandingPage.js    # Welcome and product intro view
    │       └── index.css         # Styling and design system
    │
    ├── backend/                  # Node.js / Express / Prisma Alternative Service
    │   ├── index.js              # Express app & Prisma connector
    │   ├── prisma/               # Database schema (SQLite / PostgreSQL)
    │   └── src/                  # Routes, queues, and scan workers
    │
    └── docker-compose.yml        # PostgreSQL & Redis infrastructure containers
```

---

## 🚀 Getting Started

### Prerequisites

- **Python:** 3.10 or higher
- **Node.js:** 18.x or higher & `npm`
- **Operating System:** Windows (for `netsh` Wi-Fi telemetry) or Linux / macOS (standard network discovery)

---

### 1. Start the Python Backend

Open a terminal and navigate to `netsnoop/python-backend`:

```powershell
cd netsnoop/python-backend
```

If setting up for the first time, create and activate a virtual environment, then install dependencies:

```powershell
# Create virtual environment (if not already present)
python -m venv venv

# Activate on Windows PowerShell
.\venv\Scripts\Activate.ps1

# Install required packages
pip install -r requirements.txt
```

Launch the FastAPI server:

```powershell
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

- **API Base:** `http://localhost:8000`
- **Interactive Swagger Docs:** `http://localhost:8000/docs`
- **WebSocket Feed:** `ws://localhost:8000/ws/topology`

---

### 2. Start the React Frontend

Open a new terminal and navigate to `netsnoop/frontend`:

```powershell
cd netsnoop/frontend
```

Install packages (if not already installed) and launch the dev server:

```powershell
npm install
npm start
```

The frontend will open at:
👉 **`http://localhost:3000`**

---

### 3. (Optional) Run Supporting Services via Docker

To run auxiliary services (PostgreSQL and Redis for the Node.js deep scan queue):

```bash
cd netsnoop
docker-compose up -d
```

---

## 📡 Key API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/network-info` | Returns current connected Wi-Fi SSID and signal strength |
| `GET` | `/api/wifi` | Detailed telemetry (connected network details & nearby BSSIDs) |
| `GET` | `/api/stats` | Aggregated metrics: total, online, secure, and at-risk devices |
| `GET` | `/api/devices` | Full array of discovered devices with open ports & vulnerabilities |
| `GET` | `/api/topology` | Nodes and link connections formatted for D3 graph rendering |
| `POST` | `/api/quarantine` | Simulates quarantining/isolating an endpoint by MAC address |
| `POST` | `/api/device/rename` | Updates custom friendly name and category for a device |
| `POST` | `/api/login` | Authentication endpoint for dashboard access |
| `WS` | `/ws/topology` | Live WebSocket streaming telemetry and topology updates |

---

## 🔒 Security & Privacy Notice

NetSnoop is designed for network administrators, security researchers, and home-lab enthusiasts to inspect and secure their own authorized networks. Scanning networks without authorization may violate local laws and terms of service. Always obtain explicit permission before scanning networks you do not own or manage.

---

## 📄 License

This project is licensed under the MIT License.
