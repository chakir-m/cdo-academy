#!/var/ossec/framework/python/bin/python3
# custom-misp.py - enrich Wazuh alerts with MISP (Cyber Defense Operations, LAB3 add-on)
# Called by wazuh-integratord: custom-misp.py <alert_file> <api_key> <hook_url = MISP base URL>
import sys, json, re, socket, logging
import requests, urllib3
urllib3.disable_warnings()
SOCKET = '/var/ossec/queue/sockets/queue'
logging.basicConfig(filename='/var/ossec/logs/integrations.log', level=logging.INFO,
                    format='%(asctime)s custom-misp %(levelname)s: %(message)s')

def iocs(alert):
    """Return the IPs and SHA256 hashes found in a Wazuh alert."""
    d = alert.get('data', {})
    win = d.get('win', {}).get('eventdata', {})
    vals = [d.get('srcip'), d.get('src_ip'), d.get('dest_ip'), win.get('destinationIp'), win.get('sourceIp')]
    m = re.search(r'SHA256=([A-Fa-f0-9]{64})', win.get('hashes', '') or '')
    if m: vals.append(m.group(1).lower())
    seen = []
    for v in vals:
        if v and v not in seen: seen.append(v)
    return seen

def misp_lookup(base, key, value):
    r = requests.post(base.rstrip('/') + '/attributes/restSearch',
                      headers={'Authorization': key, 'Accept': 'application/json', 'Content-Type': 'application/json'},
                      json={'returnFormat': 'json', 'value': value, 'to_ids': 1, 'limit': 5}, verify=False, timeout=10)
    r.raise_for_status()
    return r.json().get('response', {}).get('Attribute', [])

def send(msg, agent):
    if not agent or agent.get('id') == '000':
        loc = 'misp'
    else:
        loc = '[{0}] ({1}) {2}->misp'.format(agent.get('id'), agent.get('name'), agent.get('ip', 'any'))
    s = socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM)
    s.connect(SOCKET)
    s.send('1:{0}:{1}'.format(loc, json.dumps(msg)).encode())
    s.close()

def main(argv):
    if len(argv) < 4:
        logging.error('usage: custom-misp.py <alert_file> <api_key> <misp_url>'); return 1
    with open(argv[1]) as f:
        alert = json.load(f)
    for value in iocs(alert):
        try:
            hits = misp_lookup(argv[3], argv[2], value)
        except Exception as e:
            logging.error('MISP query failed for %s: %s', value, e); continue
        if not hits:
            continue
        a = hits[0]; ev = a.get('Event', {})
        msg = {'integration': 'misp', 'misp': {'found': 1, 'value': value, 'type': a.get('type'), 'category': a.get('category'),
               'event_id': a.get('event_id'), 'event_info': ev.get('info', ''), 'comment': a.get('comment', '')},
               'source': {'rule_id': alert.get('rule', {}).get('id'), 'rule_description': alert.get('rule', {}).get('description'),
                          'alert_id': alert.get('id')}}
        send(msg, alert.get('agent', {}))
        logging.info('MISP hit %s in event %s', value, a.get('event_id'))
    return 0

if __name__ == '__main__':
    sys.exit(main(sys.argv))
