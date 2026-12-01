import type { Block, L10n } from '../types';

// Module page for P6, written from P6_Blue_Team_SOC_Operations_20261125.03.
const b = (en: string, fr: string): L10n => ({ en, fr });

export const p6Content: Block[] = [
  { type: 'h2', id: 'mission', text: b('The Blue Team mission', 'La mission de la Blue Team') },
  { type: 'p', text: b('The Red Team emulates an adversary to find weaknesses; the Blue Team defends; the Purple Team makes them work together. The Blue Team’s mission fits in six verbs:', 'La Red Team imite un adversaire pour trouver les faiblesses ; la Blue Team défend ; la Purple Team les fait travailler ensemble. La mission de la Blue Team tient en six verbes :') },
  { type: 'table', head: [b('Verb', 'Verbe'), b('What it means', 'Ce que cela signifie')], rows: [
    [b('Protect', 'Protéger'), b('Configure, patch, harden, segment.', 'Configurer, corriger, durcir, segmenter.')],
    [b('Detect', 'Détecter'), b('Find the intrusion (alerts, analytics).', 'Trouver l’intrusion (alertes, analyses).')],
    [b('Respond', 'Répondre'), b('Contain, eradicate, communicate.', 'Contenir, éradiquer, communiquer.')],
    [b('Recover', 'Rétablir'), b('Restore normal operations safely.', 'Rétablir le fonctionnement normal en sécurité.')],
    [b('Hunt', 'Chasser'), b('Proactively search for hidden adversaries.', 'Rechercher activement les adversaires cachés.')],
    [b('Improve', 'Améliorer'), b('Update controls, playbooks, training.', 'Mettre à jour les contrôles, les playbooks, la formation.')],
  ] },
  { type: 'p', text: b('Tier 1 asks “is this real?” (10–15 minutes per alert), Tier 2 asks “what happened and how do we stop it?” (hours to days), Tier 3 asks “how did we miss this, and how do we find the others?” (days to weeks). Tier 1 is not junior: it is the most critical job, because a bad Tier 1 closes a real incident.', 'Le niveau 1 se demande « est-ce réel ? » (10 à 15 minutes par alerte), le niveau 2 « que s’est-il passé et comment l’arrêter ? » (heures à jours), le niveau 3 « comment l’avons-nous raté, et comment trouver les autres ? » (jours à semaines). Le niveau 1 n’est pas un poste junior : c’est le plus critique, car un mauvais niveau 1 clôt un vrai incident.') },

  { type: 'h2', id: 'ir', text: b('Incident response with NIST SP 800-61r3', 'La réponse aux incidents avec la NIST SP 800-61r3') },
  { type: 'p', text: b('The classic lifecycle (SP 800-61r2) has four phases: Preparation; Detection and Analysis; Containment, Eradication and Recovery; Post-Incident Activity. Revision 3 (2025) places incident response inside the NIST CSF 2.0 functions:', 'Le cycle classique (SP 800-61r2) compte quatre phases : préparation ; détection et analyse ; confinement, éradication et rétablissement ; activités post-incident. La révision 3 (2025) place la réponse aux incidents dans les fonctions du NIST CSF 2.0 :') },
  { type: 'list', items: [
    b('Govern, Identify, Protect: preparation becomes ongoing risk management.', 'Gouverner, identifier, protéger : la préparation devient une gestion continue du risque.'),
    b('Detect: find and analyse incidents, where most SOC work lives.', 'Détecter : trouver et analyser les incidents, là où se fait l’essentiel du travail du SOC.'),
    b('Respond: contain, eradicate, coordinate, report.', 'Répondre : contenir, éradiquer, coordonner, rendre compte.'),
    b('Recover: restore services and confirm normal operations.', 'Rétablir : restaurer les services et confirmer le retour à la normale.'),
  ] },
  { type: 'callout', tone: 'tip', text: b('r3 retires the four-phase circle: incident response is part of everyday risk management, and lessons learned feed every CSF function, not only the last phase.', 'La r3 abandonne le cercle en quatre phases : la réponse aux incidents fait partie de la gestion quotidienne du risque, et les retours d’expérience alimentent toutes les fonctions du CSF, pas seulement la dernière phase.') },

  { type: 'h2', id: 'detection', text: b('Detection, triage and containment', 'Détection, tri et confinement') },
  { type: 'table', head: [b('Tier of detection', 'Type de détection'), b('Example', 'Exemple'), b('Action', 'Action')], rows: [
    [b('Signature', 'Signature'), b('“This file hash is malware.”', '« Ce hash de fichier est un malware. »'), b('Block', 'Bloquer')],
    [b('Anomaly', 'Anomalie'), b('“User logged in at 3 AM from Brazil.”', '« Connexion à 3 h du matin depuis le Brésil. »'), b('Alert', 'Alerter')],
    [b('Intel', 'Renseignement'), b('“This IP is a known C2 server.”', '« Cette IP est un serveur C2 connu. »'), b('Enrich', 'Enrichir')],
  ] },
  { type: 'p', text: b('A SIEM aggregates, normalizes and correlates logs; it is not a magic “find the hacker” button. For every alert, ask five questions: Is it real? What is the asset? Who is the user? What is the timeline? What is the impact if true?', 'Un SIEM agrège, normalise et corrèle les logs ; ce n’est pas un bouton magique « trouver le pirate ». Pour chaque alerte, posez cinq questions : Est-ce réel ? Quel est l’actif ? Qui est l’utilisateur ? Quelle est la chronologie ? Quel est l’impact si c’est vrai ?') },
  { type: 'p', text: b('Containment options, from least to most disruptive: disable the network port, isolate via EDR, reset the password or disable the account, block the IP or domain, and power off only as a last resort.', 'Options de confinement, de la moins à la plus perturbatrice : désactiver le port réseau, isoler via l’EDR, réinitialiser le mot de passe ou désactiver le compte, bloquer l’IP ou le domaine, et n’éteindre qu’en dernier recours.') },
  { type: 'callout', tone: 'warning', text: b('Contain first, but preserve evidence. Never power off a running compromised server if you can isolate it: memory holds the attacker’s commands, connections and possibly decryption keys. Isolate via EDR, capture RAM, then power off if needed.', 'Contenir d’abord, mais préserver les preuves. N’éteignez jamais un serveur compromis en marche si vous pouvez l’isoler : la mémoire contient les commandes de l’attaquant, ses connexions et peut-être des clés de déchiffrement. Isolez via l’EDR, capturez la RAM, puis éteignez si nécessaire.') },

  { type: 'h2', id: 'soc', text: b('What a SOC is and how it is organised', 'Ce qu’est un SOC et comment il s’organise') },
  { type: 'p', text: b('A SOC is a centralized function that continuously monitors, detects, analyzes and responds to security incidents, 24/7/365 when mature, to reduce MTTD and MTTR. Its lifecycle is continuous: Monitor, Detect, Triage, Investigate, Respond, Report, Improve, Hunt, then back to Monitor.', 'Un SOC est une fonction centralisée qui surveille, détecte, analyse et répond en continu aux incidents de sécurité, 24 h/24 et 365 jours par an quand il est mature, pour réduire le MTTD et le MTTR. Son cycle est continu : surveiller, détecter, trier, investiguer, répondre, rendre compte, améliorer, chasser, puis surveiller à nouveau.') },
  { type: 'table', head: [b('Model', 'Modèle'), b('Pros', 'Avantages'), b('Cons', 'Inconvénients')], rows: [
    [b('Fully internal', 'Entièrement interne'), b('Full control, deep domain knowledge', 'Contrôle total, connaissance fine du métier'), b('Expensive, hard to staff 24/7', 'Coûteux, difficile à staffer 24 h/24')],
    [b('Fully outsourced (MSSP)', 'Entièrement externalisé (MSSP)'), b('Lower cost, 24/7 coverage', 'Coût réduit, couverture 24 h/24'), b('Less context, slower escalation', 'Moins de contexte, escalade plus lente')],
    [b('Hybrid (co-managed)', 'Hybride (cogéré)'), b('Tier 1 outsourced, Tier 2/3 internal: best of both', 'Niveau 1 externalisé, niveaux 2/3 internes : le meilleur des deux'), b('Complex coordination', 'Coordination complexe')],
    [b('Virtual SOC', 'SOC virtuel'), b('Distributed team, flexible, lower overhead', 'Équipe distribuée, souple, moins de frais'), b('Communication challenges', 'Difficultés de communication')],
  ] },
  { type: 'p', text: b('A complete SOC needs all eight component categories: People, Processes, Technology, Facilities, Data, Intelligence, Governance and Continuous Improvement. Without processes you have chaos, without data you are blind, without governance you have no authority, and without improvement you stagnate.', 'Un SOC complet a besoin des huit catégories de composants : personnes, processus, technologie, locaux, données, renseignement, gouvernance et amélioration continue. Sans processus, c’est le chaos ; sans données, on est aveugle ; sans gouvernance, on n’a aucune autorité ; sans amélioration, on stagne.') },
  { type: 'p', text: b('Tier 1 analysts are 40–50% of the team, Tier 2 25–30%, plus Tier 3 hunters and forensic analysts and one SOC manager. A SOC charter defines the mission, scope and the legal authority to act, such as the right to isolate endpoints.', 'Les analystes de niveau 1 représentent 40 à 50 % de l’équipe, le niveau 2 25 à 30 %, plus les chasseurs et analystes forensiques de niveau 3 et un responsable du SOC. Une charte du SOC définit la mission, le périmètre et l’autorité légale pour agir, comme le droit d’isoler des postes.') },

  { type: 'h2', id: 'playbooks', text: b('Playbooks and escalation', 'Playbooks et escalade') },
  { type: 'p', text: b('A policy says what (high-level rules), a playbook says how (step-by-step response for one threat type), and a runbook gives the technical commands. Playbooks bring consistency across analysts and shifts, reduce decision fatigue and speed up MTTR.', 'Une politique dit quoi (règles générales), un playbook dit comment (réponse pas à pas pour un type de menace), et un runbook donne les commandes techniques. Les playbooks apportent la cohérence entre analystes et équipes, réduisent la fatigue décisionnelle et accélèrent le MTTR.') },
  { type: 'list', ordered: true, items: [
    b('Trigger: which alert or condition starts the playbook.', 'Déclencheur : quelle alerte ou condition lance le playbook.'),
    b('Triage questions: the five questions.', 'Questions de tri : les cinq questions.'),
    b('Containment: immediate actions to stop the bleed.', 'Confinement : actions immédiates pour arrêter l’hémorragie.'),
    b('Investigation: log queries, data sources, evidence.', 'Investigation : requêtes, sources de données, preuves.'),
    b('Eradication, recovery, then escalation and lessons learned.', 'Éradication, rétablissement, puis escalade et retour d’expérience.'),
  ] },
  { type: 'callout', tone: 'tip', text: b('In a real incident, analysts should never have to ask “who do I call?”: the escalation matrix (P1 to P5) must be in the playbook and practised.', 'Dans un vrai incident, un analyste ne doit jamais se demander « qui dois-je appeler ? » : la matrice d’escalade (P1 à P5) doit figurer dans le playbook et être exercée.') },

  { type: 'h2', id: 'metrics', text: b('Metrics and maturity', 'Indicateurs et maturité') },
  { type: 'table', head: [b('Metric', 'Indicateur'), b('Definition', 'Définition'), b('Target (mature SOC)', 'Cible (SOC mature)')], rows: [
    ['MTTD', b('Time from compromise to detection', 'Temps entre la compromission et la détection'), b('< 1 hour for critical', '< 1 heure pour un critique')],
    ['MTTR', b('Time from detection to containment', 'Temps entre la détection et le confinement'), b('< 15 minutes for critical', '< 15 minutes pour un critique')],
    [b('False positive rate', 'Taux de faux positifs'), b('% of alerts that are false', '% d’alertes fausses'), '< 5%'],
    [b('Triage time', 'Temps de tri'), b('Alert to disposition (Tier 1)', 'De l’alerte à la décision (niveau 1)'), b('< 15 minutes', '< 15 minutes')],
    [b('Escalation rate', 'Taux d’escalade'), b('% of alerts escalated to Tier 2', '% d’alertes escaladées au niveau 2'), '5–10%'],
    [b('Dwell time', 'Temps de présence'), b('Time the attacker remains undetected', 'Temps pendant lequel l’attaquant reste invisible'), b('< 7 days', '< 7 jours')],
  ] },
  { type: 'p', text: b('Bad metrics are “number of incidents closed” or “number of firewalls installed”. Average dwell time in 2025 was 11 to 14 days. Most organizations sit at maturity level 2 (Managed) or 3 (Defined); level 4 (Proactive: hunting and SOAR) is the goal for most, and level 5 (Adaptive) is rare. You cannot skip levels.', 'Les mauvais indicateurs : « nombre d’incidents clôturés » ou « nombre de pare-feu installés ». Le temps de présence moyen en 2025 était de 11 à 14 jours. La plupart des organisations sont au niveau de maturité 2 (géré) ou 3 (défini) ; le niveau 4 (proactif : chasse et SOAR) est l’objectif de la plupart, et le niveau 5 (adaptatif) est rare. On ne peut pas sauter de niveau.') },

  { type: 'h2', id: 'toolset', text: b('The SOC toolset', 'La boîte à outils du SOC') },
  { type: 'table', head: [b('Tool', 'Outil'), b('Role', 'Rôle')], rows: [
    ['SIEM', b('Central log storage, correlation and compliance; passive, it needs a human to query and act (Wazuh, Splunk, Sentinel, ELK).', 'Stockage central des logs, corrélation et conformité ; passif, il faut un humain pour interroger et agir (Wazuh, Splunk, Sentinel, ELK).')],
    ['IDS / IPS', b('Monitor traffic and alert (IDS) or block (IPS); expect many false alerts to analyse (Snort, Suricata, OSSEC).', 'Surveillent le trafic et alertent (IDS) ou bloquent (IPS) ; beaucoup de fausses alertes à analyser (Snort, Suricata, OSSEC).')],
    [b('Threat intelligence', 'Renseignement sur la menace'), b('Context, attribution and action. IOCs tell you what to block; IOAs tell you what to hunt. Retire stale IOCs monthly (MISP, OpenCTI, OTX).', 'Contexte, attribution et action. Les IOC disent quoi bloquer ; les IOA disent quoi chasser. Retirez les IOC périmés chaque mois (MISP, OpenCTI, OTX).')],
    [b('Threat hunting', 'Chasse aux menaces'), b('Proactive, hypothesis-driven search for adversaries that evaded alerts; output is a new detection or a discovered breach.', 'Recherche proactive, guidée par une hypothèse, des adversaires qui ont échappé aux alertes ; elle produit une nouvelle détection ou découvre une intrusion.')],
    ['SOAR', b('Automates repetitive Tier 1 tasks and orchestrates tools; MTTR from minutes to seconds (Shuffle).', 'Automatise les tâches répétitives du niveau 1 et orchestre les outils ; le MTTR passe de minutes à secondes (Shuffle).')],
    ['EDR / NDR / XDR', b('Endpoint behaviour and isolation; network packets and flows; unified correlation across endpoints, network, cloud, identity and email.', 'Comportement et isolement des postes ; paquets et flux réseau ; corrélation unifiée entre postes, réseau, cloud, identité et messagerie.')],
    [b('Forensics and honeypots', 'Forensique et leurres'), b('Preserve and analyse evidence (Autopsy, FTK Imager, Volatility); canaries have very low false positives (T-Pot, Thinkst Canary).', 'Préserver et analyser les preuves (Autopsy, FTK Imager, Volatility) ; les leurres ont très peu de faux positifs (T-Pot, Thinkst Canary).')],
  ] },
  { type: 'callout', tone: 'checkpoint', text: b('A small SOC can run on open source: Wazuh, DFIR-IRIS, MISP and Shuffle. Integration matters more than features. Before the exercises: which five questions do you ask for every alert?', 'Un petit SOC peut fonctionner en open source : Wazuh, DFIR-IRIS, MISP et Shuffle. L’intégration compte plus que les fonctionnalités. Avant les exercices : quelles sont les cinq questions à poser pour chaque alerte ?') },
];
