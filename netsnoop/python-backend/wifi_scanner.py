import subprocess
import platform
import re

def get_wifi_telemetry():
    os_name = platform.system()
    connected = None
    available = []

    if os_name == "Windows":
        try:
            # Get connected interface
            out_iface = subprocess.check_output("netsh wlan show interfaces", shell=True).decode('utf-8', errors='ignore')
            ssid_match = re.search(r"^\s*SSID\s*:\s*(.*)$", out_iface, re.MULTILINE)
            bssid_match = re.search(r"^\s*BSSID\s*:\s*(.*)$", out_iface, re.MULTILINE)
            auth_match = re.search(r"^\s*Authentication\s*:\s*(.*)$", out_iface, re.MULTILINE)
            sig_match = re.search(r"^\s*Signal\s*:\s*(.*)$", out_iface, re.MULTILINE)
            
            if ssid_match and sig_match:
                connected = {
                    "ssid": ssid_match.group(1).strip(),
                    "bssid": bssid_match.group(1).strip() if bssid_match else "Unknown",
                    "auth_type": auth_match.group(1).strip() if auth_match else "Unknown",
                    "signal": sig_match.group(1).strip()
                }
            
            # Get available networks
            out_nets = subprocess.check_output("netsh wlan show networks mode=bssid", shell=True).decode('utf-8', errors='ignore')
            networks = out_nets.split("SSID ")[1:] # Split by SSID blocks
            
            for net in networks:
                lines = net.split("\n")
                if not lines: continue
                
                # The first line after "SSID X :" has the SSID name
                first_line = lines[0].strip()
                if ":" in first_line:
                    ssid = first_line.split(":", 1)[1].strip()
                    if not ssid: continue
                    
                    auth = "Unknown"
                    signal = "Unknown"
                    
                    for line in lines:
                        if "Authentication" in line:
                            auth = line.split(":", 1)[1].strip()
                        if "Signal" in line:
                            signal = line.split(":", 1)[1].strip()
                            
                    # Don't add if it's the connected one
                    if connected and ssid == connected["ssid"]:
                        continue
                        
                    available.append({
                        "ssid": ssid,
                        "auth_type": auth,
                        "signal": signal,
                        "bssid": None
                    })
        except Exception as e:
            print("Error scanning Windows Wi-Fi:", e)

    elif os_name == "Linux":
        try:
            # Using nmcli as requested to get active and available networks
            out_iface = subprocess.check_output("nmcli -t -f active,ssid,bssid,security,signal dev wifi", shell=True).decode('utf-8', errors='ignore')
            for line in out_iface.split("\n"):
                line = line.strip()
                if not line: continue
                
                # nmcli escapes colons in bssid like \:. Temporarily replace them for safe splitting.
                line = line.replace("\\:", "||")
                parts = line.split(":")
                
                if len(parts) >= 5:
                    active = parts[0]
                    ssid = parts[1]
                    bssid = parts[2].replace("||", ":")
                    security = parts[3]
                    signal = parts[4] + "%"
                    
                    # Avoid duplicates or empty SSIDs
                    if not ssid: continue

                    if active == "yes":
                        connected = {
                            "ssid": ssid,
                            "bssid": bssid,
                            "auth_type": security,
                            "signal": signal
                        }
                    else:
                        # Ensure we don't add duplicates
                        if not any(n['ssid'] == ssid for n in available):
                            available.append({
                                "ssid": ssid,
                                "bssid": bssid,
                                "auth_type": security,
                                "signal": signal
                            })
                            
        except Exception as e:
            print("Error scanning Linux Wi-Fi:", e)

    return {
        "connected": connected,
        "available": available
    }
