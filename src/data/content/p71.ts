import type { Block, L10n, Question } from '../types';
import { p72Content } from './p72';

// Online version of P7-1-SOC_Workshop_Student_Workbook_20261125.01 (3 playbooks, same 7-section template).
const b = (en: string, fr: string): L10n => ({ en, fr });
const q = (x: Question): Block => ({ type: 'question', q: x });

const actionTable = (id: string, prompt: L10n): Block => q({ id, kind: 'table', prompt, columns: [b('#', 'N°'), b('Action', 'Action'), b('Owner', 'Responsable'), b('Done / notes', 'Fait / notes')], rows: 4, rowLabels: ['1', '2', '3', '4'] });
const consider = (items: L10n[]): Block => ({ type: 'list', items });

type PB = { n: string; id: string; mitre: string; tactic: L10n; sev: L10n; title: L10n; scenario: L10n; triage: L10n[] };

// The alert examples for each playbook, in the annex at the end of this workbook (was P7-2, merged 2026-12-11).
const ALERTS: Record<string, [string, string][]> = {
  '01': [['Email gateway', 'Passerelle e-mail'], ['EDR process tree', 'Arbre des processus EDR'], ['SIEM correlation rule', 'Règle de corrélation SIEM']],
  '02': [['SIEM file activity monitor', 'Surveillance des fichiers SIEM'], ['Shadow copy deletion (pre-encryption stage)', 'Suppression des clichés instantanés (avant chiffrement)'], ['Lateral spread via SMB', 'Propagation latérale via SMB']],
  '03': [['LSASS memory access (credential theft)', 'Accès à la mémoire de LSASS (vol d’identifiants)'], ['Anomalous Type 3 logons (PtH in action)', 'Connexions de type 3 anormales (PtH en action)'], ['SIEM correlation (dump + lateral = PtH campaign)', 'Corrélation SIEM (vol + latéral = campagne PtH)']],
};
const ref = (n: string): Block => ({ type: 'callout', tone: 'checkpoint', title: b('Alerts to use for this playbook', 'Alertes à utiliser pour ce playbook'), text: {
  en: `Work from the 3 alerts of Playbook ${n} in the [Annex · alert reference](/course/cdo-5day/activity/P7-1?s=alerts-${n}) at the end of this page: ${ALERTS[n].map(([en], i) => `Alert ${i + 1} · ${en}`).join('; ')}. Quote their fields (host, user, rule, time) in your trigger, triage and investigation answers.`,
  fr: `Appuyez-vous sur les 3 alertes du Playbook ${n} dans l’[Annexe · référentiel des alertes](/course/cdo-5day/activity/P7-1?s=alerts-${n}) en fin de page : ${ALERTS[n].map(([, fr], i) => `Alerte ${i + 1} · ${fr}`).join(' ; ')}. Citez leurs champs (hôte, utilisateur, règle, heure) dans vos réponses de déclencheur, de tri et d’investigation.`,
} });

const playbook = (p: PB): Block[] => {
  const k = `p71-${p.n}`;
  return [
    { type: 'h2', id: `pb-${p.n}`, text: p.title },
    { type: 'table', head: [b('Playbook ID', 'ID du playbook'), b('MITRE ATT&CK ID', 'ID MITRE ATT&CK'), b('Tactic', 'Tactique'), b('Severity', 'Gravité'), b('Revision', 'Révision')], rows: [[p.id, p.mitre, p.tactic, p.sev, b('v1.0 · Workshop', 'v1.0 · Atelier')]] },
    { type: 'callout', tone: 'warning', title: b('Scenario', 'Scénario'), text: p.scenario },
    ref(p.n),
    { type: 'step', n: '1', title: b('Trigger', 'Déclencheur'), blocks: [
      { type: 'p', text: b('Describe the alert or condition that would trigger this playbook. Reference the MITRE technique and the detection source (EDR, SIEM, email gateway, etc.).', 'Décrivez l’alerte ou la condition qui déclencherait ce playbook. Citez la technique MITRE et la source de détection (EDR, SIEM, passerelle e-mail, etc.).') },
      q({ id: `${k}-trig-alert`, kind: 'long', prompt: b('Alert / condition', 'Alerte / condition') }),
      q({ id: `${k}-trig-tech`, kind: 'short', prompt: b('Primary MITRE technique', 'Technique MITRE principale') }),
      q({ id: `${k}-trig-sub`, kind: 'short', prompt: b('Related sub-techniques', 'Sous-techniques associées') }),
      q({ id: `${k}-trig-src`, kind: 'short', prompt: b('Detection source', 'Source de détection') }),
    ] },
    { type: 'step', n: '2', title: b('Triage questions', 'Questions de tri'), blocks: [
      { type: 'p', text: b('Your answer, or what to look for.', 'Votre réponse, ou ce qu’il faut rechercher.') },
      ...p.triage.map((t, i) => q({ id: `${k}-tri-${i + 1}`, kind: 'long', prompt: { en: `Q${i + 1}. ${t.en}`, fr: `Q${i + 1}. ${t.fr}` } })),
    ] },
    { type: 'step', n: '3', title: b('Containment', 'Confinement'), blocks: [
      { type: 'p', text: b('What would you do first to stop the threat from spreading?', 'Que feriez-vous en premier pour empêcher la menace de se propager ?') },
      actionTable(`${k}-cont`, b('Containment actions', 'Actions de confinement')),
    ] },
    { type: 'step', n: '4', title: b('Investigation', 'Investigation'), blocks: [
      { type: 'p', text: b('Write at least 4 log queries or investigation steps. For each, specify:', 'Rédigez au moins 4 requêtes de journaux ou étapes d’investigation. Pour chacune, précisez :') },
      consider([b('Data source (e.g. Sysmon, Windows EventLog, Firewall, Email Gateway, EDR)', 'La source de données (par ex. Sysmon, Windows EventLog, pare-feu, passerelle e-mail, EDR)'), b('Query or command to run', 'La requête ou la commande à lancer'), b('What evidence you are looking for', 'La preuve recherchée')]),
      q({ id: `${k}-inv`, kind: 'table', prompt: b('Investigation steps', 'Étapes d’investigation'), columns: [b('#', 'N°'), b('Source', 'Source'), b('Query / command', 'Requête / commande'), b('Evidence looked for', 'Preuve recherchée')], rows: 4, rowLabels: ['1', '2', '3', '4'] }),
    ] },
    { type: 'step', n: '5', title: b('Eradication', 'Éradication'), blocks: [
      { type: 'p', text: b('List all steps to fully remove the threat. Consider:', 'Listez toutes les étapes pour éliminer complètement la menace. Pensez à :') },
      consider([b('Malware removal and quarantine', 'La suppression et la mise en quarantaine du malware'), b('Persistence mechanism removal (scheduled tasks, registry, services, WMI)', 'La suppression des mécanismes de persistance (tâches planifiées, registre, services, WMI)'), b('Compromised account remediation', 'La remédiation des comptes compromis'), b('Patching the exploited vulnerability', 'La correction de la vulnérabilité exploitée')]),
      actionTable(`${k}-erad`, b('Eradication actions', 'Actions d’éradication')),
    ] },
    { type: 'step', n: '6', title: b('Recovery', 'Rétablissement'), blocks: [
      { type: 'p', text: b('Describe how to restore normal operations. Consider:', 'Décrivez comment rétablir le fonctionnement normal. Pensez à :') },
      consider([b('Reimaging vs. remediation: when do you reimage?', 'Réinstallation ou remédiation : quand réinstaller ?'), b('Backup validation before restore', 'La validation des sauvegardes avant restauration'), b('User account re-enablement process', 'Le processus de réactivation des comptes'), b('Monitoring after recovery', 'La surveillance après rétablissement'), b('Communication to the business', 'La communication vers les métiers')]),
      actionTable(`${k}-rec`, b('Recovery actions', 'Actions de rétablissement')),
    ] },
    { type: 'step', n: '7', title: b('Post-incident', 'Après l’incident'), blocks: [
      { type: 'p', text: b('Document the lessons learned and improvements. Consider:', 'Documentez les enseignements et les améliorations. Pensez à :') },
      consider([b('What detection gaps allowed this to happen?', 'Quelles lacunes de détection ont permis cela ?'), b('What new SIEM rules or EDR policies should be created?', 'Quelles nouvelles règles SIEM ou politiques EDR créer ?'), b('What training or process improvements are needed?', 'Quelles formations ou améliorations de processus sont nécessaires ?'), b('What regulatory notifications may be required?', 'Quelles notifications réglementaires peuvent être exigées ?'), b('How should this playbook be updated?', 'Comment mettre à jour ce playbook ?')]),
      actionTable(`${k}-post`, b('Post-incident actions', 'Actions après l’incident')),
    ] },
  ];
};

export const p71Content: Block[] = [
  { type: 'h2', id: 'overview', text: b('Workshop overview', 'Présentation de l’atelier') },
  { type: 'p', text: b('Creating incident response playbooks using the MITRE ATT&CK framework.', 'Créer des playbooks de réponse aux incidents avec le référentiel MITRE ATT&CK.') },
  { type: 'table', head: [b('Item', 'Élément'), b('Details', 'Détails')], rows: [
    [b('Workshop level', 'Niveau'), b('Intermediate · SOC Tier 1 / Tier 2', 'Intermédiaire · SOC niveaux 1 / 2')],
    [b('Framework', 'Référentiel'), 'MITRE ATT&CK v20'],
    [b('Playbooks covered', 'Playbooks traités'), b('3 (Phishing, Ransomware, Lateral Movement)', '3 (phishing, rançongiciel, mouvement latéral)')],
    [b('Estimated duration', 'Durée estimée'), b('1–2 hours (self-paced or instructor-led)', '1–2 heures (en autonomie ou avec l’instructeur)')],
  ] },
  { type: 'h3', text: b('What you will learn', 'Ce que vous allez apprendre') },
  { type: 'list', items: [
    b('Understand the anatomy of a SOC incident response playbook', 'Comprendre l’anatomie d’un playbook de réponse aux incidents SOC'),
    b('Map real-world alerts to MITRE ATT&CK tactics, techniques and sub-techniques', 'Relier des alertes réelles aux tactiques, techniques et sous-techniques MITRE ATT&CK'),
    b('Write clear triage questions that distinguish true positives from false positives', 'Rédiger des questions de tri claires qui distinguent vrais et faux positifs'),
    b('Design practical containment and eradication steps with ownership assignments', 'Concevoir des étapes concrètes de confinement et d’éradication, avec des responsables'),
    b('Build log queries to drive evidence collection during investigation', 'Construire des requêtes de journaux pour guider la collecte de preuves'),
    b('Document recovery procedures and post-incident improvement tasks', 'Documenter les procédures de rétablissement et les améliorations après incident'),
  ] },
  { type: 'h3', text: b('The 7-section playbook template', 'Le modèle de playbook en 7 sections') },
  { type: 'table', head: [b('#', 'N°'), b('Section', 'Section'), b('Purpose', 'Rôle')], rows: [
    ['1', b('Trigger', 'Déclencheur'), b('The alert or condition that activates this playbook: defines scope.', 'L’alerte ou la condition qui active ce playbook : définit le périmètre.')],
    ['2', b('Triage questions', 'Questions de tri'), b('5 structured questions to qualify the incident (real? asset? user? timeline? impact?).', '5 questions structurées pour qualifier l’incident (réel ? actif ? utilisateur ? chronologie ? impact ?).')],
    ['3', b('Containment', 'Confinement'), b('Immediate actions to stop the threat from spreading: isolation, blocking, locking.', 'Actions immédiates pour stopper la propagation : isolement, blocage, verrouillage.')],
    ['4', b('Investigation', 'Investigation'), b('Log sources, queries, evidence collection, timeline reconstruction.', 'Sources de journaux, requêtes, collecte de preuves, reconstitution de la chronologie.')],
    ['5', b('Eradication', 'Éradication'), b('Remove the threat: malware, persistence mechanisms, compromised accounts.', 'Éliminer la menace : malware, mécanismes de persistance, comptes compromis.')],
    ['6', b('Recovery', 'Rétablissement'), b('Restore normal operations safely: validation, monitoring, communication.', 'Rétablir le fonctionnement normal en sécurité : validation, surveillance, communication.')],
    ['7', b('Post-incident', 'Après l’incident'), b('Lessons learned, detection tuning, playbook updates, stakeholder reporting.', 'Enseignements, ajustement des détections, mise à jour des playbooks, reporting aux parties prenantes.')],
  ] },
  { type: 'callout', tone: 'tip', title: b('Before you begin', 'Avant de commencer'), text: b('Read each playbook scenario carefully before filling in the sections. Use the MITRE ATT&CK Navigator (https://attack.mitre.org/) to validate technique IDs. Log queries can be written for any SIEM (Wazuh, Splunk, Microsoft Sentinel, Elastic, QRadar). Focus on practical, actionable steps, not theory: write as if the alert is firing RIGHT NOW. You have access to the alert reference logs (SIEM, EDR, firewall, AD/LDAP, email gateway) in the [Annex · alert reference](/course/cdo-5day/activity/P7-1?s=alerts) at the end of this page: open it in a second tab if you want it next to the playbooks. Each playbook below tells you which of its alerts to use.', 'Lisez attentivement chaque scénario avant de remplir les sections. Utilisez le MITRE ATT&CK Navigator (https://attack.mitre.org/) pour valider les identifiants de techniques. Les requêtes peuvent être écrites pour n’importe quel SIEM (Wazuh, Splunk, Microsoft Sentinel, Elastic, QRadar). Restez concret et opérationnel, pas théorique : écrivez comme si l’alerte se déclenchait MAINTENANT. Vous disposez des journaux de référence (SIEM, EDR, pare-feu, AD/LDAP, passerelle e-mail) dans l’[Annexe · référentiel des alertes](/course/cdo-5day/activity/P7-1?s=alerts) en fin de page : ouvrez-la dans un second onglet si vous voulez l’avoir à côté des playbooks. Chaque playbook ci-dessous indique lesquelles de ses alertes utiliser.') },

  { type: 'h2', id: 'reference', text: b('Quick reference · MITRE ATT&CK and key Windows event IDs', 'Référence rapide · MITRE ATT&CK et principaux Event ID Windows') },
  { type: 'h3', text: b('MITRE ATT&CK techniques referenced in this workshop', 'Techniques MITRE ATT&CK utilisées dans l’atelier') },
  { type: 'table', head: [b('Technique ID', 'ID de technique'), b('Name', 'Nom'), b('Description', 'Description')], rows: [
    ['T1566.001', 'Spear Phishing Attachment', b('Attackers send targeted email with malicious attachment (macro, exploit doc)', 'L’attaquant envoie un e-mail ciblé avec une pièce jointe malveillante (macro, document piégé)')],
    ['T1204.002', 'User Execution: Malicious File', b('User opens malicious attachment enabling payload execution', 'L’utilisateur ouvre la pièce jointe, ce qui permet l’exécution de la charge')],
    ['T1059.001', 'PowerShell', b('Execution of commands via Windows PowerShell, often used post-phishing', 'Exécution de commandes via PowerShell, fréquente après un phishing')],
    ['T1547.001', 'Registry Run Keys / Startup Folder', b('Persistence via HKCU/HKLM Run keys or Startup folder', 'Persistance via les clés Run HKCU/HKLM ou le dossier Démarrage')],
    ['T1486', 'Data Encrypted for Impact', b('Ransomware: encrypt files to disrupt operations and demand ransom', 'Rançongiciel : chiffrer les fichiers pour perturber l’activité et exiger une rançon')],
    ['T1490', 'Inhibit System Recovery', b('Deletes shadow copies / disables recovery tools to prevent restoration', 'Supprime les clichés instantanés / désactive les outils de récupération pour empêcher la restauration')],
    ['T1003.001', 'LSASS Memory', b('Credential dumping from lsass.exe memory (Mimikatz, ProcDump)', 'Vol d’identifiants dans la mémoire de lsass.exe (Mimikatz, ProcDump)')],
    ['T1550.002', 'Pass the Hash', b('Lateral movement using captured NTLM password hash without cracking', 'Mouvement latéral avec une empreinte NTLM capturée, sans la casser')],
    ['T1021.002', 'SMB/Windows Admin Shares', b('Remote execution via SMB using admin shares (C$, ADMIN$)', 'Exécution à distance via SMB et les partages d’administration (C$, ADMIN$)')],
    ['T1078.002', 'Valid Accounts: Domain Accounts', b('Use of legitimate domain credentials to avoid detection', 'Utilisation d’identifiants de domaine légitimes pour échapper à la détection')],
  ] },
  { type: 'h3', text: b('Key Windows security event IDs', 'Principaux Event ID de sécurité Windows') },
  { type: 'table', head: [b('Event ID', 'Event ID'), b('Event name', 'Nom de l’événement'), b('Why it matters for IR', 'Pourquoi c’est important en réponse aux incidents')], rows: [
    ['4624', 'Logon Success', b('Logon Type 3 = network logon; anomalous source = lateral movement indicator', 'Logon Type 3 = connexion réseau ; source anormale = indicateur de mouvement latéral')],
    ['4625', 'Logon Failure', b('Brute force / password spray detection: look for high-volume failures', 'Détection de force brute / pulvérisation : chercher les échecs en grand nombre')],
    ['4648', 'Logon with Explicit Credentials', b('Indicates use of alternate credentials: key PtH / PtT indicator', 'Indique l’usage d’autres identifiants : indicateur clé de PtH / PtT')],
    ['4688', 'Process Created', b('Tracks all process executions: required for malware and LOLBin detection', 'Trace toutes les exécutions de processus : indispensable pour détecter malwares et LOLBins')],
    ['4698', 'Scheduled Task Created', b('Persistence mechanism: attacker-created tasks common in APT/ransomware', 'Mécanisme de persistance : tâches créées par l’attaquant, fréquentes en APT/rançongiciel')],
    ['4720', 'User Account Created', b('Backdoor account creation: monitor closely during IR', 'Création de compte dérobé : à surveiller de près pendant la réponse')],
    ['4768 / 4769', 'Kerberos TGT/TGS Request', b('Golden/Silver Ticket attacks: anomalous Kerberos for non-existent users', 'Attaques Golden/Silver Ticket : Kerberos anormal pour des utilisateurs inexistants')],
    ['5140 / 5145', 'Network Share Accessed', b('Lateral movement and data staging via SMB shares', 'Mouvement latéral et préparation de données via les partages SMB')],
    ['7045', 'New Service Installed', b('Persistence and lateral execution: attackers register malicious services', 'Persistance et exécution latérale : l’attaquant enregistre des services malveillants')],
  ] },

  ...playbook({ n: '01', id: 'PB-01', mitre: 'T1566.001', tactic: b('Initial Access', 'Accès initial'), sev: b('HIGH', 'ÉLEVÉE'),
    title: b('Playbook 01 · Spear phishing with malicious attachment', 'Playbook 01 · Spear phishing avec pièce jointe malveillante'),
    scenario: b('Your email gateway SIEM alert fires: a user in the Finance department has opened a macro-enabled Excel attachment (.xlsm) received from an external sender impersonating your CEO. The EDR reports that Excel spawned a child process (cmd.exe → PowerShell). No sandbox detonation result is available yet.', 'L’alerte SIEM de votre passerelle e-mail se déclenche : un utilisateur du service finance a ouvert une pièce jointe Excel avec macros (.xlsm) reçue d’un expéditeur externe qui se fait passer pour votre directeur général. L’EDR signale qu’Excel a lancé un processus enfant (cmd.exe → PowerShell). Aucun résultat de bac à sable n’est encore disponible.'),
    triage: [
      b('Is it real? (True positive or false positive?)', 'Est-ce réel ? (Vrai ou faux positif ?)'),
      b('What asset is affected? (Hostname, IP, criticality)', 'Quel actif est touché ? (Nom d’hôte, IP, criticité)'),
      b('What user? (Role, privileges, AD group membership)', 'Quel utilisateur ? (Rôle, privilèges, groupes AD)'),
      b('What is the timeline? (First seen, lateral movement window)', 'Quelle chronologie ? (Première apparition, fenêtre de mouvement latéral)'),
      b('What is the business impact? (Data exposure, spread risk)', 'Quel impact métier ? (Exposition des données, risque de propagation)'),
    ] }),
  ...playbook({ n: '02', id: 'PB-02', mitre: 'T1486', tactic: b('Impact', 'Impact'), sev: b('CRITICAL', 'CRITIQUE'),
    title: b('Playbook 02 · Ransomware deployment (encrypted file extension)', 'Playbook 02 · Déploiement d’un rançongiciel (extension de fichiers chiffrés)'),
    scenario: b('3:17 AM: your SIEM fires a high-volume alert. A Windows file server (FS01) is generating thousands of file rename events per minute. File extensions are being changed to ‘.lckd’. Antivirus has not fired. Users on the night shift are reporting they cannot open any files. A ransom note ‘RESTORE_YOUR_FILES.txt’ is appearing in every directory.', '3 h 17 : votre SIEM lève une alerte massive. Un serveur de fichiers Windows (FS01) génère des milliers d’événements de renommage par minute. Les extensions deviennent ‘.lckd’. L’antivirus ne s’est pas déclenché. Les équipes de nuit signalent qu’elles ne peuvent plus ouvrir aucun fichier. Une demande de rançon ‘RESTORE_YOUR_FILES.txt’ apparaît dans chaque dossier.'),
    triage: [
      b('Is it real? Is this ransomware or a legitimate bulk file operation?', 'Est-ce réel ? Rançongiciel ou opération de fichiers légitime en masse ?'),
      b('What asset(s) are affected? How many hosts are impacted?', 'Quels actifs sont touchés ? Combien d’hôtes sont concernés ?'),
      b('What user / service account is executing the encryption?', 'Quel utilisateur ou compte de service exécute le chiffrement ?'),
      b('What is the infection timeline? When did initial access occur?', 'Quelle est la chronologie de l’infection ? Quand a eu lieu l’accès initial ?'),
      b('Is encryption still in progress? What is the blast radius?', 'Le chiffrement est-il toujours en cours ? Quel est le rayon d’impact ?'),
    ] }),
  ...playbook({ n: '03', id: 'PB-03', mitre: 'T1550.002', tactic: b('Lateral Movement', 'Mouvement latéral'), sev: b('HIGH', 'ÉLEVÉE'),
    title: b('Playbook 03 · Lateral movement via pass-the-hash (PtH)', 'Playbook 03 · Mouvement latéral par pass-the-hash (PtH)'),
    scenario: b('Your SIEM correlates two alerts within 90 seconds: (1) a Mimikatz-like lsass memory access alert on WORKSTATION-07 and (2) a Windows Security Event 4624 (Type 3 logon) from WORKSTATION-07 to three servers using the same admin account. That admin is currently on vacation and confirmed NOT logged in. No password change was made.', 'Votre SIEM corrèle deux alertes à 90 secondes d’intervalle : (1) un accès à la mémoire de lsass de type Mimikatz sur WORKSTATION-07 et (2) un événement de sécurité Windows 4624 (connexion de type 3) depuis WORKSTATION-07 vers trois serveurs avec le même compte administrateur. Cet administrateur est en congé et confirme qu’il n’est PAS connecté. Aucun changement de mot de passe n’a été fait.'),
    triage: [
      b('Is this a real credential theft or a legitimate admin tool / AV scan?', 'S’agit-il d’un vrai vol d’identifiants ou d’un outil d’administration / scan antivirus légitime ?'),
      b('What is the source host? What user was logged in at the time?', 'Quel est l’hôte source ? Quel utilisateur était connecté à ce moment ?'),
      b('Which admin account’s hash was stolen? What access does that account have?', 'L’empreinte de quel compte administrateur a été volée ? Quels accès a ce compte ?'),
      b('What is the lateral movement timeline? Which systems were accessed?', 'Quelle est la chronologie du mouvement latéral ? Quels systèmes ont été atteints ?'),
      b('What was the attacker’s objective? Data theft, persistence, or ransomware staging?', 'Quel était l’objectif de l’attaquant ? Vol de données, persistance ou préparation d’un rançongiciel ?'),
    ] }),
  ...p72Content,
];
