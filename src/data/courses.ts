import type { Course, Module } from './types';
import { p1Content } from './content/p1';
import { p2Content } from './content/p2';
import { p3Content } from './content/p3';
import { p4Content } from './content/p4';
import { p5Content } from './content/p5';
import { p6Content } from './content/p6';
import { p7Content } from './content/p7';
import { fundCourse } from './fund';

// Sources: P0_5Day_Program_Outline, P0_Executive_Certificate_Outline, the P1–P7 decks,
// and the UM6P syllabus (prerequisites).

const prerequisites = [
  { en: 'Basic understanding of computer networks (TCP/IP, DNS, HTTP/HTTPS, routing and switching).' },
  { en: 'Familiarity with Windows and/or Linux administration, including basic command-line use.' },
  { en: 'General awareness of security concepts (authentication, encryption, firewalls, malware) helps but is not mandatory.' },
];

const coreOutcomes = [
  { en: 'Analyze security architectures for deficiencies and design defensible networks' },
  { en: 'Apply Zero Trust principles (NIST SP 800-207) to real-world environments' },
  { en: 'Understand Blue Team operations, tools and techniques for proactive defense' },
  { en: 'Map adversary behavior to the MITRE ATT&CK framework to improve detection coverage' },
  { en: 'Deploy and operate a complete SOC using open-source tools' },
  { en: 'Detect and respond to real attacks with structured incident response' },
  { en: 'Design and write SOC playbooks (phishing, ransomware, credential theft)' },
  { en: 'Extract IoCs and write incident reports for SOC management' },
];

export const courses: Course[] = [
  {
    id: 'cdo-5day',
    code: '5-DAY',
    title: { en: '5-Day Program in Cybersecurity: Cyber Defense Operations' },
    tagline: { en: 'Intensive 5-day program · Hands-on labs · Real-world attack simulations' },
    description: {
      en: 'This intensive five-day program trains cybersecurity professionals to design, operate and lead advanced cyber defense operations. Participants master Blue Team techniques, SOC operations, Zero Trust architecture and incident response, and learn how AI/ML and attacks on IoT/OT and critical infrastructure change the defender’s job, through hands-on labs and real-world attack simulations.',
    },
    duration: { en: '5 days: Monday to Friday, full days' },
    audience: { en: 'Working cybersecurity professionals seeking advanced, practical skills.' },
    prerequisites,
    outcomes: [
      ...coreOutcomes,
      { en: 'Explain AI-enabled attacks and attacks on AI systems using MITRE ATLAS and the OWASP LLM Top 10' },
      { en: 'Assess IoT/OT and critical-infrastructure risks and detect Modbus/DNP3 protocol abuse' },
    ],
    moduleIds: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'],
    schedule: [
      { day: { en: 'Monday', fr: 'Lundi' }, title: { en: 'Foundations, MITRE ATT&CK and AI/ML threats' }, moduleIds: ['P1', 'P2'], activityIds: ['P1-1', 'P2-1'] },
      { day: { en: 'Tuesday', fr: 'Mardi' }, title: { en: 'IoT/OT security and defensible network architecture' }, moduleIds: ['P3', 'P4'], activityIds: ['P3-1', 'P4-1', 'P4-2'] },
      { day: { en: 'Wednesday', fr: 'Mercredi' }, title: { en: 'Zero Trust architecture and IAM, then build the Mini SOC' }, moduleIds: ['P5', 'P7'], activityIds: ['P5-1', 'P5-2', 'P7-3', 'P7-4'] },
      { day: { en: 'Thursday', fr: 'Jeudi' }, title: { en: 'Blue Team mission and SOC operations' }, moduleIds: ['P6'], activityIds: ['P6-1', 'P6-2', 'P6-3'] },
      { day: { en: 'Friday (final QCM)', fr: 'Vendredi (QCM final)' }, title: { en: 'Playbooks, Mini SOC capstone and final QCM' }, moduleIds: ['P7'], activityIds: ['P7-1', 'P7-5'] },
    ],
    exam: { questions: 40, minutes: 60, passMark: 10 },
  },
  {
    id: 'cdo-exec',
    code: 'EXEC',
    title: { en: 'Executive Certificate in Cybersecurity' },
    tagline: { en: 'Intensive 3-day program · Hands-on labs · Real-world attack simulations' },
    description: {
      en: 'This intensive three-day program trains cybersecurity professionals to design, operate and lead advanced cyber defense operations. Participants master Blue Team techniques, SOC operations, Zero Trust architecture and incident response through hands-on labs and real-world attack simulations.',
    },
    duration: { en: '3 days' },
    audience: { en: 'Working cybersecurity professionals and managers seeking advanced skills.' },
    prerequisites,
    outcomes: coreOutcomes,
    moduleIds: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'],
    schedule: [
      { day: { en: 'Day 1', fr: 'Jour 1' }, title: { en: 'Foundations, AI threats, network architecture and Zero Trust part 1' }, moduleIds: ['P1', 'P2', 'P4', 'P5'], activityIds: ['cdo-exec.P1-1', 'cdo-exec.P4-1', 'cdo-exec.P4-2'] },
      { day: { en: 'Day 2', fr: 'Jour 2' }, title: { en: 'Zero Trust part 2, OT risk, Blue Team mission and SOC operations' }, moduleIds: ['P5', 'P3', 'P6'], activityIds: ['cdo-exec.P5-2', 'cdo-exec.P6-2'] },
      { day: { en: 'Day 3', fr: 'Jour 3' }, title: { en: 'SOC tools, playbooks and building a Mini SOC' }, moduleIds: ['P7'], activityIds: ['cdo-exec.P7-1', 'cdo-exec.P7-3'] },
    ],
    exam: { questions: 20, minutes: 30, passMark: 10 },
  },
  fundCourse,
];

export const cdoModules: Module[] = [
  {
    id: 'P1', number: 1, slides: 61,
    title: { en: 'Cyber Security Foundations & MITRE ATT&CK', fr: 'Fondamentaux de la cybersécurité et MITRE ATT&CK' },
    summary: { en: 'The defender’s mindset: CIA and its forgotten pillars, risk, the Kill Chain and OODA loop, vulnerability categories and CVSS, and MITRE ATT&CK v20 as the common language of detection.' },
    objectives: [
      { en: 'Explain the CIA triad and the pillars beyond it: authentication, authorization, accountability, non-repudiation, privacy.' },
      { en: 'Move from a prevention mindset to “assume breach”: detect and respond.' },
      { en: 'Read the Enterprise ATT&CK v20 matrix: 15 tactics, techniques and sub-techniques.' },
      { en: 'Use ATT&CK Navigator to show detection coverage and prioritise gaps.' },
    ],
    topics: [{ en: 'CIA triad and OODA loop' }, { en: 'Cyber Kill Chain and risk' }, { en: 'Vulnerability categories and CVSS' }, { en: 'MITRE ATT&CK Enterprise v20' }, { en: 'Real-world attacks 2025–2026' }],
    activityIds: ['P1-1'],
    content: p1Content,
  },
  {
    id: 'P2', number: 2, slides: 27,
    title: { en: 'AI & ML in Cybersecurity', fr: 'IA et apprentissage automatique en cybersécurité' },
    summary: { en: 'How attackers use AI, how AI systems themselves are attacked, and where machine learning really helps the SOC.' },
    objectives: [
      { en: 'Explain how attackers use AI for phishing, deepfakes and intrusion.' },
      { en: 'Describe the main attacks on AI systems: evasion, poisoning, model theft, prompt injection.' },
      { en: 'Use MITRE ATLAS and the OWASP Top 10 for LLM to reason about AI risk.' },
      { en: 'Explain how ML helps defenders: anomaly detection, UEBA, AI-powered SOAR.' },
      { en: 'Recognise the limits of AI in the SOC and govern its use.' },
    ],
    topics: [{ en: 'AI-enabled phishing and deepfakes' }, { en: 'Evasion, poisoning and prompt injection' }, { en: 'MITRE ATLAS and OWASP LLM Top 10' }, { en: 'Anomaly detection and UEBA' }, { en: 'AI-powered SOAR and SOC copilots' }],
    activityIds: ['P2-1'],
    content: p2Content,
  },
  {
    id: 'P3', number: 3, slides: 39,
    title: { en: 'IoT/OT & Critical Infrastructure Security', fr: 'Sécurité IoT/OT et des infrastructures critiques' },
    summary: { en: 'Why OT changes the defender’s priorities, how Modbus and DNP3 are abused, and how to defend the process, not only the computers.' },
    objectives: [
      { en: 'Explain how OT differs from IT and why it changes your priorities.' },
      { en: 'Describe the Purdue model and the main ICS components (PLC, RTU, HMI, SCADA).' },
      { en: 'Show why Modbus and DNP3 can be abused, and read an attack in a pcap.' },
      { en: 'Map OT attacks to MITRE ATT&CK for ICS.' },
      { en: 'Apply OT defenses: segmentation, IEC 62443 zones, monitoring, safe incident response.' },
    ],
    topics: [{ en: 'IT vs OT and the Purdue model' }, { en: 'Modbus and DNP3 attacks' }, { en: 'ATT&CK for ICS v20' }, { en: 'IEC 62443 zones and conduits' }, { en: 'Stuxnet, Ukraine 2015, TRITON, Colonial Pipeline, FrostyGoop' }],
    activityIds: ['P3-1'],
    content: p3Content,
  },
  {
    id: 'P4', number: 4, slides: 36,
    title: { en: 'Defensible Network Architecture', fr: 'Architecture réseau défendable' },
    summary: { en: 'Assume the attacker gets in, then make lateral movement hard, visible and quickly contained: segmentation, visibility and containment.' },
    objectives: [
      { en: 'Explain why a defensible network beats an “impenetrable” perimeter.' },
      { en: 'Design zones (External, DMZ, Trusted, Restricted, Management, Audit) and the rules between them.' },
      { en: 'Choose the log sources that give visibility: firewall, DNS, DHCP, NetFlow, packet capture.' },
      { en: 'Design for fast containment with EDR, firewall and identity actions.' },
    ],
    topics: [{ en: 'Legacy perimeter vs defense in depth' }, { en: 'Zones, visibility and containment' }, { en: 'Micro-segmentation' }, { en: 'Cloud network controls' }, { en: 'Maturity model' }],
    activityIds: ['P4-1', 'P4-2'],
    content: p4Content,
  },
  {
    id: 'P5', number: 5, slides: 41,
    title: { en: 'Zero Trust Architecture & IAM', fr: 'Architecture Zero Trust et IAM' },
    summary: { en: 'Never trust, always verify: NIST SP 800-207, the CISA pillars, deployment models, IAM, MFA and SSO, and a hands-on ZTNA lab with OpenZiti.' },
    objectives: [
      { en: 'Explain Zero Trust and the core components of NIST SP 800-207 (Policy Engine, Administrator, Enforcement Point).' },
      { en: 'Apply the five CISA pillars: identity, devices, networks, applications and workloads, data.' },
      { en: 'Compare deployment models and explain why a VPN is not enough.' },
      { en: 'Plan a Zero Trust migration in phases.' },
      { en: 'Deploy ZTNA with OpenZiti and prove that a service is invisible until authenticated.' },
    ],
    topics: [{ en: 'NIST SP 800-207 and CISA five pillars' }, { en: 'Deployment models and ZT vs VPN' }, { en: 'Threats to Zero Trust' }, { en: 'Maturity roadmap and BeyondCorp' }, { en: 'IAM, AAA, MFA and SSO' }],
    activityIds: ['P5-1', 'P5-2'],
    content: p5Content,
  },
  {
    id: 'P6', number: 6, slides: 116,
    title: { en: 'Blue Team & SOC Operations', fr: 'Blue Team et opérations SOC' },
    summary: { en: 'The Blue Team mission, incident response with NIST SP 800-61r3, SOC design and tiers, and the SOC toolset: SIEM, EDR/XDR/NDR, threat intelligence, hunting, SOAR and forensics.' },
    objectives: [
      { en: 'Describe the Blue Team mission and the incident response lifecycle (NIST SP 800-61r3).' },
      { en: 'Design a SOC: models, the eight component categories, tiers, processes and metrics.' },
      { en: 'Triage alerts as a Tier 1 analyst and decide when to escalate.' },
      { en: 'Run an incident investigation from evidence to report.' },
    ],
    topics: [{ en: 'Blue, Red and Purple teams' }, { en: 'SOC design and maturity' }, { en: 'SIEM, IDS and threat intelligence' }, { en: 'Threat hunting, SOAR and XDR' }, { en: 'Digital forensics and honeypots' }],
    activityIds: ['P6-1', 'P6-2', 'P6-3'],
    content: p6Content,
  },
  {
    id: 'P7', number: 7, slides: 18,
    title: { en: 'Playbooks & Real Threat Scenarios', fr: 'Playbooks et scénarios de menaces réels' },
    summary: { en: 'Write SOC playbooks, work through four real threat scenarios, and build a Mini SOC with open-source tools.' },
    objectives: [
      { en: 'Write playbooks for phishing, ransomware and credential theft.' },
      { en: 'Detect and respond to phishing, ransomware, pass-the-hash and insider exfiltration.' },
      { en: 'Build a Mini SOC with Wazuh, DFIR-IRIS, Suricata, MISP, Shuffle and OpenCTI, then attack it with Kali.' },
    ],
    topics: [{ en: 'Playbook workshop' }, { en: 'Phishing, ransomware, pass-the-hash, insider' }, { en: 'Next-generation SOC' }, { en: 'Mini SOC capstone (LAB3)' }],
    activityIds: ['P7-1', 'P7-3', 'P7-4', 'P7-5'],
    content: p7Content,
  },
];

/** The Parts (modules) of the course space in use (see lib/space.ts). Filled in place when the course changes. */
export const modules: Module[] = [...cdoModules];

export const courseById = (id: string) => courses.find((c) => c.id === id);
/** Course space: the CDO 5-day course is the original space 'cdo' (its records keep their ids). Every other course,
 *  the 3-day executive certificate included, is its own space (space id = course id), with its own participants'
 *  records, grades, exams and settings, even when it reuses the CDO content. */
export const spaceOf = (courseId: string) => (courseId === 'cdo-5day' ? 'cdo' : courseId);
/** Courses a participant is enrolled in (users/{uid}.courses). No list means the CDO 5-day course (accounts approved before enrolment existed). */
export const enrolledCourses = (ids?: string[] | null) => (ids && ids.length ? courses.filter((c) => ids.includes(c.id)) : courses.filter((c) => c.id === 'cdo-5day'));
/** Activity ids scheduled in the given courses. */
export const courseActivityIds = (cs: { schedule: { activityIds: string[] }[] }[]) => new Set(cs.flatMap((c) => c.schedule.flatMap((d) => d.activityIds)));
export const COURSE_SHORT: Record<string, { en: string; fr: string }> = { 'cdo-5day': { en: '5-day program', fr: 'Programme 5 jours' }, 'cdo-exec': { en: '3-day executive certificate', fr: 'Certificat exécutif 3 jours' }, fund: { en: 'Cybersecurity Fundamentals (2 days)', fr: 'Fondamentaux de la cybersécurité (2 jours)' } };
export const moduleById = (id: string) => modules.find((m) => m.id === id);
/** Short name of a course for lists and labels (built-in short names, otherwise the course title). */
export const courseLabel = (id: string): { en: string; fr?: string } => COURSE_SHORT[id] ?? courseById(id)?.title ?? { en: id };
/** Built-in courses (written in the platform code). Courses made in the course builder live in the database (courses/). */
export const BUILT_IN = ['cdo-5day', 'cdo-exec', 'fund'];
