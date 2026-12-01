import type { Block, L10n } from '../types';
import { c } from './p74code';

// Online version of P7-4-LAB3_AddOn1_Suricata_MISP_20261125.01. Commands come verbatim from the document (p74code.ts).
const b = (en: string, fr: string): L10n => ({ en, fr });
const code = (key: string, title: string, lang = 'bash'): Block => ({ type: 'code', lang, title, code: c[key] });

export const p74Content: Block[] = [
  { type: 'h2', id: 'overview', text: b('Lab overview', 'Présentation du lab') },
  { type: 'p', text: b('Network detection and threat intelligence: Suricata IDS and MISP for the Mini SOC.', 'Détection réseau et renseignement sur les menaces : Suricata IDS et MISP pour le Mini SOC.') },
  { type: 'table', head: [b('Item', 'Élément'), b('Details', 'Détails')], rows: [
    [b('Lab', 'Lab'), b('LAB3 · Part 7, add-on (after section 12 of the Mini SOC manual)', 'LAB3 · Partie 7, complément (après la section 12 du manuel Mini SOC)')],
    [b('Difficulty', 'Niveau'), b('Intermediate', 'Intermédiaire')],
    [b('Estimated time', 'Durée estimée'), b('90–120 minutes (5-day program); instructor demo of task A (3-day)', '90–120 minutes (programme 5 jours) ; démonstration de la tâche A par l’instructeur (3 jours)')],
    [b('Platform', 'Plateforme'), b('Existing Mini SOC + 1 new VM (misp, 192.168.44.60)', 'Mini SOC existant + 1 nouvelle VM (misp, 192.168.44.60)')],
    [b('Key technologies', 'Technologies clés'), 'Suricata 7, MISP (Docker), Wazuh 4.x, DFIR-IRIS'],
  ] },
  { type: 'p', text: b('Your Mini SOC sees what happens on endpoints (Wazuh agents, Sysmon, auditd). It is still blind to what crosses the network, and it cannot tell whether an IP address or file is already known to be malicious. This add-on closes both gaps, following the build order in section 13 of the manual: (1) Suricata on the Linux endpoint, wired to Wazuh; (2) MISP, used by Wazuh to enrich alerts with threat intelligence.', 'Votre Mini SOC voit ce qui se passe sur les postes (agents Wazuh, Sysmon, auditd). Il reste aveugle à ce qui traverse le réseau, et il ne sait pas si une adresse IP ou un fichier est déjà connu comme malveillant. Ce complément comble ces deux lacunes, dans l’ordre de la section 13 du manuel : (1) Suricata sur le poste Linux, relié à Wazuh ; (2) MISP, utilisé par Wazuh pour enrichir les alertes avec du renseignement.') },
  { type: 'img', src: 'img/p7-4-architecture.png', alt: b('Add-on architecture: Suricata on linux-endpoint feeds eve.json to Wazuh; the new MISP VM (192.168.44.60) answers Wazuh lookups; MISP matches raise alerts that open DFIR-IRIS cases.', 'Architecture du complément : Suricata sur linux-endpoint envoie eve.json à Wazuh ; la nouvelle VM MISP (192.168.44.60) répond aux recherches de Wazuh ; les correspondances MISP lèvent des alertes qui ouvrent des cas DFIR-IRIS.'), caption: b('Figure 1 · Add-on architecture (new components marked NEW)', 'Figure 1 · Architecture du complément (nouveaux composants marqués NEW)') },
  { type: 'h3', text: b('Learning objectives', 'Objectifs pédagogiques') },
  { type: 'list', items: [
    b('Deploy Suricata as a network IDS and write simple custom signatures', 'Déployer Suricata comme IDS réseau et écrire des signatures simples'),
    b('Send Suricata EVE JSON alerts into Wazuh and read them next to endpoint alerts', 'Envoyer les alertes EVE JSON de Suricata dans Wazuh et les lire à côté des alertes des postes'),
    b('Deploy MISP and record attacker infrastructure as IOCs', 'Déployer MISP et enregistrer l’infrastructure de l’attaquant comme IOC'),
    b('Enrich Wazuh alerts automatically with MISP and raise high-confidence alerts that open DFIR-IRIS cases', 'Enrichir automatiquement les alertes Wazuh avec MISP et lever des alertes de forte confiance qui ouvrent des cas DFIR-IRIS'),
  ] },
  { type: 'callout', tone: 'warning', title: b('Base manual corrections', 'Corrections du manuel de base'), text: b('Use the November 2026 edition of the Mini SOC manual (P7-3). It fixes the Windows agent IP in step 5.4 (192.168.44.10) and the integration script name in section 7 (custom-wazuh_iris.py).', 'Utilisez l’édition de novembre 2026 du manuel Mini SOC (P7-3). Elle corrige l’IP de l’agent Windows à l’étape 5.4 (192.168.44.10) et le nom du script d’intégration à la section 7 (custom-wazuh_iris.py).') },
  { type: 'table', head: [b('VM / hostname', 'VM / nom d’hôte'), b('IP address', 'Adresse IP'), b('Change in this add-on', 'Changement dans ce complément')], rows: [
    ['linux-endpoint', '192.168.44.50', b('Suricata installed; Wazuh agent reads eve.json', 'Suricata installé ; l’agent Wazuh lit eve.json')],
    ['wazuh-server', '192.168.44.10', b('custom-misp integration + 1 local rule', 'Intégration custom-misp + 1 règle locale')],
    [b('misp (NEW)', 'misp (NOUVEAU)'), '192.168.44.60', b('Ubuntu 22.04, 2 vCPU, 6 GB RAM, 60 GB disk, Docker', 'Ubuntu 22.04, 2 vCPU, 6 Go de RAM, 60 Go de disque, Docker')],
    ['kali', '192.168.44.30', b('Generates test traffic (no change)', 'Génère le trafic de test (aucun changement)')],
  ] },
  { type: 'p', text: b('The lab files (local.rules, custom-misp.py and a test capture) are in the files card above.', 'Les fichiers du lab (local.rules, custom-misp.py et une capture de test) sont dans la carte des fichiers ci-dessus.') },

  { type: 'h2', id: 'task-a', text: b('Task A · Suricata on linux-endpoint (40 min)', 'Tâche A · Suricata sur linux-endpoint (40 min)') },
  { type: 'step', n: 'A1', title: b('Let the sensor see the network (optional)', 'Permettre au capteur de voir le réseau (facultatif)'), blocks: [
    { type: 'p', text: b('To also see WIN-ENDPOINT traffic, set the linux-endpoint network adapter to promiscuous mode: VirtualBox → Settings → Network → Advanced → Promiscuous Mode: Allow All. VMware Workstation allows it by default on Windows and macOS hosts. Without it, Suricata still sees all traffic to and from linux-endpoint, which is enough for scenarios 1 and 3.', 'Pour voir aussi le trafic de WIN-ENDPOINT, passez la carte réseau de linux-endpoint en mode promiscuité : VirtualBox → Settings → Network → Advanced → Promiscuous Mode: Allow All. VMware Workstation l’autorise par défaut sur les hôtes Windows et macOS. Sans cela, Suricata voit quand même tout le trafic vers et depuis linux-endpoint, ce qui suffit pour les scénarios 1 et 3.') },
  ] },
  { type: 'step', n: 'A2', title: b('Install Suricata', 'Installer Suricata'), blocks: [code('20', 'linux-endpoint')] },
  { type: 'step', n: 'A3', title: b('Configure /etc/suricata/suricata.yaml', 'Configurer /etc/suricata/suricata.yaml'), blocks: [{ type: 'code', lang: 'yaml', title: '/etc/suricata/suricata.yaml', copy: false, code: c['22'] }] },
  { type: 'step', n: 'A4', title: b('Rules: ET Open + four lab signatures', 'Règles : ET Open + quatre signatures de lab'), blocks: [
    code('24', 'linux-endpoint'),
    { type: 'code', lang: 'suricata', title: '/var/lib/suricata/rules/local.rules', code: c['25'] },
    { type: 'callout', tone: 'tip', title: b('Read the rules before you run them', 'Lisez les règles avant de les lancer'), text: b('1000001: 5 new SSH connections from one source in 60 s (scenario 1 brute force). 1000002: any HTTP request for a .ps1 file (scenario 2 download; needs A1). 1000003: 20 SYN packets from one source in 5 s (port scan). 1000004: uid=0(root) in an HTTP response, a classic sign of a command run as root on a web server. All four were tested with Suricata 7.0.3 against a capture of the lab traffic.', '1000001 : 5 nouvelles connexions SSH d’une même source en 60 s (force brute du scénario 1). 1000002 : toute requête HTTP vers un fichier .ps1 (téléchargement du scénario 2 ; nécessite A1). 1000003 : 20 paquets SYN d’une même source en 5 s (scan de ports). 1000004 : uid=0(root) dans une réponse HTTP, signe classique d’une commande exécutée en root sur un serveur web. Les quatre ont été testées avec Suricata 7.0.3 sur une capture du trafic du lab.') },
  ] },
  { type: 'step', n: 'A5', title: b('Test the configuration and start the service', 'Tester la configuration et démarrer le service'), blocks: [code('28', 'linux-endpoint')] },
  { type: 'step', n: 'A6', title: b('Send Suricata alerts to Wazuh', 'Envoyer les alertes Suricata à Wazuh'), blocks: [
    code('30', 'linux-endpoint · ossec.conf + restart'),
    { type: 'p', text: b('Wazuh decodes EVE JSON natively: Suricata alerts appear with rule 86601 (group suricata) in the dashboard.', 'Wazuh décode nativement l’EVE JSON : les alertes Suricata apparaissent avec la règle 86601 (groupe suricata) dans le tableau de bord.') },
  ] },
  { type: 'step', n: 'A7', title: b('Generate traffic from Kali and check', 'Générer du trafic depuis Kali et vérifier'), blocks: [
    code('33', 'Kali + linux-endpoint'),
    { type: 'table', head: [b('Test', 'Test'), b('Suricata SID', 'SID Suricata'), b('Wazuh view', 'Vue dans Wazuh')], rows: [
      [b('nmap SYN scan', 'Scan SYN nmap'), b('1000003 (+ ET SCAN rules)', '1000003 (+ règles ET SCAN)'), 'rule.id: 86601, data.alert.signature_id: 1000003'],
      [b('SSH brute force (scenario 1)', 'Force brute SSH (scénario 1)'), '1000001', b('Next to Wazuh rule 5763 from the agent: same attack, two sensors', 'À côté de la règle Wazuh 5763 de l’agent : même attaque, deux capteurs')],
      [b('PowerShell download (scenario 2)', 'Téléchargement PowerShell (scénario 2)'), b('1000002 (needs A1)', '1000002 (nécessite A1)'), b('Correlate with Sysmon EID 1 on WIN-ENDPOINT', 'À corréler avec Sysmon EID 1 sur WIN-ENDPOINT')],
      [b('uid test', 'Test uid'), '1000004', 'data.alert.signature contains "uid=0(root)"'],
    ] },
    { type: 'question', q: { id: 'p74-a-shot', kind: 'evidence', prompt: b('Screenshot: fast.log and the rule 86601 alerts in Wazuh', 'Capture : fast.log et les alertes de la règle 86601 dans Wazuh') } },
  ] },

  { type: 'h2', id: 'task-b', text: b('Task B · Deploy MISP and record the attacker (35 min)', 'Tâche B · Déployer MISP et enregistrer l’attaquant (35 min)') },
  { type: 'step', n: 'B1', title: b('Deploy MISP with Docker on the new VM', 'Déployer MISP avec Docker sur la nouvelle VM'), blocks: [
    code('37', 'misp'),
    { type: 'p', text: b('Open https://192.168.44.60, log in with the default account admin@admin.test / admin and set a new password when asked.', 'Ouvrez https://192.168.44.60, connectez-vous avec le compte par défaut admin@admin.test / admin et définissez un nouveau mot de passe quand il est demandé.') },
  ] },
  { type: 'step', n: 'B2', title: b('Create the lab event', 'Créer l’événement du lab'), blocks: [
    { type: 'list', ordered: true, items: [
      b('Event Actions → Add Event. Info: LAB - Mini SOC attacker infrastructure; Distribution: Your organisation only; Threat level: High.', 'Event Actions → Add Event. Info : LAB - Mini SOC attacker infrastructure ; Distribution : Your organisation only ; Threat level : High.'),
      b('Add the attributes below with “For Intrusion Detection System” ticked.', 'Ajoutez les attributs ci-dessous en cochant « For Intrusion Detection System ».'),
      b('Then Publish Event. Unpublished attributes are still searchable, but publishing is the habit to learn.', 'Puis Publish Event. Les attributs non publiés restent consultables, mais publier est le bon réflexe.'),
    ] },
    { type: 'table', head: [b('Category', 'Catégorie'), b('Type', 'Type'), b('Value', 'Valeur')], rows: [
      ['Network activity', 'ip-src', '192.168.44.30'],
      ['Network activity', 'url', 'http://192.168.44.30:8080/update.ps1'],
      ['Payload delivery', 'sha256', b('output of sha256sum /tmp/lab-payload/update.ps1 on Kali', 'résultat de sha256sum /tmp/lab-payload/update.ps1 sur Kali')],
    ] },
  ] },
  { type: 'step', n: 'B3', title: b('Create an API key for Wazuh', 'Créer une clé API pour Wazuh'), blocks: [
    { type: 'p', text: b('Administration → List Auth Keys → Add authentication key, user admin@admin.test, comment wazuh. Copy the key now: MISP shows it only once. Test it from the Wazuh server:', 'Administration → List Auth Keys → Add authentication key, utilisateur admin@admin.test, commentaire wazuh. Copiez la clé tout de suite : MISP ne l’affiche qu’une fois. Testez-la depuis le serveur Wazuh :') },
    code('46', 'Wazuh server'),
    { type: 'question', q: { id: 'p74-b-shot', kind: 'evidence', prompt: b('Screenshot: the published MISP event and the restSearch result', 'Capture : l’événement MISP publié et le résultat de restSearch') } },
  ] },

  { type: 'h2', id: 'task-c', text: b('Task C · Enrich Wazuh alerts with MISP (30 min)', 'Tâche C · Enrichir les alertes Wazuh avec MISP (30 min)') },
  { type: 'step', n: 'C1', title: b('Integration script on the Wazuh manager', 'Script d’intégration sur le gestionnaire Wazuh'), blocks: [
    { type: 'p', text: b('Save as /var/ossec/integrations/custom-misp.py (also in the files card). For every matching alert it looks up the source and destination IPs and any SHA256 hash in MISP, and sends a new event back to Wazuh when one is known.', 'Enregistrez-le sous /var/ossec/integrations/custom-misp.py (aussi dans la carte des fichiers). Pour chaque alerte concernée, il recherche dans MISP les IP source et destination et toute empreinte SHA256, et renvoie un nouvel événement à Wazuh quand l’une est connue.') },
    code('script', '/var/ossec/integrations/custom-misp.py', 'python'),
    code('53', 'Wazuh server'),
  ] },
  { type: 'step', n: 'C2', title: b('Declare the integration', 'Déclarer l’intégration'), blocks: [{ type: 'code', lang: 'xml', title: '/var/ossec/etc/ossec.conf (manager)', code: c['55'] }] },
  { type: 'step', n: 'C3', title: b('Rule that turns a MISP match into a high alert', 'Règle qui transforme une correspondance MISP en alerte élevée'), blocks: [
    code('57', '/var/ossec/etc/rules/local_rules.xml + restart', 'xml'),
    { type: 'callout', tone: 'tip', title: b('Why level 12?', 'Pourquoi le niveau 12 ?'), text: b('Your DFIR-IRIS integration (section 7) opens a case for every alert of level 10 or more. A MISP match is a high-confidence signal, so it should open a case on its own. That is the SOC workflow: detect → enrich → escalate.', 'Votre intégration DFIR-IRIS (section 7) ouvre un cas pour toute alerte de niveau 10 ou plus. Une correspondance MISP est un signal de forte confiance : elle doit ouvrir un cas à elle seule. C’est le parcours SOC : détecter → enrichir → escalader.') },
  ] },
  { type: 'step', n: 'C4', title: b('Prove it end to end', 'Le prouver de bout en bout'), blocks: [
    { type: 'list', ordered: true, items: [
      b('Run scenario 1 (SSH brute force) again from Kali.', 'Relancez le scénario 1 (force brute SSH) depuis Kali.'),
      b('In Wazuh, search rule.id:100620: the alert names the MISP event.', 'Dans Wazuh, cherchez rule.id:100620 : l’alerte nomme l’événement MISP.'),
      b('In DFIR-IRIS, check that a new case was created automatically.', 'Dans DFIR-IRIS, vérifiez qu’un nouveau cas a été créé automatiquement.'),
      b('If nothing appears: sudo tail -f /var/ossec/logs/integrations.log on the manager.', 'Si rien n’apparaît : sudo tail -f /var/ossec/logs/integrations.log sur le gestionnaire.'),
    ] },
    { type: 'question', q: { id: 'p74-c-shot', kind: 'evidence', prompt: b('Screenshot: rule 100620 in Wazuh and the new IRIS case', 'Capture : la règle 100620 dans Wazuh et le nouveau cas IRIS') } },
  ] },

  { type: 'h2', id: 'verification', text: b('Verification checklist', 'Liste de vérification') },
  { type: 'question', q: { id: 'p74-verify', kind: 'multi', prompt: b('Tick each item you verified', 'Cochez chaque point vérifié'), options: [
    b('1. suricata -T loads the configuration (linux-endpoint)', '1. suricata -T charge la configuration (linux-endpoint)'),
    b('2. fast.log shows sids 1000001, 1000003, 1000004 (linux-endpoint)', '2. fast.log affiche les sid 1000001, 1000003, 1000004 (linux-endpoint)'),
    b('3. Wazuh shows rule 86601 alerts from linux-endpoint (Wazuh dashboard)', '3. Wazuh affiche des alertes de la règle 86601 venant de linux-endpoint (tableau de bord Wazuh)'),
    b('4. MISP event published with 3 attributes (MISP)', '4. Événement MISP publié avec 3 attributs (MISP)'),
    b('5. restSearch with curl returns the event (wazuh-server)', '5. restSearch avec curl renvoie l’événement (wazuh-server)'),
    b('6. Rule 100620 fires after scenario 1 (Wazuh dashboard)', '6. La règle 100620 se déclenche après le scénario 1 (tableau de bord Wazuh)'),
    b('7. DFIR-IRIS case created from the MISP alert (DFIR-IRIS)', '7. Cas DFIR-IRIS créé à partir de l’alerte MISP (DFIR-IRIS)'),
  ] } },

  { type: 'h2', id: 'knowledge', text: b('Knowledge check', 'Vérification des connaissances') },
  ...([
    ['q1', 'Suricata and the Wazuh agent both alerted on the SSH brute force. What does each sensor see that the other cannot?', 'Suricata et l’agent Wazuh ont tous deux alerté sur la force brute SSH. Que voit chaque capteur que l’autre ne voit pas ?'],
    ['q2', 'Why is the threshold in rule 1000001 important? What happens with count 1?', 'Pourquoi le seuil de la règle 1000001 est-il important ? Que se passe-t-il avec count 1 ?'],
    ['q3', 'A MISP match on an internal IP address (for example 192.168.44.50) would be a false positive. How would you prevent it?', 'Une correspondance MISP sur une IP interne (par exemple 192.168.44.50) serait un faux positif. Comment l’éviter ?'],
    ['q4', 'What would you add next: OpenCTI or Shuffle? Justify with one SOC metric you expect to improve.', 'Qu’ajouteriez-vous ensuite : OpenCTI ou Shuffle ? Justifiez par un indicateur SOC que vous espérez améliorer.'],
  ] as const).map(([id, en, fr]): Block => ({ type: 'step', n: id.toUpperCase(), title: b(en, fr), blocks: [{ type: 'question', q: { id: `p74-${id}`, kind: 'long', prompt: b('Your answer', 'Votre réponse') } }] })),
  { type: 'callout', tone: 'checkpoint', title: b('Independent study', 'Pour aller plus loin'), text: b('Continue with LAB3 add-on 2 (P7-5): Shuffle automates the enrichment and opens the IRIS case, and OpenCTI imports your MISP events.', 'Poursuivez avec le complément 2 du LAB3 (P7-5) : Shuffle automatise l’enrichissement et ouvre le cas IRIS, et OpenCTI importe vos événements MISP.') },
];
