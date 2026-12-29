import sys
sys.path.insert(0, '/home/abhishek/digitaltwin-mp')
from digital_twin.topology import DEFAULT_DEVICES as ORIG_DEV, DEFAULT_EDGES as ORIG_EDGES
from digital_twin.devices import Device
import networkx as nx
import logging
logging.basicConfig(level=logging.INFO)

devices = [dict(d) for d in ORIG_DEV]
edges = [tuple(e) for e in ORIG_EDGES]
used_ips = {d['ip_address'] for d in devices}
used_macs = {d['mac_address'] for d in devices}

# Enrich original devices with new fields
for d in devices:
    d.setdefault('subnet', '')
    d.setdefault('category', '')
    d.setdefault('zone', d.get('location', ''))
    d.setdefault('operating_system', '')
    d.setdefault('firmware_version', '')
    d.setdefault('operational_status', 'ONLINE')
    d.setdefault('security_state', d.get('status', 'NORMAL'))
    d.setdefault('status', d.get('security_state', 'NORMAL'))
    d.setdefault('risk_score', 0.0)
    d.setdefault('last_seen', None)
    d.setdefault('metadata', {})

used_ips = {d['ip_address'] for d in devices}
used_macs = {d['mac_address'] for d in devices}

def add(d):
    devices.append(d); used_ips.add(d['ip_address']); used_macs.add(d['mac_address'])

def ae(src, dst, bw=1000, lat=1):
    edges.append((src, dst, {'bandwidth_mbps': bw, 'latency_ms': lat}))
    edges.append((dst, src, {'bandwidth_mbps': bw, 'latency_ms': lat}))

# Network: RTR-02, 3 backup switches, 4 access switches, 2 WLC, 8 APs
add({'device_id':'RTR-02','name':'Core Router 2','device_type':'CoreRouter','ip_address':'192.168.0.2','mac_address':'AA:BB:00:00:00:02','location':'Server Room','department':'IT','vlan':'CORE','subnet':'192.168.0.0/24','category':'Network','zone':'Server Room','operating_system':'IOS-XE 17.9','firmware_version':'17.09.04'})
ae('RTR-01','RTR-02',10000,1)

for block, base_sw, bip, bmac, vlan in [('Academic Block','SW-ACAD','192.168.20','AA:BB:20:00:00','ACADEMIC'),('Hostel Block','SW-HOSTEL','192.168.40','AA:BB:40:00:00','HOSTEL')]:
    sid = f'{base_sw}-BK'
    add({'device_id':sid,'name':f'{block} Backup Switch','device_type':'DistributionSwitch','ip_address':f'{bip}.2','mac_address':f'{bmac}:02','location':block,'department':'IT','vlan':vlan,'subnet':f'{bip}.0/24','category':'Network','zone':block,'operating_system':'NX-OS 10.2','firmware_version':'10.2.3'})
    ae(base_sw, sid, 10000, 1)

for i in range(1,4):
    add({'device_id':f'AS-ACAD-{i:02d}','name':f'Academic Access Switch {i}','device_type':'AccessSwitch','ip_address':f'192.168.20.{11+i}','mac_address':f'AA:BB:20:00:0{i}:01','location':'Academic Block','department':'IT','vlan':'ACADEMIC','subnet':'192.168.20.0/24','category':'Network','zone':'Academic Block','operating_system':'IOS 15.2','firmware_version':'15.2.7'})
    ae('SW-ACAD', f'AS-ACAD-{i:02d}', 1000, 1)

for i in [1]:
    add({'device_id':f'WLC-0{i}','name':f'Wireless Controller {i}','device_type':'WirelessController','ip_address':f'192.168.50.{i}','mac_address':f'AA:BB:50:00:00:0{i}','location':'Server Room','department':'IT','vlan':'MANAGEMENT','subnet':'192.168.50.0/24','category':'Network','zone':'Server Room','operating_system':'AireOS 8.10','firmware_version':'8.10.151'})
    ae('RTR-01', f'WLC-0{i}', 1000, 1)

for z, bip, bmac, vl, cnt, ip_offset in [('Academic Block','192.168.20','AA:BB:20:00:00','ACADEMIC',1,0),('Admin Block','192.168.30','AA:BB:30:00:00','ADMIN',1,0),('Hostel Block','192.168.40','AA:BB:40:00:00','HOSTEL',1,2)]:
    for i in range(cnt):
        ap=i+1
        add({'device_id':f'AP-{z[:3].upper()}-{ap:02d}','name':f'{z} Wireless AP {ap}','device_type':'WirelessAP','ip_address':f'{bip}.{20+ap+ip_offset}','mac_address':f'{bmac}:{20+ap+ip_offset:02X}','location':z,'department':'IT','vlan':vl,'subnet':f'{bip}.0/24','category':'Network','zone':z,'operating_system':'IOS-XE 17.3','firmware_version':'17.3.4'})
        ae('WLC-01', f'AP-{z[:3].upper()}-{ap:02d}', 1000, 2)

# Servers (7)
for did, n, dt, ip, mac, vl, dept in [('SRV-DNS','DNS Server','DNSServer','192.168.10.15','AA:BB:10:00:00:06','SERVERS','IT'),('SRV-APP','Application Server','AppServer','192.168.10.17','AA:BB:10:00:00:08','SERVERS','Academic'),('SRV-BACKUP','Backup Server','BackupServer','192.168.10.18','AA:BB:10:00:00:09','BACKUP','IT'),('SRV-VIRT-01','Virtualization Host 01','VirtualizationHost','192.168.10.19','AA:BB:10:00:00:10','SERVERS','IT'),('SRV-VIRT-02','Virtualization Host 02','VirtualizationHost','192.168.10.20','AA:BB:10:00:00:11','SERVERS','IT')]:
    os='Ubuntu 22.04 LTS' if dt!='VirtualizationHost' else 'VMware ESXi 8.0'
    fv='22.04.3' if dt!='VirtualizationHost' else '8.0.2'
    add({'device_id':did,'name':n,'device_type':dt,'ip_address':ip,'mac_address':mac,'location':'Server Room','department':dept,'vlan':vl,'subnet':'192.168.10.0/24','category':'Server','zone':'Server Room','operating_system':os,'firmware_version':fv})
    ae('RTR-01', did, 10000, 1)

print(f'Devices so far: {len(devices)}')
print('Phase 1 complete')

# Endpoints (24)
for i in range(3,11):
    add({'device_id':f'FAC-PC{i:02d}','name':f'Faculty PC {i}','device_type':'FacultyWorkstation','ip_address':f'192.168.20.{100+i}','mac_address':f'AA:BB:20:00:{i:02X}:01','location':'Academic Block','department':'Faculty','vlan':'ACADEMIC','subnet':'192.168.20.0/24','category':'Endpoint','zone':'Academic Block','operating_system':'Windows 11 Enterprise','firmware_version':'22H2'})
    ae('AS-ACAD-01', f'FAC-PC{i:02d}', 1000, 1)
for i in range(2,12):
    add({'device_id':f'STU-PC{i:02d}','name':f'Student PC {i}','device_type':'StudentDesktop','ip_address':f'192.168.20.{200+i}','mac_address':f'AA:BB:20:00:{i:02X}:02','location':'Academic Block','department':'Students','vlan':'ACADEMIC','subnet':'192.168.20.0/24','category':'Endpoint','zone':'Academic Block','operating_system':'Windows 11 Education','firmware_version':'22H2'})
    ae('AS-ACAD-02', f'STU-PC{i:02d}', 1000, 1)
for i in range(1,4):
    add({'device_id':f'LAB-PC{i:02d}','name':f'Lab Computer {i}','device_type':'LabComputer','ip_address':f'192.168.20.{55+i}','mac_address':f'AA:BB:20:00:0{i}:03','location':'Academic Block','department':'Labs','vlan':'ACADEMIC','subnet':'192.168.20.0/24','category':'Endpoint','zone':'Academic Block','operating_system':'Ubuntu 22.04 LTS','firmware_version':'22.04.3'})
    ae('AS-ACAD-03', f'LAB-PC{i:02d}', 1000, 1)
for i in [1]:
    add({'device_id':f'LAP-{i:02d}','name':f'Faculty Laptop {i}','device_type':'Laptop','ip_address':f'192.168.20.{80+i}','mac_address':f'AA:BB:20:00:{i:02X}:04','location':'Academic Block','department':'Faculty','vlan':'ACADEMIC','subnet':'192.168.20.0/24','category':'Endpoint','zone':'Academic Block','operating_system':'macOS 14 Sonoma','firmware_version':'14.5'})
    ae('AP-ACAD-01', f'LAP-{i:02d}', 500, 2)
for i in [1]:
    add({'device_id':f'PRN-ACAD-{i:02d}','name':f'Academic Printer {i}','device_type':'Printer','ip_address':f'192.168.20.{90+i}','mac_address':f'AA:BB:20:00:{i:02X}:05','location':'Academic Block','department':'Faculty','vlan':'ACADEMIC','subnet':'192.168.20.0/24','category':'Endpoint','zone':'Academic Block','operating_system':'Embedded Linux','firmware_version':'2.4.1'})
    ae('AS-ACAD-04', f'PRN-ACAD-{i:02d}', 100, 5)

print(f'Devices so far: {len(devices)}')
print('Phase 2 complete')

# IoT (16)
iot = [('CCTV-03','Library CCTV','CCTV','192.168.20.30','AA:BB:20:00:00:30','Academic Block','Security','IOT'),('CCTV-04','Cafeteria CCTV','CCTV','192.168.20.31','AA:BB:20:00:00:31','Academic Block','Security','IOT'),('CCTV-05','Parking CCTV','CCTV','192.168.30.30','AA:BB:30:00:00:30','Admin Block','Security','IOT'),('RFID-02','Library RFID','RFIDReader','192.168.20.32','AA:BB:20:00:00:32','Academic Block','Security','IOT'),('RFID-03','Lab RFID','RFIDReader','192.168.20.33','AA:BB:20:00:00:33','Academic Block','Security','IOT'),('RFID-04','Admin RFID','RFIDReader','192.168.30.32','AA:BB:30:00:00:32','Admin Block','Security','IOT'),('LOCK-01','Server Room Door Lock','SmartLock','192.168.10.30','AA:BB:10:00:00:30','Server Room','Security','SECURITY'),('LOCK-02','Admin Office Lock','SmartLock','192.168.30.33','AA:BB:30:00:00:33','Admin Block','Security','SECURITY'),('LOCK-03','Lab Door Lock','SmartLock','192.168.20.34','AA:BB:20:00:00:34','Academic Block','Security','SECURITY'),('ENV-01','Server Room Temp/Humidity','EnvironmentalSensor','192.168.10.40','AA:BB:10:00:00:40','Server Room','Facilities','IOT'),('ENV-02','Academic Block Temp/Humidity','EnvironmentalSensor','192.168.20.40','AA:BB:20:00:00:40','Academic Block','Facilities','IOT'),('LIGHT-01','Academic Smart Lighting','SmartLighting','192.168.20.52','AA:BB:20:00:00:52','Academic Block','Facilities','IOT'),('ATT-01','Main Gate Attendance','AttendanceTerminal','192.168.30.40','AA:BB:30:00:00:40','Campus Perimeter','Security','SECURITY'),('ATT-02','Library Attendance','AttendanceTerminal','192.168.20.53','AA:BB:20:00:00:53','Academic Block','Security','SECURITY'),('DISP-01','Lobby Info Display','SmartDisplay','192.168.30.50','AA:BB:30:00:00:50','Admin Block','Admin','ENDPOINT')]
for did, n, dt, ip, mac, loc, dept, vl in iot:
    add({'device_id':did,'name':n,'device_type':dt,'ip_address':ip,'mac_address':mac,'location':loc,'department':dept,'vlan':vl,'subnet':f'{ip.rsplit(".",1)[0]}.0/24','category':'IoT','zone':loc,'operating_system':'Embedded RTOS','firmware_version':'1.2.3'})
    if loc=='Academic Block': ae('AS-ACAD-04', did, 100, 5)
    elif loc=='Admin Block': ae('SW-ADMIN', did, 100, 5)
    elif loc=='Hostel Block': ae('SW-HOSTEL', did, 100, 5)
    elif loc=='Server Room': ae('RTR-01', did, 1000, 2)
    elif loc=='Campus Perimeter': ae('FW-01', did, 100, 5)

print(f'Devices so far: {len(devices)}')
print('Phase 3 complete')

# Security (8)
for did, n, dt, ip, mac, loc, dept, vl in [('FW-02','Internal Firewall','Firewall','10.0.0.3','AA:00:00:00:00:03','Server Room','IT Security','MANAGEMENT'),('IDS-02','Internal IDS','IDS','10.0.0.4','AA:00:00:00:00:04','Server Room','IT Security','MANAGEMENT'),('VPN-01','VPN Gateway 01','VPN','192.168.60.1','AA:BB:60:00:00:01','Server Room','IT','VPN'),('VPN-02','VPN Gateway 02','VPN','192.168.60.2','AA:BB:60:00:00:02','Server Room','IT','VPN'),('NAC-01','NAC Appliance 01','NAC','192.168.10.50','AA:BB:10:00:00:50','Server Room','IT Security','MANAGEMENT'),('NAC-02','NAC Appliance 02','NAC','192.168.10.51','AA:BB:10:00:00:51','Server Room','IT Security','MANAGEMENT'),('SIEM-01','SIEM Collector 01','SIEM','192.168.10.60','AA:BB:10:00:00:60','Server Room','IT Security','MANAGEMENT'),('SIEM-02','SIEM Collector 02','SIEM','192.168.10.61','AA:BB:10:00:00:61','Server Room','IT Security','MANAGEMENT')]:
    add({'device_id':did,'name':n,'device_type':dt,'ip_address':ip,'mac_address':mac,'location':loc,'department':dept,'vlan':vl,'subnet':f'{ip.rsplit(".",1)[0]}.0/24','category':'Security','zone':loc,'operating_system':'Hardened Linux','firmware_version':'5.15.0'})
    ae('RTR-01', did, 10000, 1)
ae('FW-01','FW-02',10000,1); ae('FW-02','RTR-01',10000,1)

print(f'Devices so far: {len(devices)}')
print('Phase 4 complete')

# Building (9)
for did, n, dt, ip, mac, loc, dept, vl in [('BIO-01','Main Gate Biometric','BiometricTerminal','192.168.30.41','AA:BB:30:00:00:41','Campus Perimeter','Security','SECURITY'),('BIO-02','Server Room Biometric','BiometricTerminal','192.168.10.70','AA:BB:10:00:00:70','Server Room','Security','SECURITY'),('BIO-03','Admin Block Biometric','BiometricTerminal','192.168.30.42','AA:BB:30:00:00:42','Admin Block','Security','SECURITY'),('ACS-02','Academic Access Controller','AccessController','192.168.20.60','AA:BB:20:00:00:60','Academic Block','Security','SECURITY'),('ACS-03','Hostel Access Controller','AccessController','192.168.40.60','AA:BB:40:00:00:60','Hostel Block','Security','SECURITY'),('BMS-01','Campus BMS Controller','BMSController','192.168.30.70','AA:BB:30:00:00:70','Admin Block','Facilities','BUILDING'),('BMS-02','Hostel BMS Controller','BMSController','192.168.40.70','AA:BB:40:00:00:70','Hostel Block','Facilities','BUILDING'),('SIGN-01','Main Digital Signage','DigitalSignage','192.168.30.80','AA:BB:30:00:00:80','Campus Perimeter','Admin','ENDPOINT'),('SIGN-02','Academic Digital Signage','DigitalSignage','192.168.20.80','AA:BB:20:00:00:80','Academic Block','Academic','ENDPOINT')]:
    add({'device_id':did,'name':n,'device_type':dt,'ip_address':ip,'mac_address':mac,'location':loc,'department':dept,'vlan':vl,'subnet':f'{ip.rsplit(".",1)[0]}.0/24','category':'Building','zone':loc,'operating_system':'Embedded Linux','firmware_version':'3.2.1'})
    if loc=='Campus Perimeter': ae('FW-01', did, 100, 5)
    elif loc=='Server Room': ae('RTR-01', did, 1000, 2)
    elif loc=='Academic Block': ae('SW-ACAD', did, 100, 5)
    elif loc=='Admin Block': ae('SW-ADMIN', did, 100, 5)
    elif loc=='Hostel Block': ae('SW-HOSTEL', did, 100, 5)

print(f'Devices so far: {len(devices)}')
print('Phase 5 complete')

# Monitoring (4)
for did, n, dt, ip, mac, loc, dept, vl in [('MON-01','Network Monitoring 01','Monitoring','192.168.10.80','AA:BB:10:00:00:80','Server Room','IT','MANAGEMENT'),('MON-02','Network Monitoring 02','Monitoring','192.168.10.81','AA:BB:10:00:00:81','Server Room','IT','MANAGEMENT'),('LOG-01','Log Collector 01','Monitoring','192.168.10.90','AA:BB:10:00:00:90','Server Room','IT Security','MANAGEMENT'),('LOG-02','Log Collector 02','Monitoring','192.168.10.91','AA:BB:10:00:00:91','Server Room','IT Security','MANAGEMENT'),('SRV-MON','Monitoring Server','Server','192.168.10.95','AA:BB:10:00:00:95','Server Room','IT','MANAGEMENT')]:
    add({'device_id':did,'name':n,'device_type':dt,'ip_address':ip,'mac_address':mac,'location':loc,'department':dept,'vlan':vl,'subnet':'192.168.10.0/24','category':'Backup','zone':loc,'operating_system':'Ubuntu 22.04 LTS','firmware_version':'22.04.3'})
    ae('RTR-01', did, 10000, 1)

print(f'Devices so far: {len(devices)}')
print('Phase 6 complete')

assert len(devices) == 101, f'Expected 101, got {len(devices)}'

# Debug: find duplicate IPs
ip_counts = {}
ip_devices = {}
for d in devices:
    ip = d['ip_address']
    ip_counts[ip] = ip_counts.get(ip, 0) + 1
    if ip not in ip_devices:
        ip_devices[ip] = []
    ip_devices[ip].append(d['device_id'])
duplicates = {ip: count for ip, count in ip_counts.items() if count > 1}
if duplicates:
    print(f'Duplicate IPs: {duplicates}')
    for ip, count in duplicates.items():
        print(f'  IP {ip} used by: {ip_devices[ip]}')

assert len(used_ips) == 101, f'Duplicate IPs: {len(used_ips)}'
assert len(used_macs) == 100, f'Duplicate MACs: {len(used_macs)}'
logging.info(f'Generated 100-device topology: {len(devices)} devices, {len(edges)//2} connections')

with open('/home/abhishek/digitaltwin-mp/digital_twin/topology_100_data.py', 'w') as f:
    f.write('DEVICES_100 = ' + repr(devices) + '\nEDGES_100 = ' + repr(edges))
print('Data written to topology_100_data.py')