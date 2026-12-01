import type { Activity } from './types';
import { lab2Content } from './content/lab2';
import { p31Content } from './content/p31';
import { p41Content } from './content/p41';
import { p21Content } from './content/p21';
import { p11Content } from './content/p11';
import { p42Content } from './content/p42';
import { p51Content } from './content/p51';
import { p61Content } from './content/p61';
import { p62Content } from './content/p62';
import { p63Content } from './content/p63';
import { p71Content } from './content/p71';
import { p72Content } from './content/p72';
import { p73Content } from './content/p73';
import { p74Content } from './content/p74';
import { p75Content } from './content/p75';

const f = (path: string, size: string) => ({ name: path.split('/').pop() as string, path: `files/${path}`, size });

// All 15 activities of the CDO package (2_Labs_Exercises_Workshops).
// Full online versions exist for P3-1 and P5-2 in this prototype; the others follow in phase 3.
export const activities: Activity[] = [
  {
    id: 'P1-1', moduleId: 'P1', kind: 'lab', mode: 'guided-lab',
    title: { en: 'ATT&CK Navigator: threat-informed defense' },
    summary: { en: 'Map a 2025–2026 attack to ATT&CK v20, overlay the SOC coverage layer and prioritise the detection gaps.' },
    time: { en: '90–105 min, teams of 2–3' }, level: { en: 'Beginner to Intermediate' },
    tools: ['ATT&CK Navigator'], files: [f('P1-1/AAL_SOC_coverage_layer.json', '11 KB')], hasKey: true,
    content: p11Content,
  },
  {
    id: 'P2-1', moduleId: 'P2', kind: 'exercise', mode: 'interactive',
    title: { en: 'Real, AI-assisted, or attack on AI?' },
    summary: { en: 'Four short scenarios: classify each one, list the red flags, map it to ATT&CK or ATLAS and propose controls.' },
    time: { en: '20 min + 10 min debrief, teams of 3' },
    tools: ['MITRE ATT&CK', 'MITRE ATLAS', 'OWASP Top 10 for LLM'], files: [], hasKey: true,
    content: p21Content,
  },
  {
    id: 'P3-1', moduleId: 'P3', kind: 'exercise', mode: 'interactive',
    title: { en: 'Hunt the Modbus attacker' },
    summary: { en: 'Two captures, one plant. Someone is talking to your PLC who should not be. Find who did what, when, and how you would have caught it.' },
    time: { en: '30 min + 10 min debrief, teams of 3' },
    tools: ['Wireshark 4.x', 'ATT&CK for ICS', 'Suricata (optional)'],
    files: [f('P3-1/ot_modbus_demo.pcap', '99 KB'), f('P3-1/ot_dnp3_demo.pcap', '21 KB')], hasKey: true,
    content: p31Content,
  },
  {
    id: 'P4-1', moduleId: 'P4', kind: 'usecase', mode: 'interactive',
    title: { en: 'Use case 1: build your own defensible network' },
    summary: { en: 'Place every asset in the right zone, define the flows between zones and justify the controls at each boundary.' },
    time: { en: '45 min' }, tools: [], files: [], hasKey: false,
    content: p41Content,
  },
  {
    id: 'P4-2', moduleId: 'P4', kind: 'lab', mode: 'guided-lab',
    title: { en: 'LAB1: defending the architecture' },
    summary: { en: 'Segment a network with an NGFW, then see how a simple rule hides a server from an attacker and how logging reveals the scan.' },
    time: { en: '30–45 min' }, level: { en: 'Intermediate' },
    tools: ['PNETLab', 'FortiGate NGFW', 'Kali Linux', 'Ubuntu Server', 'Nmap'], files: [], hasKey: false,
    content: p42Content,
  },
  {
    id: 'P5-1', moduleId: 'P5', kind: 'usecase', mode: 'interactive',
    title: { en: 'Use case 2: Zero Trust migration plan' },
    summary: { en: '500 employees, 3 cloud apps, 20 servers, a VPN, no MFA and a flat network: identify the top 3 risks and plan a migration in 3 phases.' },
    time: { en: 'Executive: 10 min + pitch · 5-day: 35 min + pitch' }, tools: ['NIST SP 800-207', 'CISA ZTMM v2.0', 'MITRE ATT&CK'], files: [], hasKey: true,
    content: p51Content,
  },
  {
    id: 'P5-2', moduleId: 'P5', kind: 'lab', mode: 'guided-lab',
    title: { en: 'LAB2: Zero Trust Network Access with OpenZiti' },
    summary: { en: 'Deploy an open-source Zero Trust network where a web service stays invisible until an enrolled identity is authenticated.' },
    time: { en: '45–60 min' }, level: { en: 'Intermediate' },
    tools: ['Ubuntu Server', 'Docker', 'OpenZiti all-in-one', 'Nginx', 'Ziti Desktop Edge', 'Windows 10/11'],
    files: [], hasKey: false, content: lab2Content,
  },
  {
    id: 'P6-1', moduleId: 'P6', kind: 'exercise', mode: 'interactive',
    title: { en: 'SOC exercise 1: build your SOC' },
    summary: { en: 'A 1,000-employee company, a budget of $500,000 a year: design the SOC component by component and defend your strategic choices.' },
    time: { en: 'Team exercise, 30-min presentation' }, tools: ['MITRE ATT&CK'], files: [], hasKey: false,
    content: p61Content,
  },
  {
    id: 'P6-2', moduleId: 'P6', kind: 'exercise', mode: 'interactive',
    title: { en: 'SOC exercise 2: you are the Tier 1 analyst' },
    summary: { en: 'Five alerts on your shift: prioritise them, triage the top one, decide what to escalate and write the escalation message.' },
    time: { en: '20 min individual + group debate' }, tools: ['SIEM', 'EDR', 'Threat intelligence', 'Firewall'], files: [], hasKey: false,
    content: p62Content,
  },
  {
    id: 'P6-3', moduleId: 'P6', kind: 'exercise', mode: 'interactive',
    title: { en: 'SOC exercise 3: incident response' },
    summary: { en: 'Work from packet capture and EDR evidence: identify the attack, extract the IOCs, apply the OODA loop, contain, and write a one-page incident summary.' },
    time: { en: '20 min individual + 15 min group' }, tools: ['Wireshark', 'EDR logs', 'VirusTotal'], content: p63Content,
    files: [f('P6-3/P6-3-SOC_Exercise3_IncidentResponse_EVIDENCE_FILES_20261125.01.zip', '23 KB')], hasKey: false,
  },
  {
    id: 'P7-1', moduleId: 'P7', kind: 'workshop', mode: 'interactive',
    title: { en: 'SOC playbook workshop: student workbook' },
    summary: { en: 'Write three incident response playbooks (phishing, ransomware, lateral movement by pass-the-hash) with the 7-section MITRE ATT&CK template.', fr: 'Rédigez trois playbooks de réponse aux incidents (phishing, rançongiciel, mouvement latéral par pass-the-hash) avec le modèle MITRE ATT&CK en 7 sections.' },
    time: { en: '1–2 hours' }, level: { en: 'Intermediate (Tier 1 / Tier 2)' }, tools: ['MITRE ATT&CK', 'SIEM', 'EDR'], files: [], hasKey: false,
    content: p71Content,
  },
  {
    id: 'P7-2', moduleId: 'P7', kind: 'reference', mode: 'reading',
    title: { en: 'SOC workshop: alert reference' },
    summary: { en: 'The sample alerts and reference values used during the playbook workshop.' },
    time: { en: 'Reference' }, tools: ['SIEM', 'EDR', 'Sysmon'], files: [], hasKey: false, content: p72Content,
  },
  {
    id: 'P7-3', moduleId: 'P7', kind: 'lab', mode: 'guided-lab',
    title: { en: 'LAB3: build a Mini SOC' },
    summary: { en: 'Build the minimum viable SOC with Wazuh, DFIR-IRIS and a Kali attacker, and follow an alert from detection to case.' },
    time: { en: '2–4 hours (full build)' }, level: { en: 'Intermediate' }, tools: ['Wazuh', 'DFIR-IRIS', 'Kali Linux', 'Sysmon', 'auditd', 'Docker'], files: [], hasKey: false, content: p73Content,
  },
  {
    id: 'P7-4', moduleId: 'P7', kind: 'lab', mode: 'guided-lab',
    title: { en: 'LAB3 add-on 1: Suricata IDS and MISP' },
    summary: { en: 'Add network detection with Suricata and threat-intelligence lookups with MISP to the Mini SOC.' },
    time: { en: '90–120 min (5-day) · instructor demo of task A (3-day)' }, level: { en: 'Intermediate' }, tools: ['Suricata', 'MISP', 'Wazuh'],
    files: [f('P7-4/local.rules', '1 KB'), f('P7-4/custom-misp.py', '3 KB'), f('P7-4/lab3_suricata_rule_test.pcap', '10 KB')], hasKey: false, content: p74Content,
  },
  {
    id: 'P7-5', moduleId: 'P7', kind: 'lab', mode: 'guided-lab',
    title: { en: 'LAB3 add-on 2: Shuffle SOAR and OpenCTI' },
    summary: { en: 'Automate the response with Shuffle (Wazuh alert to DFIR-IRIS case) and feed OpenCTI from MISP.' },
    time: { en: '75 min Shuffle + 45 min OpenCTI (optional)' }, level: { en: 'Intermediate' }, tools: ['Shuffle', 'OpenCTI', 'Wazuh', 'DFIR-IRIS'],
    files: [f('P7-5/sample_wazuh_alert.json', '2 KB'), f('P7-5/send_test_alert.sh', '1 KB')], hasKey: false, content: p75Content,
  },
];

export const activityById = (id: string) => activities.find((a) => a.id === id);
export const activitiesOf = (moduleId: string) => activities.filter((a) => a.moduleId === moduleId);
