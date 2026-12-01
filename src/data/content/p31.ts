import type { Block } from '../types';

// Online version of P3-1-Exercise_Hunt_the_Modbus_Attacker_20261125.01. The answer key is not part of the app.
export const p31Content: Block[] = [
  { type: 'h2', id: 'situation', text: { en: 'The situation' } },
  { type: 'p', text: { en: 'It is 09:20 on a Wednesday at the AAL fertilizer blending plant (fictional). The operator on HMI-02 calls the SOC: the heated mixing vessel on line 2 shows a temperature setpoint of 999.9 °C, the pressure is climbing and the cooling pump has stopped. Nobody on shift changed anything. At 14:05 the same day, the substation reports that breaker CB-1 tripped and the RTU rebooted on its own.' } },
  { type: 'p', text: { en: 'The OT engineer gives you two packet captures taken from switch SPAN ports. Your job: find out who did what, when, and how you would have caught it.' } },
  { type: 'img', src: 'img/p3-1-topology.png', alt: { en: 'Plant network: IT/OT DMZ with the jump server 10.10.20.10, supervisory LAN with HMI-02 10.10.30.10, control LAN with PLC-3000 10.10.10.20, and the substation network with the SCADA master 10.20.0.5 and the RTU 10.20.0.50.' }, caption: { en: 'Figure 1 · Asset inventory and capture points. Only the devices shown here are authorised.' } },
  { type: 'h3', text: { en: 'Process data you need' } },
  { type: 'table', head: [{ en: 'PLC-3000 address' }, { en: 'Meaning' }, { en: 'Normal value' }], rows: [
    ['Holding register 0', 'Product flow (L/min)', '450'],
    ['Holding register 1', 'Heater temperature setpoint (°C × 10)', '451 = 45.1 °C'],
    ['Holding register 2', 'Vessel pressure (kPa), high alarm at 120', '72'],
    ['Holding register 3', 'Mode (1 = automatic, 0 = manual)', '1'],
    ['Coil 0', 'Cooling pump P-201 (1 = running)', '1'],
    ['RTU binary input 0 / CROB 0', 'Breaker CB-1 status / CB-1 trip-close control', 'Closed'],
  ] },
  { type: 'callout', tone: 'tip', title: { en: 'Before you start' }, text: { en: 'Open each file in Wireshark and set View → Time Display Format → UTC Date and Time of Day. All times are UTC. Wireshark decodes Modbus/TCP on port 502 and DNP3 on port 20000 automatically.' } },

  { type: 'h2', id: 'modbus', text: { en: 'Part 1 · Modbus capture: who touched the PLC?' } },
  { type: 'step', n: 'Q1', title: { en: 'Who talks to the PLC? Compare with the asset inventory.' }, blocks: [
    { type: 'p', text: { en: 'Statistics → Conversations → IPv4. Which host is not in Figure 1? From which zone does it come?' } },
    { type: 'question', q: { id: 'p31-q1', kind: 'table', prompt: { en: 'Hosts talking to PLC-3000' }, columns: [{ en: 'Host' }, { en: 'In inventory?' }, { en: 'Packets' }, { en: 'First seen (UTC)' }], rows: 3 } },
  ] },
  { type: 'step', n: 'Q2', title: { en: 'Rebuild the suspect’s timeline, packet by packet.' }, blocks: [
    { type: 'code', lang: 'wireshark', title: 'Display filter', code: 'ip.addr == <SUSPECT_IP> && modbus' },
    { type: 'p', text: { en: 'Expand the Modbus layer to read the function code, reference number and value.' } },
    { type: 'question', q: { id: 'p31-q2', kind: 'table', prompt: { en: 'Suspect timeline' }, columns: [{ en: 'Time (UTC)' }, { en: 'Frame' }, { en: 'Function code' }, { en: 'Register / coil' }, { en: 'Value' }, { en: 'What the attacker learned or changed' }], rows: 4 } },
  ] },
  { type: 'step', n: 'Q3', title: { en: 'What did the process do after the attack?' }, blocks: [
    { type: 'code', lang: 'wireshark', title: 'Display filter', code: 'ip.src == 10.10.10.20 && modbus.func_code == 3' },
    { type: 'question', q: { id: 'p31-q3a', kind: 'short', prompt: { en: 'a) At what time did the vessel pressure first reach the 120 kPa high alarm?' }, placeholder: 'hh:mm:ss UTC' } },
    { type: 'question', q: { id: 'p31-q3b', kind: 'long', prompt: { en: 'b) Why is a separate safety system (SIS) essential in this situation?' } } },
  ] },
  { type: 'step', n: 'Q4', title: { en: 'Map the attack to MITRE ATT&CK for ICS (at least 3 techniques).' }, blocks: [
    { type: 'callout', tone: 'tip', text: { en: 'ATT&CK v20 uses new IDs for unauthorised command and reporting messages. Use attack.mitre.org/matrices/ics/.' } },
    { type: 'question', q: { id: 'p31-q4', kind: 'table', prompt: { en: 'ATT&CK for ICS mapping' }, columns: [{ en: 'Observed behaviour' }, { en: 'Tactic' }, { en: 'Technique ID and name' }], rows: 3 } },
  ] },

  { type: 'h2', id: 'dnp3', text: { en: 'Part 2 · DNP3 capture: what tripped CB-1?' } },
  { type: 'step', n: 'Q5', title: { en: 'Find the unauthorised DNP3 commands.' }, blocks: [
    { type: 'code', lang: 'wireshark', title: 'Display filter', code: 'dnp3 && ip.src != 10.20.0.5 && ip.src != 10.20.0.50' },
    { type: 'p', text: { en: 'Then add the column `dnp3.al.func` to list the function codes.' } },
    { type: 'question', q: { id: 'p31-q5', kind: 'table', prompt: { en: 'Unauthorised DNP3 commands' }, columns: [{ en: 'Time (UTC)' }, { en: 'Source IP' }, { en: 'DNP3 function' }, { en: 'Object / point' }, { en: 'Effect on the substation' }], rows: 2 } },
  ] },
  { type: 'step', n: 'Q6', title: { en: 'Did the SCADA master see the breaker change? When?' }, blocks: [
    { type: 'p', text: { en: 'Look at binary input 0 (Group 1) in the RTU responses to the master’s class-0 polls before and after the command.' } },
    { type: 'question', q: { id: 'p31-q6', kind: 'long', prompt: { en: 'Your answer, with the time of the first poll that shows the change.' } } },
  ] },

  { type: 'h2', id: 'detect', text: { en: 'Part 3 · Detect and report' } },
  { type: 'step', n: 'Q7', title: { en: 'Write one Suricata rule that would have alerted on the Modbus attack.' }, blocks: [
    { type: 'p', text: { en: 'Complete the template. Tip: the function code is byte 8 of the Modbus/TCP payload (offset 7), or use Suricata’s `modbus:` keyword.' } },
    { type: 'code', lang: 'suricata', title: 'Template: fill the blanks', code: `# Template - fill the blanks
alert tcp !<HMI_IP> any -> 10.10.10.20 502 (msg:"OT - <DESCRIPTION>"; flow:to_server,established; content:"|<FC>|"; offset:7; depth:1; classtype:attempted-admin; sid:9000001; rev:1;)
# Optional test
$ suricata -S ot.rules -r ot_modbus_demo.pcap -l . -k none ; cat fast.log` },
    { type: 'question', q: { id: 'p31-q7', kind: 'long', prompt: { en: 'Your completed rule' }, hint: { en: 'Paste the whole rule on one line.' } } },
  ] },
  { type: 'step', n: 'Q8', title: { en: 'Write a 3-line message to the plant manager.' }, blocks: [
    { type: 'p', text: { en: 'Line 1: what happened and the impact. Line 2: what you need them to do now. Line 3: what the SOC does next. No jargon.' } },
    { type: 'question', q: { id: 'p31-q8', kind: 'long', prompt: { en: 'Message to the plant manager' } } },
  ] },
];
