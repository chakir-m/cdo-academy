import type { Block, L10n } from '../types';
import { c } from './p73code';

// Online version of P7-3-LAB3_Mini_SOC_Lab_Manual_20261125.01. Commands come verbatim from the manual (p73code.ts).
const b = (en: string, fr: string): L10n => ({ en, fr });
const code = (key: string, title: string, lang = 'bash'): Block => ({ type: 'code', lang, title, code: c[key] });
const steps = (items: L10n[]): Block => ({ type: 'list', ordered: true, items });
const bullets = (items: L10n[]): Block => ({ type: 'list', items });
const scenario = (rows: [L10n, string | L10n][]): Block => ({ type: 'table', head: [b('Field', 'Champ'), b('Detail', 'Détail')], rows });
const ir = (rows: [string, L10n, L10n, string | L10n][]): Block => ({ type: 'table', head: [b('#', 'N°'), b('IR step', 'Étape de réponse'), b('Action', 'Action'), b('Tool', 'Outil')], rows });
const F = {
  target: b('Target', 'Cible'), attacker: b('Attacker', 'Attaquant'), tech: b('Technique', 'Technique'),
  alert: b('Expected alert', 'Alerte attendue'), alerts: b('Expected alerts', 'Alertes attendues'), case_: b('IRIS case', 'Cas IRIS'), pre: b('Prerequisite', 'Prérequis'),
};

export const p73Content: Block[] = [
  { type: 'h2', id: 'overview', text: b('00 · Lab overview and roadmap', '00 · Présentation du lab et feuille de route') },
  { type: 'p', text: b('This lab guides you through building a functional, open-source Security Operations Center (SOC) from the ground up. You will deploy, configure and integrate four core components: Wazuh (SIEM/EDR/XDR), DFIR-IRIS (incident response platform), Kali Linux (adversary emulation) and Windows/Linux endpoint agents. Then you execute realistic attack scenarios to generate alerts and manage incidents end to end.', 'Ce lab vous guide pour construire de zéro un centre des opérations de sécurité (SOC) fonctionnel et open source. Vous allez déployer, configurer et intégrer quatre composants : Wazuh (SIEM/EDR/XDR), DFIR-IRIS (plateforme de réponse aux incidents), Kali Linux (émulation d’adversaire) et des agents sur postes Windows/Linux. Vous exécuterez ensuite des scénarios d’attaque réalistes pour générer des alertes et gérer les incidents de bout en bout.') },
  { type: 'table', head: [b('Item', 'Élément'), b('Details', 'Détails')], rows: [
    [b('Lab', 'Lab'), 'LAB3 · Part 7'], [b('Difficulty', 'Niveau'), b('Intermediate', 'Intermédiaire')], [b('Estimated time', 'Durée estimée'), b('2–4 hours (full build)', '2–4 heures (construction complète)')],
    [b('Platform', 'Plateforme'), 'PNETLab / VirtualBox / VMware'], [b('Key technologies', 'Technologies clés'), 'Ubuntu Server, Windows 10/11, Wazuh, DFIR-IRIS, Kali Linux'],
  ] },
  { type: 'callout', tone: 'tip', title: b('Note', 'Remarque'), text: b('This is a Level 1 (foundational) lab. Its goal is to build the minimum viable SOC and let you experience the complete alert-to-incident workflow. You are encouraged to extend it: see the enhancement roadmap at the end.', 'C’est un lab de niveau 1 (fondamental). Son but est de construire le SOC minimal viable et de vous faire vivre tout le parcours de l’alerte à l’incident. Vous êtes encouragé à l’étendre : voir la feuille de route d’amélioration à la fin.') },
  { type: 'h3', text: b('What you will build', 'Ce que vous allez construire') },
  { type: 'table', head: [b('Component', 'Composant'), b('Role', 'Rôle'), b('Deployment', 'Déploiement'), b('Notes', 'Notes')], rows: [
    ['Wazuh (Manager/Indexer + Dashboard)', 'SIEM · EDR · XDR', b('OVA (ready-to-run)', 'OVA (prête à l’emploi)'), b('Community Edition, free', 'Édition communautaire, gratuite')],
    ['DFIR-IRIS', b('Collaborative IR platform', 'Plateforme de réponse collaborative'), 'Docker Compose', b('Case management + timeline', 'Gestion des cas + chronologie')],
    ['Kali Linux', b('Adversary emulation', 'Émulation d’adversaire'), b('OVA (ready-to-run)', 'OVA (prête à l’emploi)'), b('Attack workstation', 'Poste d’attaque')],
    [b('Windows 10/11 endpoint', 'Poste Windows 10/11'), b('Target + agent', 'Cible + agent'), b('ISO install', 'Installation ISO'), b('Sysmon + Wazuh agent', 'Sysmon + agent Wazuh')],
    [b('Ubuntu 22.04 endpoint', 'Poste Ubuntu 22.04'), b('Target + agent', 'Cible + agent'), b('ISO install', 'Installation ISO'), b('Auditd + Wazuh agent', 'Auditd + agent Wazuh')],
  ] },
  { type: 'callout', tone: 'tip', title: b('Beyond this lab', 'Au-delà de ce lab'), text: b('To keep the focus on the core SOC workflow, this lab covers only the foundational stack. Suricata (IDS/IPS), MISP + OpenCTI (threat intelligence) and Shuffle (SOAR) are covered in the enhancement roadmap and in the add-on labs P7-4 and P7-5.', 'Pour rester centré sur le parcours SOC essentiel, ce lab ne couvre que la base. Suricata (IDS/IPS), MISP + OpenCTI (renseignement) et Shuffle (SOAR) sont présentés dans la feuille de route et dans les labs complémentaires P7-4 et P7-5.') },

  { type: 'h2', id: 'architecture', text: b('01 · Lab architecture', '01 · Architecture du lab') },
  { type: 'p', text: b('All virtual machines reside on a single host-only / NAT network (192.168.44.0/24). This isolates attack traffic from your real network while allowing Internet access through NAT for downloads. The 192.168.44.0/24 range depends on your NAT network and can be changed.', 'Toutes les machines virtuelles sont sur un même réseau host-only / NAT (192.168.44.0/24). Cela isole le trafic d’attaque de votre vrai réseau tout en gardant l’accès Internet via NAT pour les téléchargements. La plage 192.168.44.0/24 dépend de votre réseau NAT et peut être modifiée.') },
  { type: 'img', src: 'img/p7-3-architecture.png', alt: b('Mini SOC architecture: Kali attacker, Windows and Linux endpoints with Wazuh agents, the Wazuh server and DFIR-IRIS on the 192.168.44.0/24 lab network.', 'Architecture du Mini SOC : l’attaquant Kali, les postes Windows et Linux avec agents Wazuh, le serveur Wazuh et DFIR-IRIS sur le réseau de lab 192.168.44.0/24.'), caption: b('Architecture diagram', 'Schéma d’architecture') },
  { type: 'table', head: [b('VM / hostname', 'VM / nom d’hôte'), b('IP address', 'Adresse IP'), b('Role', 'Rôle'), b('Deployment', 'Déploiement')], rows: [
    ['wazuh-server', '192.168.44.10', b('SIEM · EDR manager', 'Gestionnaire SIEM · EDR'), 'OVA'],
    ['dfir-iris', '192.168.44.20', b('IR platform', 'Plateforme de réponse'), b('Docker on Ubuntu host', 'Docker sur hôte Ubuntu')],
    ['kali', '192.168.44.30', b('Attacker', 'Attaquant'), 'OVA'],
    ['win-endpoint', '192.168.44.40', b('Windows target + agent', 'Cible Windows + agent'), 'ISO'],
    ['linux-endpoint', '192.168.44.50', b('Linux target + agent', 'Cible Linux + agent'), 'ISO'],
  ] },
  { type: 'h3', text: b('Port reference', 'Ports utilisés') },
  { type: 'table', head: [b('Port', 'Port'), b('Protocol', 'Protocole'), b('Service', 'Service'), b('Purpose', 'Usage')], rows: [
    ['1514', 'TCP/UDP', 'Wazuh Agent', b('Agent–manager communication (events)', 'Communication agent–gestionnaire (événements)')],
    ['1515', 'TCP', 'Wazuh Agent', b('Agent enrollment (registration)', 'Enrôlement des agents')],
    ['55000', 'TCP', 'Wazuh REST API', b('API for integrations (DFIR-IRIS)', 'API pour les intégrations (DFIR-IRIS)')],
    ['443', 'TCP', 'DFIR-IRIS HTTPS', b('Web UI and API', 'Interface web et API')],
    ['443 / 1443', 'TCP', 'Wazuh Dashboard', b('Web UI (HTTPS)', 'Interface web (HTTPS)')],
  ] },

  { type: 'h2', id: 'requirements', text: b('02 · Pre-lab requirements and downloads', '02 · Prérequis et téléchargements') },
  { type: 'table', head: [b('Resource', 'Ressource'), b('Minimum', 'Minimum'), b('Recommended', 'Recommandé')], rows: [
    ['RAM', '16 GB', '32 GB'], ['CPU', b('4 cores (Intel VT-x/AMD-V enabled)', '4 cœurs (Intel VT-x/AMD-V activé)'), b('8 cores', '8 cœurs')],
    [b('Disk', 'Disque'), b('150 GB free', '150 Go libres'), '300 GB SSD'], [b('Hypervisor', 'Hyperviseur'), 'VMware Workstation / VirtualBox 7+', 'VMware Workstation Pro'],
  ] },
  { type: 'table', head: [b('Component', 'Composant'), b('Download URL', 'Lien de téléchargement'), b('File type', 'Type')], rows: [
    ['Wazuh OVA', 'https://documentation.wazuh.com/current/deployment-options/virtual-machine/virtual-machine.html', 'OVA'],
    ['Kali Linux OVA', 'https://www.kali.org/get-kali/#kali-virtual-machines', 'OVA'],
    ['Windows 10 ISO', 'https://www.microsoft.com/en-us/software-download/windows10ISO', 'ISO'],
    ['Ubuntu 22.04 ISO', 'https://ubuntu.com/download/server', 'ISO'],
    ['Sysmon (Windows)', 'https://learn.microsoft.com/en-us/sysinternals/downloads/sysmon', 'ZIP'],
    ['Sysmon Config (SwiftOnSecurity)', 'https://github.com/SwiftOnSecurity/sysmon-config', 'XML'],
  ] },
  { type: 'callout', tone: 'warning', title: b('Warning', 'Attention'), text: b('Always verify SHA256 hashes of downloaded OVAs and ISOs before importing. Wazuh publishes checksums on its release page.', 'Vérifiez toujours les empreintes SHA256 des OVA et ISO téléchargées avant de les importer. Wazuh publie les sommes de contrôle sur sa page de versions.') },

  { type: 'h2', id: 'wazuh', text: b('03 · Wazuh deployment (OVA)', '03 · Déploiement de Wazuh (OVA)') },
  { type: 'step', n: '3.1', title: b('Import the Wazuh OVA', 'Importer l’OVA Wazuh'), blocks: [steps([
    b('Download the latest Wazuh OVA from the official documentation page (see the downloads checklist).', 'Téléchargez la dernière OVA Wazuh depuis la documentation officielle (voir la liste des téléchargements).'),
    b('In VMware / VirtualBox: File → Import Appliance → select the .ova file.', 'Dans VMware / VirtualBox : File → Import Appliance → choisissez le fichier .ova.'),
    b('Allocate resources: 4 vCPU, 8 GB RAM, 50 GB disk.', 'Allouez les ressources : 4 vCPU, 8 Go de RAM, 50 Go de disque.'),
    b('Set the network adapter to Host-Only (or NAT + Host-Only on a second adapter).', 'Réglez la carte réseau en Host-Only (ou NAT + Host-Only sur une seconde carte).'),
    b('Power on the VM.', 'Démarrez la VM.'),
  ])] },
  { type: 'step', n: '3.2', title: b('First boot and IP assignment', 'Premier démarrage et adressage IP'), blocks: [
    { type: 'p', text: b('Default credentials for the Wazuh OVA:', 'Identifiants par défaut de l’OVA Wazuh :') },
    { type: 'table', head: [b('Field', 'Champ'), b('Value', 'Valeur'), b('Notes', 'Notes')], rows: [
      ['Username', 'wazuh-user', b('SSH login', 'Connexion SSH')], ['Password', 'wazuh', b('Change on first login!', 'À changer à la première connexion !')],
      ['Dashboard URL', 'https://<IP>', b('Default port 443', 'Port 443 par défaut')], ['Dashboard user', 'admin', b('Web UI', 'Interface web')], ['Dashboard pass', 'admin', b('Change it after the first login', 'À changer après la première connexion')],
    ] },
    { type: 'p', text: b('Assign a static IP (192.168.44.10) so agents can reliably reach the manager.', 'Attribuez une IP fixe (192.168.44.10) pour que les agents joignent toujours le gestionnaire.') },
    code('36ip', 'Wazuh server · static IP'),
  ] },
  { type: 'step', n: '3.3', title: b('Verify Wazuh services', 'Vérifier les services Wazuh'), blocks: [code('40', 'Wazuh server')] },
  { type: 'step', n: '3.4', title: b('Access the Wazuh dashboard', 'Accéder au tableau de bord Wazuh'), blocks: [
    bullets([b('Open a browser on your host machine.', 'Ouvrez un navigateur sur votre machine hôte.'), b('Navigate to https://192.168.44.10', 'Allez sur https://192.168.44.10'), b('Accept the self-signed certificate warning.', 'Acceptez l’avertissement de certificat auto-signé.'), b('Login: admin / admin', 'Connexion : admin / admin')]),
    { type: 'callout', tone: 'tip', title: b('Tip', 'Astuce'), text: b('Bookmark the dashboard URL. You will use it throughout the lab to monitor incoming alerts from agents.', 'Ajoutez l’URL du tableau de bord à vos favoris. Vous l’utiliserez tout au long du lab pour suivre les alertes des agents.') },
  ] },

  { type: 'h2', id: 'iris', text: b('04 · DFIR-IRIS deployment (Docker)', '04 · Déploiement de DFIR-IRIS (Docker)') },
  { type: 'step', n: '4.1', title: b('Prepare the Docker host', 'Préparer l’hôte Docker'), blocks: [
    { type: 'p', text: b('DFIR-IRIS is installed on a dedicated Ubuntu 22.04 VM (or can share the host machine if RAM permits). Assign IP 192.168.44.20.', 'DFIR-IRIS s’installe sur une VM Ubuntu 22.04 dédiée (ou sur la machine hôte si la RAM le permet). Attribuez l’IP 192.168.44.20.') },
    code('50', 'dfir-iris host'),
  ] },
  { type: 'step', n: '4.2', title: b('Clone and configure DFIR-IRIS', 'Cloner et configurer DFIR-IRIS'), blocks: [
    code('52', 'dfir-iris host'),
    { type: 'p', text: b('In the .env file, set the following values:', 'Dans le fichier .env, renseignez les valeurs suivantes :') },
    { type: 'code', lang: 'text', title: '.env', copy: false, code: c['54'] },
  ] },
  { type: 'step', n: '4.3', title: b('Launch DFIR-IRIS', 'Lancer DFIR-IRIS'), blocks: [code('56', 'dfir-iris host')] },
  { type: 'step', n: '4.4', title: b('Access the DFIR-IRIS web UI', 'Accéder à l’interface web DFIR-IRIS'), blocks: [bullets([
    b('Open a browser: https://192.168.44.20', 'Ouvrez un navigateur : https://192.168.44.20'), b('Accept the self-signed certificate.', 'Acceptez le certificat auto-signé.'), b('Login: administrator / IrisAdminP@ss1 (or as set in .env).', 'Connexion : administrator / IrisAdminP@ss1 (ou la valeur définie dans .env).'),
  ])] },
  { type: 'step', n: '4.5', title: b('Create an API key for the Wazuh integration', 'Créer une clé API pour l’intégration Wazuh'), blocks: [
    steps([b('In DFIR-IRIS: click your username (top right) → My Profile.', 'Dans DFIR-IRIS : cliquez sur votre nom (en haut à droite) → My Profile.'), b('Scroll to API Key → Generate/Renew.', 'Descendez jusqu’à API Key → Generate/Renew.'), b('Copy and save the key: you will use it in section 07 (Wazuh-to-IRIS integration).', 'Copiez et conservez la clé : vous l’utiliserez à la section 07 (intégration Wazuh vers IRIS).')]),
    code('65', 'Wazuh server · test the IRIS API'),
  ] },

  { type: 'h2', id: 'windows', text: b('05 · Endpoint agents · Windows', '05 · Agents sur les postes · Windows') },
  { type: 'step', n: '5.1', title: b('Install the Windows 10/11 VM', 'Installer la VM Windows 10/11'), blocks: [
    steps([
      b('Create a new VM: 2 vCPU, 4 GB RAM, 60 GB disk. Mount the Windows ISO.', 'Créez une VM : 2 vCPU, 4 Go de RAM, 60 Go de disque. Montez l’ISO Windows.'),
      b('Complete the Windows installation (skip the product key for evaluation).', 'Terminez l’installation de Windows (sans clé produit pour l’évaluation).'),
      b('Set hostname WIN-ENDPOINT. Assign IP 192.168.44.40.', 'Nommez l’hôte WIN-ENDPOINT. Attribuez l’IP 192.168.44.40.'),
      b('Disable Windows Firewall temporarily during agent setup (re-enable after).', 'Désactivez temporairement le pare-feu Windows pendant l’installation de l’agent (réactivez-le ensuite).'),
      b('Disable Windows Defender real-time protection (lab environment only).', 'Désactivez la protection en temps réel de Windows Defender (environnement de lab uniquement).'),
    ]),
    { type: 'callout', tone: 'warning', title: b('Warning', 'Attention'), text: b('Disabling Defender and Firewall is done ONLY in an isolated lab environment. Never do this on production systems.', 'La désactivation de Defender et du pare-feu se fait UNIQUEMENT dans un lab isolé. Jamais sur des systèmes de production.') },
  ] },
  { type: 'step', n: '5.2', title: b('Install Sysmon', 'Installer Sysmon'), blocks: [
    { type: 'p', text: b('Sysmon (System Monitor) is a Windows system service that logs detailed process creation, network connections and file events to the Windows Event Log, which Wazuh then collects.', 'Sysmon (System Monitor) est un service Windows qui journalise en détail les créations de processus, les connexions réseau et les événements de fichiers dans le journal d’événements Windows, que Wazuh collecte ensuite.') },
    code('77', 'WIN-ENDPOINT · PowerShell (Admin) · download and install', 'powershell'),
    code('79', 'WIN-ENDPOINT · verify Sysmon events', 'powershell'),
  ] },
  { type: 'step', n: '5.3', title: b('Configure additional Windows audit policy', 'Configurer la stratégie d’audit Windows'), blocks: [
    { type: 'p', text: b('Extend Windows logging to capture authentication events, privilege escalation and more:', 'Étendez la journalisation Windows aux authentifications, aux élévations de privilèges, etc. :') },
    code('82', 'WIN-ENDPOINT · PowerShell (Admin)', 'powershell'),
  ] },
  { type: 'step', n: '5.4', title: b('Install the Wazuh agent on Windows', 'Installer l’agent Wazuh sous Windows'), blocks: [code('84', 'WIN-ENDPOINT · PowerShell (Admin)', 'powershell')] },
  { type: 'step', n: '5.5', title: b('Configure the agent to collect Sysmon and Security logs', 'Configurer l’agent pour collecter Sysmon et Security'), blocks: [
    { type: 'p', text: b('Edit the Wazuh agent configuration file to include the Sysmon and Security log channels:', 'Modifiez la configuration de l’agent Wazuh pour inclure les canaux Sysmon et Security :') },
    code('87', 'WIN-ENDPOINT · open ossec.conf', 'powershell'),
    { type: 'p', text: b('Add these blocks to ossec.conf (inside the <ossec_config> tag), then restart the agent:', 'Ajoutez ces blocs dans ossec.conf (dans la balise <ossec_config>), puis redémarrez l’agent :') },
    code('89', 'ossec.conf + restart', 'xml'),
  ] },
  { type: 'step', n: '5.6', title: b('Verify agent enrollment on the Wazuh manager', 'Vérifier l’enrôlement de l’agent sur le gestionnaire Wazuh'), blocks: [code('91', 'Wazuh server')] },

  { type: 'h2', id: 'linux', text: b('06 · Endpoint agents · Linux (Ubuntu)', '06 · Agents sur les postes · Linux (Ubuntu)') },
  { type: 'step', n: '6.1', title: b('Install the Ubuntu 22.04 VM', 'Installer la VM Ubuntu 22.04'), blocks: [
    steps([b('Create a VM: 2 vCPU, 2 GB RAM, 40 GB disk. Mount the Ubuntu 22.04 Server ISO.', 'Créez une VM : 2 vCPU, 2 Go de RAM, 40 Go de disque. Montez l’ISO Ubuntu 22.04 Server.'), b('Complete a minimal installation. Set hostname linux-endpoint.', 'Faites une installation minimale. Nommez l’hôte linux-endpoint.'), b('Assign static IP 192.168.44.50.', 'Attribuez l’IP fixe 192.168.44.50.')]),
    code('97', 'linux-endpoint · netplan'),
  ] },
  { type: 'step', n: '6.2', title: b('Install and configure auditd', 'Installer et configurer auditd'), blocks: [
    { type: 'p', text: b('Auditd provides detailed system-call-level logging on Linux, comparable to Sysmon on Windows.', 'Auditd fournit une journalisation détaillée au niveau des appels système sous Linux, comparable à Sysmon sous Windows.') },
    code('100', 'linux-endpoint'),
    { type: 'p', text: b('Configure audit rules to capture security-relevant events:', 'Configurez les règles d’audit pour capturer les événements utiles à la sécurité :') },
    code('102', 'linux-endpoint · /etc/audit/rules.d/soc-lab.rules'),
  ] },
  { type: 'step', n: '6.3', title: b('Install the Wazuh agent on Linux', 'Installer l’agent Wazuh sous Linux'), blocks: [code('104', 'linux-endpoint')] },
  { type: 'step', n: '6.4', title: b('Configure the agent for auditd and syslog', 'Configurer l’agent pour auditd et syslog'), blocks: [
    { type: 'p', text: b('Edit /var/ossec/etc/ossec.conf to add log collection:', 'Modifiez /var/ossec/etc/ossec.conf pour ajouter la collecte des journaux :') },
    code('107', 'linux-endpoint · ossec.conf + restart'),
  ] },

  { type: 'h2', id: 'integration', text: b('07 · Wazuh ↔ DFIR-IRIS integration', '07 · Intégration Wazuh ↔ DFIR-IRIS') },
  { type: 'p', text: b('This section configures Wazuh to automatically create an incident (case) in DFIR-IRIS whenever a critical or high-severity alert fires. This is the core SOC workflow: SIEM alert → IR platform ticket.', 'Cette section configure Wazuh pour créer automatiquement un incident (cas) dans DFIR-IRIS dès qu’une alerte critique ou élevée se déclenche. C’est le cœur du parcours SOC : alerte SIEM → ticket dans la plateforme de réponse.') },
  { type: 'step', n: '7.1', title: b('Understand the integration mechanism', 'Comprendre le mécanisme d’intégration'), blocks: [
    { type: 'p', text: b('Wazuh supports custom active-response and integration scripts. We use its built-in integration framework to POST alert data to the DFIR-IRIS REST API when rule level >= 10.', 'Wazuh prend en charge des scripts personnalisés de réponse active et d’intégration. Nous utilisons son cadre d’intégration intégré pour envoyer (POST) les alertes à l’API REST de DFIR-IRIS quand le niveau de la règle est >= 10.') },
  ] },
  { type: 'step', n: '7.2', title: b('Create the integration script on the Wazuh manager', 'Créer le script d’intégration sur le gestionnaire Wazuh'), blocks: [
    code('113', 'Wazuh server'),
    { type: 'p', text: b('More details: https://wazuh.com/blog/enhancing-incident-response-with-wazuh-and-dfir-iris-integration/. Paste the following Python script:', 'Plus de détails : https://wazuh.com/blog/enhancing-incident-response-with-wazuh-and-dfir-iris-integration/. Collez le script Python suivant :') },
    code('116a', '/var/ossec/integrations/custom-wazuh_iris.py', 'python'),
    { type: 'p', text: b('Then set the permissions and install the requests library:', 'Puis réglez les droits et installez la bibliothèque requests :') },
    code('116b', 'Wazuh server'),
  ] },
  { type: 'step', n: '7.3', title: b('Register the integration in ossec.conf', 'Déclarer l’intégration dans ossec.conf'), blocks: [
    code('118', 'Wazuh server · ossec.conf + restart'),
    { type: 'callout', tone: 'tip', title: b('Tip', 'Astuce'), text: b('To test the integration immediately: trigger a level-10+ alert (e.g. run a brute-force simulation from Kali), then check the DFIR-IRIS Cases page to confirm a new case was created automatically.', 'Pour tester l’intégration tout de suite : déclenchez une alerte de niveau 10+ (par ex. une simulation de force brute depuis Kali), puis vérifiez dans la page Cases de DFIR-IRIS qu’un cas a été créé automatiquement.') },
  ] },
  { type: 'step', n: '7.4', title: b('DFIR-IRIS: from alert to case to incident', 'DFIR-IRIS : de l’alerte au cas puis à l’incident'), blocks: [
    { type: 'p', text: b('Once a case is created in DFIR-IRIS, analysts can enrich it. Here is the IRIS workflow:', 'Une fois le cas créé dans DFIR-IRIS, les analystes peuvent l’enrichir. Voici le parcours dans IRIS :') },
    { type: 'h3', text: b('1 · View the alert in IRIS', '1 · Voir l’alerte dans IRIS') },
    { type: 'p', text: b('In IRIS go to Alerts (left menu): you will see the alerts coming from Wazuh. Each alert has the status New.', 'Dans IRIS, allez dans Alerts (menu de gauche) : vous verrez les alertes venues de Wazuh. Chaque alerte a le statut New.') },
    { type: 'h3', text: b('2 · Escalate the alert to a case', '2 · Escalader l’alerte en cas') },
    steps([
      b('Click an alert to open it (see https://docs.dfir-iris.org/operations/alerts/).', 'Cliquez sur une alerte pour l’ouvrir (voir https://docs.dfir-iris.org/operations/alerts/).'),
      b('Review the details (rule, agent, MITRE tags).', 'Examinez les détails (règle, agent, tags MITRE).'),
      b('Click “Merge Alert into a new case” (top right of the alert).', 'Cliquez sur « Merge Alert into a new case » (en haut à droite de l’alerte).'),
      b('Fill in: case name (e.g. SSH Brute Force — linux-endpoint), case classification (Intrusion Attempt), assigned to (your analyst user).', 'Renseignez : le nom du cas (par ex. SSH Brute Force — linux-endpoint), la classification (Intrusion Attempt), l’affectation (votre utilisateur analyste).'),
      b('Click Create.', 'Cliquez sur Create.'),
    ]),
    { type: 'h3', text: b('3 · Work the case', '3 · Traiter le cas') },
    { type: 'p', text: b('Once the case is created, you land on the case page with 5 tabs: Summary → Timeline → IOCs → Tasks → Notes.', 'Une fois le cas créé, vous arrivez sur sa page avec 5 onglets : Summary → Timeline → IOCs → Tasks → Notes.') },
    bullets([
      b('Summary: set severity and status (Open / In Progress / Closed).', 'Summary : réglez la gravité et le statut (Open / In Progress / Closed).'),
      b('IOCs: add the attacker IP (192.168.44.30) and any hashes or domains.', 'IOCs : ajoutez l’IP de l’attaquant (192.168.44.30) et les empreintes ou domaines éventuels.'),
      b('Timeline: click Add Event and document each IR step with its timestamp and MITRE technique (e.g. T1110 — Brute Force).', 'Timeline : cliquez sur Add Event et documentez chaque étape de réponse avec son horodatage et sa technique MITRE (par ex. T1110 — Brute Force).'),
      b('Tasks: create a task for each playbook step: Containment (block attacker IP), Eradication (check for unauthorized logins), Recovery (confirm service restored).', 'Tasks : créez une tâche par étape du playbook : Containment (bloquer l’IP de l’attaquant), Eradication (rechercher les connexions non autorisées), Recovery (confirmer le retour du service).'),
      b('Notes: paste your investigation findings.', 'Notes : collez vos constats d’investigation.'),
    ]),
    { type: 'h3', text: b('4 · Close the case', '4 · Clore le cas') },
    steps([b('Set each task status to Done.', 'Passez chaque tâche au statut Done.'), b('Go to Summary → set Case Status to Closed.', 'Allez dans Summary → mettez Case Status à Closed.'), b('Add a closing note with lessons learned.', 'Ajoutez une note de clôture avec les enseignements.')]),
    { type: 'callout', tone: 'checkpoint', title: b('The full SOC loop to practice', 'La boucle SOC complète à pratiquer'), text: b('Wazuh alert → IRIS alert → escalate to case → investigate (IOCs + timeline) → tasks (IR playbook) → close', 'Alerte Wazuh → alerte IRIS → escalade en cas → investigation (IOC + chronologie) → tâches (playbook de réponse) → clôture') },
  ] },

  { type: 'h2', id: 'kali', text: b('08 · Kali Linux · attacker setup', '08 · Kali Linux · préparation de l’attaquant') },
  { type: 'step', n: '8.1', title: b('Import the Kali OVA', 'Importer l’OVA Kali'), blocks: [
    steps([b('Download the Kali Linux OVA from kali.org (VMware or VirtualBox version).', 'Téléchargez l’OVA Kali Linux sur kali.org (version VMware ou VirtualBox).'), b('Import: File → Import Appliance.', 'Importez : File → Import Appliance.'), b('Attach it to the same Host-Only network as the other VMs.', 'Rattachez-la au même réseau Host-Only que les autres VM.'), b('Set IP 192.168.44.30.', 'Réglez l’IP 192.168.44.30.')]),
    code('158', 'Kali'),
  ] },
  { type: 'step', n: '8.2', title: b('Pre-attack checklist', 'Vérifications avant l’attaque'), blocks: [
    { type: 'table', head: [b('#', 'N°'), b('Verification', 'Vérification'), b('Expected result', 'Résultat attendu')], rows: [
      ['1', b('Wazuh dashboard is accessible and showing active agents', 'Le tableau de bord Wazuh est accessible et affiche des agents actifs'), b('2 agents: WIN-ENDPOINT, linux-endpoint', '2 agents : WIN-ENDPOINT, linux-endpoint')],
      ['2', b('DFIR-IRIS is accessible and the API token is set in the integration script', 'DFIR-IRIS est accessible et le jeton API est renseigné dans le script d’intégration'), b('No cases present yet', 'Aucun cas pour l’instant')],
      ['3', b('Kali can reach both endpoints (ping test)', 'Kali joint les deux postes (test ping)'), b('All pings successful', 'Tous les pings réussissent')],
      ['4', b('Wazuh agents are Active on the manager', 'Les agents Wazuh sont Active sur le gestionnaire'), b('Status: Active (green)', 'Statut : Active (vert)')],
      ['5', b('Sysmon running on WIN-ENDPOINT', 'Sysmon tourne sur WIN-ENDPOINT'), 'Get-Service Sysmon64 → Running'],
      ['6', b('Auditd running on linux-endpoint', 'Auditd tourne sur linux-endpoint'), 'systemctl status auditd → active'],
    ] },
    { type: 'question', q: { id: 'p73-precheck', kind: 'evidence', prompt: b('Screenshot: Wazuh dashboard with both agents Active', 'Capture : tableau de bord Wazuh avec les deux agents Active') } },
  ] },

  { type: 'h2', id: 'scenario-1', text: b('09 · Attack scenario 1 · brute force SSH (Linux)', '09 · Scénario d’attaque 1 · force brute SSH (Linux)') },
  scenario([[F.target, '192.168.44.50 (linux-endpoint)'], [F.attacker, '192.168.44.30 (Kali)'], [F.tech, 'T1110.001 — Brute Force: Password Guessing'], [F.alert, b('Wazuh rule 5763: multiple failed SSH login attempts', 'Règle Wazuh 5763 : multiples échecs de connexion SSH')], [F.case_, b('Auto-created at level 10 threshold', 'Créé automatiquement au seuil de niveau 10')]]),
  { type: 'step', n: '1', title: b('Prepare the target (linux-endpoint)', 'Préparer la cible (linux-endpoint)'), blocks: [code('164', 'linux-endpoint')] },
  { type: 'step', n: '2', title: b('Execute the attack (Kali)', 'Lancer l’attaque (Kali)'), blocks: [code('166', 'Kali')] },
  { type: 'step', n: '3', title: b('Observe in the Wazuh dashboard', 'Observer dans le tableau de bord Wazuh'), blocks: [
    steps([b('Open Wazuh dashboard → Threat Hunting → Events.', 'Ouvrez le tableau de bord Wazuh → Threat Hunting → Events.'), b('Filter: agent.name = linux-endpoint AND rule.id = 5763.', 'Filtre : agent.name = linux-endpoint AND rule.id = 5763.'), b('You should see multiple ‘sshd: authentication failed’ events.', 'Vous devez voir plusieurs événements ‘sshd: authentication failed’.'), b('Navigate to Security Alerts: a HIGH alert should be visible.', 'Allez dans Security Alerts : une alerte HIGH doit apparaître.')]),
    code('172', 'Wazuh server'),
  ] },
  { type: 'step', n: '4', title: b('Check DFIR-IRIS', 'Vérifier DFIR-IRIS'), blocks: [steps([
    b('Open DFIR-IRIS: https://192.168.44.20', 'Ouvrez DFIR-IRIS : https://192.168.44.20'), b('Go to Alerts: a new alert should appear: [Wazuh L10+] Multiple authentication failures.', 'Allez dans Alerts : une nouvelle alerte doit apparaître : [Wazuh L10+] Multiple authentication failures.'), b('Escalate it to a case and follow the process in step 7.4.', 'Escaladez-la en cas et suivez la démarche de l’étape 7.4.'),
  ])] },
  { type: 'step', n: '5', title: b('Incident response (using the playbook)', 'Réponse à l’incident (avec le playbook)'), blocks: [
    { type: 'p', text: b('Apply the Blue Team incident response playbook steps:', 'Appliquez les étapes du playbook de réponse aux incidents de la Blue Team :') },
    ir([
      ['1', b('Triage', 'Tri'), b('Confirm brute force: count failed attempts, identify source IP', 'Confirmer la force brute : compter les échecs, identifier l’IP source'), 'Wazuh Dashboard'],
      ['2', b('Containment', 'Confinement'), b('Block attacker IP via iptables or firewall rule', 'Bloquer l’IP de l’attaquant via iptables ou une règle de pare-feu'), 'linux-endpoint CLI'],
      ['2', b('Investigation', 'Investigation'), b('Log sources, queries, evidence collection, timeline reconstruction.', 'Sources de journaux, requêtes, collecte de preuves, reconstitution de la chronologie.'), 'Wazuh Dashboard · linux-endpoint CLI'],
      ['3', b('Eradication', 'Éradication'), b('Check for unauthorized logins (last, wtmp)', 'Rechercher les connexions non autorisées (last, wtmp)'), 'linux-endpoint CLI'],
      ['4', b('Recovery', 'Rétablissement'), b('Export Wazuh alert and add to IRIS case timeline', 'Exporter l’alerte Wazuh et l’ajouter à la chronologie du cas IRIS'), 'DFIR-IRIS'],
      ['5', b('Post-incident', 'Après l’incident'), b('Record attacker IP, timing, outcome in IRIS case', 'Consigner l’IP de l’attaquant, le moment et l’issue dans le cas IRIS'), 'DFIR-IRIS'],
    ]),
    code('179', 'linux-endpoint · containment and checks'),
    { type: 'question', q: { id: 'p73-s1-shot', kind: 'evidence', prompt: b('Screenshots: rule 5763 in Wazuh and the IRIS case', 'Captures : règle 5763 dans Wazuh et le cas IRIS') } },
  ] },

  { type: 'h2', id: 'scenario-2', text: b('10 · Attack scenario 2 · PowerShell malicious download (Windows)', '10 · Scénario d’attaque 2 · téléchargement PowerShell malveillant (Windows)') },
  scenario([[F.target, '192.168.44.40 (WIN-ENDPOINT)'], [F.attacker, b('192.168.44.30 (Kali), serves the payload', '192.168.44.30 (Kali), sert la charge')], [F.tech, 'T1059.001 — Command and Scripting: PowerShell'], [F.alerts, b('Wazuh rules: Sysmon EID 1 (process create), PS script block logging', 'Règles Wazuh : Sysmon EID 1 (création de processus), journalisation des blocs de script PS')], [F.case_, b('Auto-created: suspicious PowerShell execution', 'Créé automatiquement : exécution PowerShell suspecte')]]),
  { type: 'step', n: '1', title: b('Set up the listener on Kali', 'Préparer le serveur sur Kali'), blocks: [code('183', 'Kali')] },
  { type: 'step', n: '2', title: b('Execute the PowerShell download on WIN-ENDPOINT', 'Lancer le téléchargement PowerShell sur WIN-ENDPOINT'), blocks: [code('185', 'WIN-ENDPOINT · PowerShell (non-admin)', 'powershell')] },
  { type: 'step', n: '3', title: b('Observe in Wazuh', 'Observer dans Wazuh'), blocks: [
    bullets([
      b('Dashboard → Security Alerts → filter WIN-ENDPOINT.', 'Tableau de bord → Security Alerts → filtre WIN-ENDPOINT.'),
      b('Look for Sysmon Event ID 1: powershell.exe process creation with suspicious flags (-nop, -w hidden, IEX).', 'Cherchez le Sysmon Event ID 1 : création de powershell.exe avec des options suspectes (-nop, -w hidden, IEX).'),
      b('Look for PowerShell script block log events (Event ID 4104).', 'Cherchez les événements de journalisation des blocs de script PowerShell (Event ID 4104).'),
      b('The Wazuh rule groups ‘sysmon’ and ‘windows_powershell’ should fire.', 'Les groupes de règles Wazuh ‘sysmon’ et ‘windows_powershell’ doivent se déclencher.'),
    ]),
    code('191', 'Wazuh server'),
  ] },
  { type: 'step', n: '4', title: b('Incident response', 'Réponse à l’incident'), blocks: [
    ir([
      ['1', b('Triage', 'Tri'), b('Identify: source process, parent process, command line arguments', 'Identifier : processus source, processus parent, arguments de la ligne de commande'), b('Wazuh + Sysmon logs', 'Wazuh + journaux Sysmon')],
      ['2', b('Investigation', 'Investigation'), b('Retrieve the full PS script block from Windows Event Log ID 4104', 'Récupérer le bloc de script PS complet dans l’Event ID 4104'), 'WIN-ENDPOINT Event Viewer'],
      ['3', b('Containment', 'Confinement'), b('Isolate the endpoint: disable the network adapter or add a firewall block', 'Isoler le poste : désactiver la carte réseau ou ajouter un blocage pare-feu'), 'WIN-ENDPOINT'],
      ['4', b('IOC extraction', 'Extraction des IOC'), b('Extract download URL and destination IP as IOCs', 'Extraire l’URL de téléchargement et l’IP de destination comme IOC'), 'DFIR-IRIS IOC tab'],
      ['5', b('Documentation', 'Documentation'), b('Add timeline event: ‘Suspicious PS execution via IEX’', 'Ajouter à la chronologie : ‘Suspicious PS execution via IEX’'), 'DFIR-IRIS Timeline'],
    ]),
    code('193', 'WIN-ENDPOINT · investigate in PowerShell', 'powershell'),
    { type: 'question', q: { id: 'p73-s2-shot', kind: 'evidence', prompt: b('Screenshots: Sysmon EID 1 / EID 4104 alerts and the IRIS case', 'Captures : alertes Sysmon EID 1 / EID 4104 et le cas IRIS') } },
  ] },

  { type: 'h2', id: 'scenario-3', text: b('11 · Attack scenario 3 · privilege escalation and persistence (Linux)', '11 · Scénario d’attaque 3 · élévation de privilèges et persistance (Linux)') },
  scenario([[F.target, '192.168.44.50 (linux-endpoint)'], [F.tech, b('T1548.001 + T1547: SUID abuse + cron persistence', 'T1548.001 + T1547 : abus SUID + persistance par cron')], [F.pre, b('SSH access to linux-endpoint (gained in scenario 1 or via valid creds)', 'Accès SSH à linux-endpoint (obtenu au scénario 1 ou avec des identifiants valides)')], [F.alerts, b('Wazuh: auditd privilege escalation, cron modification rules', 'Wazuh : règles auditd d’élévation de privilèges et de modification de cron')]]),
  { type: 'step', n: '1', title: b('Simulate privilege escalation via a sudo misconfiguration', 'Simuler une élévation de privilèges par une erreur de sudo'), blocks: [code('197', 'linux-endpoint + Kali')] },
  { type: 'step', n: '2', title: b('Establish persistence via cron', 'Installer une persistance par cron'), blocks: [code('199', 'linux-endpoint · root shell')] },
  { type: 'step', n: '3', title: b('Observe in Wazuh', 'Observer dans Wazuh'), blocks: [
    bullets([
      b('Wazuh should alert on the sudoers file modification (auditd -w /etc/sudoers rule).', 'Wazuh doit alerter sur la modification du fichier sudoers (règle auditd -w /etc/sudoers).'),
      b('The crontab write should trigger the cron-monitoring audit rule.', 'L’écriture dans la crontab doit déclencher la règle d’audit de surveillance de cron.'),
      b('The sudo execution should produce auditd SYSCALL logs captured by Wazuh.', 'L’exécution de sudo doit produire des journaux auditd SYSCALL collectés par Wazuh.'),
    ]),
    code('204', 'Wazuh server'),
  ] },
  { type: 'step', n: '4', title: b('Incident response', 'Réponse à l’incident'), blocks: [
    ir([
      ['1', b('Triage', 'Tri'), b('Confirm who modified sudoers and when', 'Confirmer qui a modifié sudoers et quand'), b('Wazuh / auditd logs', 'Journaux Wazuh / auditd')],
      ['2', b('Eradication', 'Éradication'), b('Remove the malicious sudoers entry and cron job', 'Supprimer l’entrée sudoers et la tâche cron malveillantes'), 'linux-endpoint'],
      ['3', b('Investigation', 'Investigation'), b('Check for other persistence: ~/.bashrc, /etc/profile, systemd units', 'Rechercher d’autres persistances : ~/.bashrc, /etc/profile, unités systemd'), 'linux-endpoint'],
      ['4', b('User review', 'Revue des comptes'), b('Lock or delete the compromised testuser account', 'Verrouiller ou supprimer le compte testuser compromis'), 'linux-endpoint'],
      ['5', b('Document', 'Documentation'), b('MITRE map: T1548.001 + T1547. Add IOCs in DFIR-IRIS.', 'Correspondance MITRE : T1548.001 + T1547. Ajouter les IOC dans DFIR-IRIS.'), 'DFIR-IRIS'],
    ]),
    code('206', 'linux-endpoint · eradication'),
    { type: 'question', q: { id: 'p73-s3-shot', kind: 'evidence', prompt: b('Screenshots: sudoers / crontab alerts and the IRIS case', 'Captures : alertes sudoers / crontab et le cas IRIS') } },
  ] },

  { type: 'h2', id: 'verification', text: b('12 · Verification and SOC workflow summary', '12 · Vérification et synthèse du parcours SOC') },
  { type: 'h3', text: b('End-to-end verification checklist', 'Liste de vérification de bout en bout') },
  { type: 'question', q: { id: 'p73-verify', kind: 'multi', prompt: b('Tick each item you verified', 'Cochez chaque point vérifié'), options: [
    b('1. Wazuh dashboard shows both agents as Active (Dashboard → Agents)', '1. Le tableau de bord Wazuh montre les deux agents Active (Dashboard → Agents)'),
    b('2. Windows Sysmon events appear in Wazuh alerts (Events, filter WIN-ENDPOINT)', '2. Les événements Sysmon Windows apparaissent dans Wazuh (Events, filtre WIN-ENDPOINT)'),
    b('3. Linux auditd events appear in Wazuh alerts (Events, filter linux-endpoint)', '3. Les événements auditd Linux apparaissent dans Wazuh (Events, filtre linux-endpoint)'),
    b('4. DFIR-IRIS accessible and API key working (https://192.168.44.20)', '4. DFIR-IRIS accessible et clé API fonctionnelle (https://192.168.44.20)'),
    b('5. Integration script creates a case on an L10+ alert (IRIS Cases after scenario 1)', '5. Le script d’intégration crée un cas sur une alerte L10+ (Cases IRIS après le scénario 1)'),
    b('6. Scenario 1 (SSH brute force) alert fired (rule 5763)', '6. L’alerte du scénario 1 (force brute SSH) s’est déclenchée (règle 5763)'),
    b('7. Scenario 2 (PS download) alert fired (Sysmon EID 1 + EID 4104)', '7. L’alerte du scénario 2 (téléchargement PS) s’est déclenchée (Sysmon EID 1 + EID 4104)'),
    b('8. Scenario 3 (privesc + persistence) alert fired (auditd rules)', '8. L’alerte du scénario 3 (élévation + persistance) s’est déclenchée (règles auditd)'),
    b('9. All 3 IRIS cases have IOCs documented (IOC tab)', '9. Les 3 cas IRIS ont des IOC documentés (onglet IOC)'),
    b('10. All 3 IRIS cases have timeline entries (Timeline tab)', '10. Les 3 cas IRIS ont des entrées de chronologie (onglet Timeline)'),
  ] } },
  { type: 'h3', text: b('The SOC workflow you have built', 'Le parcours SOC que vous avez construit') },
  { type: 'table', head: [b('Stage', 'Étape'), b('Tool', 'Outil'), b('What happens', 'Ce qui se passe')], rows: [
    [b('1 · Generate', '1 · Générer'), 'Kali Linux', b('Adversary executes attack (brute force, PS download, persistence)', 'L’adversaire exécute l’attaque (force brute, téléchargement PS, persistance)')],
    [b('2 · Detect', '2 · Détecter'), 'Wazuh Agent', b('Sysmon / auditd captures events on the endpoint', 'Sysmon / auditd capturent les événements sur le poste')],
    [b('3 · Collect', '3 · Collecter'), 'Wazuh Manager', b('Agent ships logs → manager correlates → rules fire', 'L’agent envoie les journaux → le gestionnaire corrèle → les règles se déclenchent')],
    [b('4 · Alert', '4 · Alerter'), 'Wazuh Dashboard', b('Analyst sees alert with rule ID, agent, severity', 'L’analyste voit l’alerte avec l’ID de règle, l’agent et la gravité')],
    [b('5 · Ticket', '5 · Ticket'), b('DFIR-IRIS (auto)', 'DFIR-IRIS (auto)'), b('Integration script POSTs to IRIS → case auto-created', 'Le script d’intégration envoie à IRIS → cas créé automatiquement')],
    [b('6 · Investigate', '6 · Enquêter'), b('DFIR-IRIS (analyst)', 'DFIR-IRIS (analyste)'), b('Analyst adds IOCs, timeline, tasks, MITRE tags', 'L’analyste ajoute IOC, chronologie, tâches, tags MITRE')],
    [b('7 · Respond', '7 · Répondre'), b('CLI + IR playbook', 'CLI + playbook'), b('Contain, eradicate, recover following playbook steps', 'Confiner, éradiquer, rétablir selon les étapes du playbook')],
    [b('8 · Close', '8 · Clore'), 'DFIR-IRIS', b('Case closed with lessons learned and post-mortem', 'Cas clos avec enseignements et post-mortem')],
  ] },

  { type: 'h2', id: 'roadmap', text: b('13 · Enhancement roadmap', '13 · Feuille de route d’amélioration') },
  { type: 'p', text: b('Congratulations on completing the foundational Mini SOC. These open-source tools increase your SOC’s capabilities. Each integration with the existing Wazuh + DFIR-IRIS stack is documented in community guides.', 'Bravo, vous avez terminé le Mini SOC de base. Ces outils open source augmentent les capacités de votre SOC. Chaque intégration avec la pile Wazuh + DFIR-IRIS est documentée dans des guides communautaires.') },
  { type: 'table', head: [b('Tool', 'Outil'), b('Role', 'Rôle'), b('Integration with the stack', 'Intégration avec la pile'), b('Resources', 'Ressources')], rows: [
    ['Suricata', 'IDS/IPS/IDPS', b('Wazuh reads Suricata EVE JSON logs natively; alerts appear in the same dashboard', 'Wazuh lit nativement les journaux EVE JSON de Suricata ; les alertes arrivent dans le même tableau de bord'), 'suricata.io — Wazuh docs'],
    ['MISP', b('Threat intel platform', 'Plateforme de renseignement'), b('Wazuh integrates via a MISP module to enrich alerts with IOC context', 'Wazuh s’intègre via un module MISP pour enrichir les alertes avec le contexte des IOC'), 'misp-project.org'],
    ['OpenCTI', 'Cyber Threat Intel', b('The DFIR-IRIS MISP connector works with OpenCTI; feeds TTPs into cases', 'Le connecteur MISP de DFIR-IRIS fonctionne avec OpenCTI ; alimente les cas en TTP'), 'opencti.io'],
    ['Shuffle', 'SOAR', b('Wazuh webhooks trigger Shuffle workflows: auto-block, auto-enrich, auto-ticket', 'Les webhooks Wazuh déclenchent des workflows Shuffle : blocage, enrichissement et ticket automatiques'), 'shuffler.io'],
  ] },
  { type: 'callout', tone: 'tip', title: b('Recommended build order', 'Ordre de construction recommandé'), text: b('(1) Add Suricata to the Linux endpoint → wire it to Wazuh. (2) Deploy MISP → configure the Wazuh MISP integration for IOC enrichment. (3) Add OpenCTI and connect it to MISP. (4) Deploy Shuffle and build your first SOAR playbook to auto-create IRIS cases and block attacker IPs. See P7-4 and P7-5.', '(1) Ajoutez Suricata sur le poste Linux → reliez-le à Wazuh. (2) Déployez MISP → configurez l’intégration MISP de Wazuh pour enrichir les IOC. (3) Ajoutez OpenCTI et connectez-le à MISP. (4) Déployez Shuffle et construisez votre premier playbook SOAR pour créer les cas IRIS et bloquer les IP attaquantes automatiquement. Voir P7-4 et P7-5.') },

  { type: 'h2', id: 'knowledge', text: b('14 · Knowledge check', '14 · Vérification des connaissances') },
  { type: 'p', text: b('Answer the following questions after completing all scenarios:', 'Répondez à ces questions après avoir terminé tous les scénarios :') },
  ...([
    ['q1', 'What is the purpose of Sysmon Event ID 1, and why is it critical for detecting the PowerShell attack in scenario 2?', 'À quoi sert le Sysmon Event ID 1, et pourquoi est-il essentiel pour détecter l’attaque PowerShell du scénario 2 ?'],
    ['q2', 'Explain the difference between Wazuh acting as a SIEM versus acting as an EDR. Which capability did you use in each scenario?', 'Expliquez la différence entre Wazuh utilisé comme SIEM et comme EDR. Quelle capacité avez-vous utilisée dans chaque scénario ?'],
    ['q3', 'In scenario 3, at which MITRE ATT&CK kill-chain stage was the attack stopped by your IR actions? What would have happened next if it had not been stopped?', 'Au scénario 3, à quelle étape de la chaîne MITRE ATT&CK vos actions ont-elles stoppé l’attaque ? Que se serait-il passé ensuite sinon ?'],
    ['q4', 'The Wazuh–DFIR-IRIS integration script uses a level threshold of 10. What is the risk of setting this too low? Too high?', 'Le script d’intégration Wazuh–DFIR-IRIS utilise un seuil de niveau 10. Quel est le risque d’un seuil trop bas ? Trop haut ?'],
    ['q5', 'Name two things you would add to this mini-SOC to detect lateral movement between the Windows and Linux endpoints.', 'Citez deux ajouts à ce mini-SOC pour détecter un mouvement latéral entre les postes Windows et Linux.'],
  ] as const).map(([id, en, fr]): Block => ({ type: 'step', n: id.toUpperCase(), title: b(en, fr), blocks: [{ type: 'question', q: { id: `p73-${id}`, kind: 'long', prompt: b('Your answer', 'Votre réponse') } }] })),

  { type: 'h2', id: 'commands', text: b('A · Quick reference · important commands', 'A · Référence rapide · commandes utiles') },
  code('235', 'Wazuh manager · common commands'),
  code('237', 'DFIR-IRIS · Docker commands'),
  code('239', 'Wazuh agent · Windows (PowerShell as Admin)', 'powershell'),
  code('241', 'Wazuh agent · Linux'),
];
