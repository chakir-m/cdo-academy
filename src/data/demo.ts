import type { ActivityStatus, Correction, PaperQuestion, Participant } from './types';

// Demo data only. In production these come from Firestore, and corrections reach the browser
// only after the professor releases them. The demo exam uses the 10 Monday diagnostic
// questions, which are not graded, so no real exam answer is published here.

export const demoStatuses: Record<string, ActivityStatus> = {
  'P1-1': 'in-progress',
  'P2-1': 'available',
  'P3-1': 'available',
  'P4-1': 'available',
  'P4-2': 'available',
  'P5-1': 'corrected',
  'P5-2': 'available',
  'P6-1': 'available',
  'P6-2': 'available',
  'P6-3': 'available',
  'P7-1': 'available',
  'P7-2': 'available',
  'P7-3': 'available',
  'P7-4': 'available',
  'P7-5': 'available',
};

export const demoCohort = { id: '5day-2027-01', name: '5-Day Program · January 2027', courseId: 'cdo-5day' };

const mk = (id: string, name: string, org: string, p: number[], st: ActivityStatus[], exam?: number): Participant => ({
  id, name, email: `${id}@example.org`, organisation: org, active: true,
  progress: Object.fromEntries(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'].map((m, i) => [m, p[i] ?? 0])),
  statuses: Object.fromEntries(Object.keys(demoStatuses).map((a, i) => [a, st[i] ?? 'locked'])),
  examScore: exam,
});

// Fictional participants for the demo.
export const demoParticipants: Participant[] = [
  mk('p01', 'Salma Benali', 'Bank A', [100, 100, 40, 60, 30, 0, 0], ['completed', 'corrected', 'available', 'submitted', 'under-evaluation', 'in-progress', 'available']),
  mk('p02', 'Youssef Amrani', 'Utility B', [100, 100, 100, 50, 0, 0, 0], ['completed', 'corrected', 'submitted', 'submitted', 'available', 'available', 'available']),
  mk('p03', 'Nadia Chraibi', 'Telecom C', [100, 80, 60, 50, 20, 0, 0], ['completed', 'submitted', 'in-progress', 'submitted', 'available', 'in-progress', 'available']),
  mk('p04', 'Omar Tazi', 'Ministry D', [100, 100, 100, 100, 50, 0, 0], ['completed', 'corrected', 'submitted', 'submitted', 'under-evaluation', 'submitted', 'in-progress']),
  mk('p05', 'Imane El Idrissi', 'Bank A', [80, 40, 0, 0, 0, 0, 0], ['submitted', 'in-progress', 'available', 'available', 'available', 'available', 'available']),
  mk('p06', 'Karim Bennani', 'Industry E', [100, 100, 100, 100, 100, 20, 0], ['completed', 'corrected', 'submitted', 'submitted', 'under-evaluation', 'submitted', 'submitted']),
  mk('p07', 'Leila Ouazzani', 'Utility B', [100, 60, 40, 0, 0, 0, 0], ['completed', 'submitted', 'in-progress', 'available', 'available', 'available', 'available']),
  mk('p08', 'Mehdi Alaoui', 'Telecom C', [100, 100, 80, 50, 0, 0, 0], ['completed', 'corrected', 'submitted', 'in-progress', 'available', 'available', 'available']),
];

/** Submissions waiting for the professor (demo). */
export const demoQueue = [
  { participant: 'Youssef Amrani', activity: 'P3-1', at: '2027-01-12 11:42' },
  { participant: 'Omar Tazi', activity: 'P3-1', at: '2027-01-12 11:48' },
  { participant: 'Karim Bennani', activity: 'P4-2', at: '2027-01-12 16:05' },
  { participant: 'Salma Benali', activity: 'P4-2', at: '2027-01-12 16:20' },
  { participant: 'Omar Tazi', activity: 'P5-1', at: '2027-01-13 10:31' },
];

/** Monday diagnostic paper as the participant receives it: no answers. */
export const diagnosticPaper: PaperQuestion[] = [
  { id: 'P1-01', part: 1, stem: { en: 'Ransomware encrypts the file server and the business cannot work for two days. Which property of the CIA triad is mainly affected?' }, options: [{ en: 'Confidentiality' }, { en: 'Availability' }, { en: 'Non-repudiation' }, { en: 'Authentication' }] },
  { id: 'P1-02', part: 1, stem: { en: 'In the Defender’s Compass (risk management), an unpatched public web server is an example of:' }, options: [{ en: 'A vulnerability' }, { en: 'A threat' }, { en: 'An impact' }, { en: 'A compensating control' }] },
  { id: 'P1-15', part: 1, stem: { en: 'Which system gives a vulnerability a severity score from 0 to 10?' }, options: [{ en: 'CWE' }, { en: 'CVE' }, { en: 'CISA KEV' }, { en: 'CVSS' }] },
  { id: 'P2-01', part: 2, stem: { en: 'A model is trained on emails already labelled “spam” or “not spam”. This is:' }, options: [{ en: 'Unsupervised learning' }, { en: 'Reinforcement learning' }, { en: 'Supervised learning' }, { en: 'Generative AI' }] },
  { id: 'P3-01', part: 3, stem: { en: 'Compared with IT, how are security priorities usually ordered in OT?' }, options: [{ en: 'Confidentiality first, then integrity, then availability' }, { en: 'Availability and safety first, then integrity, then confidentiality' }, { en: 'Integrity first, then confidentiality, then safety' }, { en: 'All three are equal, as in IT' }] },
  { id: 'P4-03', part: 4, stem: { en: 'What is the main weakness of a flat network behind a single perimeter firewall?' }, options: [{ en: 'It blocks too much legitimate internet traffic' }, { en: 'It needs too many firewall rules' }, { en: 'Once inside, an attacker can reach almost everything and move laterally unseen' }, { en: 'It cannot host web servers' }] },
  { id: 'P5-09', part: 5, stem: { en: 'In AAA, which function answers the question “What have you done?”' }, options: [{ en: 'Authentication' }, { en: 'Authorization' }, { en: 'Administration' }, { en: 'Accounting' }] },
  { id: 'P5-10', part: 5, stem: { en: 'Which login is true multi-factor authentication?' }, options: [{ en: 'A password plus a code from an authenticator app' }, { en: 'A password plus a security question' }, { en: 'A password plus a PIN' }, { en: 'Two different passwords' }] },
  { id: 'P6-04', part: 6, stem: { en: 'What does Mean Time to Detect (MTTD) measure?' }, options: [{ en: 'The time from discovery to containment' }, { en: 'The time to close a ticket' }, { en: 'The time a patch takes to install' }, { en: 'The time from compromise to discovery' }] },
  { id: 'P6-18', part: 6, stem: { en: 'Why are honeypots and canary tokens valued by SOCs?' }, options: [{ en: 'They replace the need for EDR' }, { en: 'They block all attacks automatically' }, { en: 'Almost any interaction with them is malicious, so they produce very few false positives' }, { en: 'They improve network speed' }] },
];

/** Released correction for the demo diagnostic (in production: read from `results` after release). */
export const diagnosticCorrection: Correction[] = [
  { id: 'P1-01', correct: 1, why: { en: 'Data still exists but cannot be used: availability. Exfiltration before encryption would also hit confidentiality.' }, ref: 'P1 slide 9' },
  { id: 'P1-02', correct: 0, why: { en: 'Threat = who wants to hurt us; vulnerability = a weakness we have; impact = what happens if it is exploited.' }, ref: 'P1 slide 13' },
  { id: 'P1-15', correct: 3, why: { en: 'CVE identifies, CWE classifies the weakness type, KEV lists vulnerabilities known to be exploited, CVSS scores severity.' }, ref: 'P1 slides 51–52' },
  { id: 'P2-01', correct: 2, why: { en: 'Supervised learning learns from labelled examples.' }, ref: 'P2 slide 3' },
  { id: 'P3-01', correct: 1, why: { en: 'You never “just reboot” a plant: stopping the process can be dangerous and costly.' }, ref: 'P3 slides 5, 37' },
  { id: 'P4-03', correct: 2, why: { en: 'The legacy model trusts everything inside the perimeter.' }, ref: 'P4 slides 7–14' },
  { id: 'P5-09', correct: 3, why: { en: 'Authentication = who are you; Authorization = what may you do; Accounting = what you did.' }, ref: 'P5 slide 32' },
  { id: 'P5-10', correct: 0, why: { en: 'MFA needs factors of different types: something you know, have or are.' }, ref: 'P5 slide 35' },
  { id: 'P6-04', correct: 3, why: { en: 'MTTR measures discovery to containment.' }, ref: 'P6 slides 13, 44' },
  { id: 'P6-18', correct: 2, why: { en: 'A fake passwords.xlsx that someone opens is a high-confidence alert.' }, ref: 'P6 slide 108' },
];

/** Question bank summary per Part (counts only; the bank itself stays private). */
export const bankSummary = [
  { part: 1, total: 24, core: 19, deep: 5 },
  { part: 2, total: 20, core: 17, deep: 3 },
  { part: 3, total: 22, core: 17, deep: 5 },
  { part: 4, total: 20, core: 16, deep: 4 },
  { part: 5, total: 22, core: 16, deep: 6 },
  { part: 6, total: 30, core: 25, deep: 5 },
  { part: 7, total: 21, core: 15, deep: 6 },
];

export const demoCertificate = { number: 'CDO-2027-0142', holder: 'Salma Benali', course: 'cdo-5day', date: '2027-01-16', grade: 15.5 };
