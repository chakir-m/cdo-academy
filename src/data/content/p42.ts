import type { Block, L10n } from '../types';

// Online version of P4-2-LAB1_Defending_the_Architecture_20261125.01 (commands kept from the handout).
// Inline "# ..." comments after FortiGate commands were moved to their own lines so that Copy gives clean CLI input.
const b = (en: string, fr: string): L10n => ({ en, fr });

export const p42Content: Block[] = [
  { type: 'h2', id: 'overview', text: b('Lab overview', 'Présentation du lab') },
  { type: 'p', text: b('You are the Security Operations Engineer deploying the first line of defense for a corporate network. You will design and enforce firewall segmentation between a DMZ (where attacker-controlled or external-facing systems live) and a protected LAN (where critical servers reside). You then validate your controls with a simulated port scan from the attacker machine, and prove that your logging captures every attempt.', 'Vous êtes l’ingénieur des opérations de sécurité qui déploie la première ligne de défense d’un réseau d’entreprise. Vous allez concevoir et appliquer une segmentation par pare-feu entre une DMZ (où se trouvent les systèmes exposés ou contrôlés par l’attaquant) et un LAN protégé (où se trouvent les serveurs critiques). Vous validez ensuite vos contrôles par un scan de ports simulé depuis la machine attaquante, et prouvez que votre journalisation capture chaque tentative.') },
  { type: 'callout', tone: 'tip', title: b('Core security concept', 'Concept de sécurité central'), text: b('Network segmentation divides a network into isolated zones so that a compromise of one zone does not automatically grant access to another. Firewalls enforce this segmentation at the policy layer. Logging makes the invisible visible: without it, your controls are blind. This lab is your proof of concept for both.', 'La segmentation réseau découpe un réseau en zones isolées pour que la compromission d’une zone ne donne pas automatiquement accès à une autre. Les pare-feu appliquent cette segmentation au niveau des politiques. La journalisation rend visible l’invisible : sans elle, vos contrôles sont aveugles. Ce lab est votre preuve de concept pour les deux.') },
  { type: 'h3', text: b('Learning objectives', 'Objectifs pédagogiques') },
  { type: 'list', items: [
    b('Describe the purpose and layout of a defensible network architecture (DMZ vs. LAN segmentation).', 'Décrire le rôle et l’organisation d’une architecture réseau défendable (segmentation DMZ / LAN).'),
    b('Configure stateful firewall rules on FortiGate to permit only specific traffic between zones.', 'Configurer des règles de pare-feu à états sur FortiGate pour n’autoriser qu’un trafic précis entre zones.'),
    b('Use Nmap to run a stealth SYN scan and interpret the results in the context of firewall controls.', 'Utiliser Nmap pour un scan SYN furtif et interpréter les résultats au regard des contrôles du pare-feu.'),
    b('Enable and interpret FortiGate traffic logs to detect and document reconnaissance activity.', 'Activer et interpréter les journaux de trafic FortiGate pour détecter et documenter une reconnaissance.'),
    b('Explain how segmentation plus logging together form a measurable security control.', 'Expliquer comment segmentation et journalisation forment ensemble un contrôle de sécurité mesurable.'),
  ] },

  { type: 'h2', id: 'scenario', text: b('Scenario and architecture', 'Scénario et architecture') },
  { type: 'p', text: b('Your organization has just spun up a new application server (Ubuntu) on the internal LAN. A penetration testing team (simulated by the Kali machine) sits in the DMZ, the segment reachable by semi-trusted external systems. Configure the FortiGate so that the pen-test team can only reach SSH (port 22) on the Ubuntu server, all other probes are silently dropped, and your SOC can see every blocked attempt in the firewall logs.', 'Votre organisation vient de mettre en service un nouveau serveur d’applications (Ubuntu) sur le LAN interne. Une équipe de tests d’intrusion (simulée par la machine Kali) se trouve dans la DMZ, le segment accessible aux systèmes externes semi-fiables. Configurez le FortiGate pour que l’équipe ne puisse atteindre que SSH (port 22) sur le serveur Ubuntu, que toutes les autres sondes soient rejetées en silence, et que votre SOC voie chaque tentative bloquée dans les journaux du pare-feu.') },
  { type: 'p', text: b('The topology is a classic three-tier segmentation model: an untrusted DMZ, a stateful FortiGate enforcement point, and a protected LAN. There is no direct Layer-2 connectivity between zones: all traffic must cross the firewall.', 'La topologie suit un modèle classique de segmentation en trois niveaux : une DMZ non fiable, un FortiGate à états comme point d’application, et un LAN protégé. Il n’y a aucune connectivité directe de niveau 2 entre les zones : tout le trafic doit traverser le pare-feu.') },
  { type: 'code', lang: 'text', title: 'PNETLab topology', copy: false, code: `┌──────────────┐           ┌────────────────────┐           ┌──────────────┐
│  KALI LINUX  │           │     FORTIGATE      │           │    UBUNTU    │
│  (Attacker)  │◄── DMZ ──►│     (Firewall)     │◄── LAN ──►│   (Target)   │
│ 10.0.10.100  │ port1=DMZ │                    │ port2=LAN │ 10.0.20.100  │
│  /24 subnet  │ 10.0.10.1 │                    │ 10.0.20.1 │  /24 subnet  │
└──────────────┘           └────────────────────┘           └──────────────┘
   ZONE: dmz_zone   VLAN: 10                        ZONE: lan_zone   VLAN: 20
   POLICY: dmz_zone → lan_zone   ALLOW tcp/22 (SSH)   DENY all other` },
  { type: 'table', head: [b('Component', 'Composant'), b('Interface / zone', 'Interface / zone'), b('IP address', 'Adresse IP'), b('Role', 'Rôle')], rows: [
    ['FortiGate', 'port1 (DMZ)', '10.0.10.1/24', b('Default gateway for the DMZ', 'Passerelle par défaut de la DMZ')],
    ['FortiGate', 'port2 (LAN)', '10.0.20.1/24', b('Default gateway for the LAN', 'Passerelle par défaut du LAN')],
    ['Kali Linux', 'eth0 · dmz_zone', '10.0.10.100/24', b('Attacker / pen-test machine', 'Machine attaquante / de test d’intrusion')],
    ['Ubuntu Server', 'eth0 · lan_zone', '10.0.20.100/24', b('Target application server', 'Serveur d’applications cible')],
  ] },

  { type: 'h2', id: 'setup', text: b('Lab setup and prerequisites', 'Mise en place et prérequis') },
  { type: 'list', ordered: true, items: [
    b('Log into the PNETLab web interface (http://<your-pnetlab-ip>) with your credentials.', 'Connectez-vous à l’interface web de PNETLab (http://<your-pnetlab-ip>) avec vos identifiants.'),
    b('Open “Lab 1 — Defending the Architecture” from the course lab library.', 'Ouvrez « Lab 1 — Defending the Architecture » dans la bibliothèque de labs du cours.'),
    b('Start all three nodes: FortiGate-VM, Kali-Attacker, Ubuntu-Target.', 'Démarrez les trois nœuds : FortiGate-VM, Kali-Attacker, Ubuntu-Target.'),
    b('Wait for all nodes to report a green status (about 90 seconds for FortiGate).', 'Attendez que tous les nœuds soient au vert (environ 90 secondes pour le FortiGate).'),
    b('Connect to each node via the web console or SSH before proceeding.', 'Connectez-vous à chaque nœud par la console web ou SSH avant de continuer.'),
  ] },
  { type: 'callout', tone: 'warning', title: b('Before you begin', 'Avant de commencer'), text: b('Complete every item below before Task A. A misconfigured baseline gives misleading results in Tasks B and C.', 'Vérifiez chaque point ci-dessous avant la tâche A. Une base mal configurée donne des résultats trompeurs aux tâches B et C.') },
  { type: 'list', items: [
    b('FortiGate is booted and its GUI is reachable at https://10.0.10.1', 'Le FortiGate a démarré et son interface web répond sur https://10.0.10.1'),
    b('Kali can ping the FortiGate DMZ interface', 'Kali peut pinger l’interface DMZ du FortiGate'),
    b('Ubuntu is running with OpenSSH installed and active', 'Ubuntu tourne avec OpenSSH installé et actif'),
    b('No firewall policy exists yet between dmz_zone and lan_zone', 'Aucune politique n’existe encore entre dmz_zone et lan_zone'),
    b('You have console or SSH access to all three nodes', 'Vous avez un accès console ou SSH aux trois nœuds'),
  ] },
  { type: 'code', lang: 'bash', title: 'Kali · check the DMZ gateway', code: '$ ping -c 3 10.0.10.1' },
  { type: 'code', lang: 'bash', title: 'Ubuntu · install SSH if needed', code: '$ sudo apt update && sudo apt install -y openssh-server && sudo systemctl enable --now ssh' },

  { type: 'h2', id: 'task-a', text: b('Task A · Configure FortiGate firewall policies', 'Tâche A · Configurer les politiques du FortiGate') },
  { type: 'p', text: b('Create two policies: one that explicitly allows only SSH (TCP/22) from the DMZ zone to the LAN zone, and an explicit deny that blocks everything else. This is the segmentation boundary you test in Task B.', 'Créez deux politiques : l’une autorise explicitement uniquement SSH (TCP/22) de la zone DMZ vers la zone LAN, l’autre refuse explicitement tout le reste. C’est la frontière de segmentation que vous testerez à la tâche B.') },
  { type: 'step', n: 'A1', title: b('Configure FortiGate network interfaces', 'Configurer les interfaces réseau du FortiGate'), blocks: [
    { type: 'code', lang: 'bash', title: 'FortiGate CLI', code: `# Connect to FortiGate CLI
$ ssh admin@10.0.10.1
# Verify interfaces are UP
get system interface` },
    { type: 'p', text: b('In the GUI, go to Network → Interfaces and confirm: port1 has IP 10.0.10.1/24 with role DMZ, and port2 has IP 10.0.20.1/24 with role LAN.', 'Dans l’interface web, allez dans Network → Interfaces et vérifiez : port1 a l’IP 10.0.10.1/24 et le rôle DMZ, port2 a l’IP 10.0.20.1/24 et le rôle LAN.') },
  ] },
  { type: 'step', n: 'A2', title: b('Create security zones', 'Créer les zones de sécurité'), blocks: [
    { type: 'p', text: b('Go to Policy & Objects → Zones and create the two zones if they do not exist, or use the CLI:', 'Allez dans Policy & Objects → Zones et créez les deux zones si elles n’existent pas, ou utilisez la CLI :') },
    { type: 'code', lang: 'text', title: 'FortiGate CLI · create zones', code: `config system zone
    edit "dmz_zone"
        set intrazone allow
        set interface "port1"
    next
    edit "lan_zone"
        set intrazone allow
        set interface "port2"
    next
end` },
  ] },
  { type: 'step', n: 'A3', title: b('Create the Allow-SSH firewall policy', 'Créer la politique Allow-SSH'), blocks: [
    { type: 'p', text: b('This is the critical allow rule. Only TCP port 22 is permitted from DMZ to LAN; everything else falls to the deny.', 'C’est la règle d’autorisation critique. Seul le port TCP 22 est permis de la DMZ vers le LAN ; tout le reste tombe dans le refus.') },
    { type: 'code', lang: 'text', title: 'FortiGate CLI · policy 1', code: `# Policy 1: Allow SSH from DMZ to LAN
config firewall policy
    edit 1
        set name "Allow-SSH-DMZ-to-LAN"
        set srcintf "dmz_zone"
        set dstintf "lan_zone"
        set srcaddr "all"
        set dstaddr "all"
        set action accept
        set schedule "always"
        # TCP/22 only
        set service "SSH"
        # Log accepted traffic too
        set logtraffic all
        set status enable
    next
end` },
  ] },
  { type: 'step', n: 'A4', title: b('Create an explicit deny policy with logging', 'Créer une politique de refus explicite avec journalisation'), blocks: [
    { type: 'p', text: b('FortiGate has an implicit deny, but an explicit deny policy lets you log denied traffic, which is essential for Task C.', 'Le FortiGate a un refus implicite, mais une politique de refus explicite permet de journaliser le trafic refusé, ce qui est indispensable à la tâche C.') },
    { type: 'code', lang: 'text', title: 'FortiGate CLI · policy 2', code: `# Policy 2: Explicit DENY all other DMZ -> LAN traffic (with logging)
config firewall policy
    edit 2
        set name "DENY-All-DMZ-to-LAN"
        set srcintf "dmz_zone"
        set dstintf "lan_zone"
        set srcaddr "all"
        set dstaddr "all"
        set action deny
        set schedule "always"
        set service "ALL"
        # CRITICAL: enables deny logs
        set logtraffic all
        # Log on session start
        set logtraffic-start enable
        set status enable
    next
end` },
  ] },
  { type: 'step', n: 'A5', title: b('Verify policy order', 'Vérifier l’ordre des politiques'), blocks: [
    { type: 'p', text: b('On FortiGate the first matching rule wins. Policy 1 (Allow-SSH) must appear before policy 2 (DENY-All).', 'Sur FortiGate, la première règle qui correspond l’emporte. La politique 1 (Allow-SSH) doit apparaître avant la politique 2 (DENY-All).') },
    { type: 'code', lang: 'text', title: 'FortiGate CLI', code: 'show firewall policy' },
    { type: 'output', code: `edit 1 → Allow-SSH-DMZ-to-LAN (action: accept)
edit 2 → DENY-All-DMZ-to-LAN  (action: deny)` },
    { type: 'callout', tone: 'checkpoint', title: b('Task A completion criteria', 'Critères de fin de la tâche A'), text: b('Policy & Objects → Firewall Policy shows Allow-SSH-DMZ-to-LAN (seq 1, accept) and DENY-All-DMZ-to-LAN (seq 2, deny). Take a screenshot of the policy list.', 'Policy & Objects → Firewall Policy affiche Allow-SSH-DMZ-to-LAN (séq. 1, accept) et DENY-All-DMZ-to-LAN (séq. 2, deny). Faites une capture de la liste des politiques.') },
    { type: 'question', q: { id: 'p42-a-shot', kind: 'evidence', prompt: b('Screenshot of the firewall policy list', 'Capture de la liste des politiques du pare-feu') } },
  ] },

  { type: 'h2', id: 'task-b', text: b('Task B · Validate segmentation with an Nmap scan', 'Tâche B · Valider la segmentation avec un scan Nmap') },
  { type: 'p', text: b('From Kali, run a stealth SYN scan across the first 1000 ports of the Ubuntu server, in two phases: a baseline, then after confirming SSH is running, to see port 22 open through the firewall.', 'Depuis Kali, lancez un scan SYN furtif sur les 1000 premiers ports du serveur Ubuntu, en deux temps : une référence, puis après avoir vérifié que SSH tourne, pour voir le port 22 ouvert à travers le pare-feu.') },
  { type: 'callout', tone: 'tip', title: b('What is a SYN scan?', 'Qu’est-ce qu’un scan SYN ?'), text: b('A SYN scan (-sS) sends a TCP SYN packet to each port. An open port answers SYN-ACK, a closed port answers RST, and a filtered port (dropped by the firewall) returns nothing. It is the most common reconnaissance technique: fast, stealthy and hard to tell from normal connection attempts.', 'Un scan SYN (-sS) envoie un paquet TCP SYN à chaque port. Un port ouvert répond SYN-ACK, un port fermé répond RST, et un port filtré (rejeté par le pare-feu) ne renvoie rien. C’est la technique de reconnaissance la plus courante : rapide, discrète et difficile à distinguer de connexions normales.') },
  { type: 'step', n: 'B1', title: b('Open a terminal on Kali Linux', 'Ouvrir un terminal sur Kali Linux'), blocks: [
    { type: 'code', lang: 'bash', title: 'Kali', code: `# Verify Kali can reach the FortiGate DMZ interface
$ ping -c 3 10.0.10.1
# Verify Nmap is installed
$ nmap --version` },
  ] },
  { type: 'step', n: 'B2', title: b('Baseline scan', 'Scan de référence'), blocks: [
    { type: 'p', text: b('Run the scan before confirming SSH is running. It shows the firewall’s deny behaviour: the ports appear filtered (no response).', 'Lancez le scan avant de vérifier que SSH tourne. Il montre le comportement de refus du pare-feu : les ports apparaissent filtrés (aucune réponse).') },
    { type: 'code', lang: 'bash', title: 'Kali', code: `# Stealth SYN scan, ports 1 to 1000 (needs sudo: raw sockets)
# -sS TCP SYN scan · -p 1-1000 first 1000 ports · -v verbose
$ sudo nmap -sS -p 1-1000 -v 10.0.20.100` },
    { type: 'output', code: `Nmap scan report for 10.0.20.100
Host is up (0.0015s latency).
Not shown: 999 filtered tcp ports (no-response)
PORT     STATE     SERVICE
22/tcp   filtered  ssh
Nmap done: 1 IP address (1 host up) scanned in 21.34 seconds` },
  ] },
  { type: 'step', n: 'B3', title: b('Confirm SSH is active on Ubuntu, then re-scan', 'Vérifier que SSH est actif sur Ubuntu, puis rescanner'), blocks: [
    { type: 'code', lang: 'bash', title: 'Ubuntu', code: `$ sudo systemctl start ssh
# Confirm: active (running)
$ sudo systemctl status ssh` },
    { type: 'code', lang: 'bash', title: 'Kali', code: `# -Pn skip host discovery · --reason show why each port state was assigned
$ sudo nmap -sS -p 1-1000 -Pn -v --reason 10.0.20.100` },
    { type: 'output', code: `Nmap scan report for 10.0.20.100
Host is up (0.0012s latency).
Not shown: 999 filtered tcp ports (no-response)
PORT     STATE  SERVICE  REASON
22/tcp   open   ssh      syn-ack ttl 63
Nmap done: 1 IP address (1 host up) scanned in 18.72 seconds` },
    { type: 'callout', tone: 'checkpoint', title: b('Analysis point', 'Point d’analyse'), text: b('Only port 22 is open. 999 ports appear filtered: the FortiGate deny policy drops them silently. To the attacker, the server exists only as an SSH endpoint. This is exactly the effect of correct segmentation.', 'Seul le port 22 est ouvert. 999 ports apparaissent filtrés : la politique de refus du FortiGate les rejette en silence. Pour l’attaquant, le serveur n’existe que comme point d’accès SSH. C’est exactement l’effet d’une segmentation correcte.') },
    { type: 'question', q: { id: 'p42-b-shot', kind: 'evidence', prompt: b('Screenshot of both Nmap results (baseline and after SSH)', 'Capture des deux résultats Nmap (référence et après SSH)') } },
  ] },

  { type: 'h2', id: 'task-c', text: b('Task C · Enable logging and inspect the traffic logs', 'Tâche C · Activer la journalisation et lire les journaux') },
  { type: 'p', text: b('Check logging on both policies, re-run the scan, then confirm in the FortiGate log viewer that every blocked probe is captured. The firewall becomes a visibility tool, not just a silent enforcer.', 'Vérifiez la journalisation des deux politiques, relancez le scan, puis confirmez dans le visualiseur de journaux du FortiGate que chaque sonde bloquée est enregistrée. Le pare-feu devient un outil de visibilité, pas seulement un contrôle silencieux.') },
  { type: 'step', n: 'C1', title: b('Verify logging is enabled on both policies', 'Vérifier la journalisation des deux politiques'), blocks: [
    { type: 'code', lang: 'text', title: 'FortiGate CLI', code: `config firewall policy
    edit 1
        show full-configuration | grep logtraffic
    next
    edit 2
        show full-configuration | grep logtraffic
    next
end` },
    { type: 'output', code: 'set logtraffic all' },
  ] },
  { type: 'step', n: 'C2', title: b('Enable log storage', 'Activer le stockage des journaux'), blocks: [
    { type: 'code', lang: 'text', title: 'FortiGate CLI · local disk', code: `config log disk setting
    set status enable
    set ips-archive enable
    # MB
    set log-quota 1000
end` },
    { type: 'code', lang: 'text', title: 'FortiGate CLI · memory (labs without disk)', code: `config log memory setting
    set status enable
end` },
  ] },
  { type: 'step', n: 'C3', title: b('Re-run the Nmap scan from Kali', 'Relancer le scan Nmap depuis Kali'), blocks: [
    { type: 'code', lang: 'bash', title: 'Kali', code: `# Full scan: generates about 999 deny log entries (--open shows only open ports)
$ sudo nmap -sS -p 1-1000 -Pn -v --open 10.0.20.100
# Optional faster scan (-T4 aggressive timing: faster, noisier)
$ sudo nmap -sS -p 1-1000 -T4 -Pn 10.0.20.100` },
  ] },
  { type: 'step', n: 'C4', title: b('Inspect the logs in FortiGate', 'Examiner les journaux dans le FortiGate'), blocks: [
    { type: 'p', text: b('In the GUI, go to Log & Report → Traffic → Forward Traffic. Filter on source IP 10.0.10.100 (Kali), destination IP 10.0.20.100 (Ubuntu), action Deny and policy DENY-All-DMZ-to-LAN. You should see a flood of deny entries. Or query from the CLI:', 'Dans l’interface web, allez dans Log & Report → Traffic → Forward Traffic. Filtrez sur l’IP source 10.0.10.100 (Kali), l’IP destination 10.0.20.100 (Ubuntu), l’action Deny et la politique DENY-All-DMZ-to-LAN. Vous devez voir une avalanche d’entrées de refus. Ou interrogez depuis la CLI :') },
    { type: 'code', lang: 'text', title: 'FortiGate CLI · denied traffic from Kali', code: `execute log filter reset
execute log filter device 0
execute log filter category traffic
execute log filter field srcip 10.0.10.100
execute log filter field action deny
execute log display` },
    { type: 'output', code: `date=2024-11-15 time=14:23:41 devname="FortiGate-VM"
logid="0000000013" type=traffic subtype=forward level=warning
action=deny policyid=2 policyname="DENY-All-DMZ-to-LAN"
srcip=10.0.10.100 srcport=54312
dstip=10.0.20.100 dstport=80 proto=6 (TCP)
service=HTTP sentbyte=0 rcvdbyte=0 duration=0
msg="Policy dropped"` },
    { type: 'callout', tone: 'tip', title: b('What the logs tell you', 'Ce que disent les journaux'), text: b('Each entry shows the source (the attacker’s IP), the destination port probed, the time and the policy that blocked it. With 999 deny entries from one Nmap run, your SOC would recognise a reconnaissance scan at once, without seeing the attacker’s screen. That is the operational value of logging.', 'Chaque entrée montre la source (l’IP de l’attaquant), le port sondé, l’heure et la politique qui l’a bloqué. Avec 999 refus issus d’un seul scan Nmap, votre SOC reconnaîtrait tout de suite une reconnaissance, sans voir l’écran de l’attaquant. C’est la valeur opérationnelle de la journalisation.') },
    { type: 'question', q: { id: 'p42-c-shot', kind: 'evidence', prompt: b('Screenshot of the filtered deny logs', 'Capture des journaux de refus filtrés') } },
  ] },

  { type: 'h2', id: 'knowledge', text: b('Knowledge check', 'Vérification des connaissances') },
  ...([
    ['q1', 'What is the difference between a filtered port and a closed port in Nmap output, and what does each tell you about the firewall’s behaviour?', 'Quelle est la différence entre un port filtré et un port fermé dans Nmap, et qu’indique chacun sur le comportement du pare-feu ?'],
    ['q2', 'Why is an explicit deny rule with logging more valuable than relying on FortiGate’s implicit deny?', 'Pourquoi une règle de refus explicite avec journalisation vaut-elle mieux que le refus implicite du FortiGate ?'],
    ['q3', 'If an attacker switches to a UDP scan (-sU) instead of a TCP SYN scan (-sS), would your current policy block it? Why or why not?', 'Si l’attaquant passe à un scan UDP (-sU) au lieu d’un scan TCP SYN (-sS), votre politique actuelle le bloque-t-elle ? Pourquoi ?'],
    ['q4', 'In a real SOC, what SIEM rule would you write to alert on the activity you observed in Task C?', 'Dans un vrai SOC, quelle règle SIEM écririez-vous pour alerter sur l’activité observée à la tâche C ?'],
    ['q5', 'What is the principle of least privilege, and how does your firewall policy embody it?', 'Qu’est-ce que le principe du moindre privilège, et comment votre politique de pare-feu l’applique-t-elle ?'],
  ] as const).map(([id, en, fr]): Block => ({ type: 'step', n: id.toUpperCase(), title: b(en, fr), blocks: [{ type: 'question', q: { id: `p42-${id}`, kind: 'long', prompt: b('Your answer', 'Votre réponse') } }] })),

  { type: 'h2', id: 'troubleshooting', text: b('Troubleshooting', 'Dépannage') },
  { type: 'table', head: [b('Symptom', 'Symptôme'), b('Resolution', 'Solution')], rows: [
    [b('Kali cannot ping 10.0.10.1', 'Kali ne pingue pas 10.0.10.1'), b('Check port1 is in dmz_zone, Kali’s IP is in 10.0.10.0/24, and FortiGate port1 is UP.', 'Vérifiez que port1 est dans dmz_zone, que l’IP de Kali est dans 10.0.10.0/24 et que port1 est UP.')],
    [b('Nmap shows “Host down” for Ubuntu', 'Nmap indique « Host down » pour Ubuntu'), b('Use -Pn to skip host discovery. Check ICMP is not blocked, or use -PE.', 'Utilisez -Pn pour ignorer la découverte d’hôte. Vérifiez qu’ICMP n’est pas bloqué, ou utilisez -PE.')],
    [b('Port 22 shows filtered, not open', 'Le port 22 apparaît filtré, pas ouvert'), b('Confirm SSH is running (sudo systemctl status ssh) and the Ubuntu IP matches the policy destination.', 'Vérifiez que SSH tourne (sudo systemctl status ssh) et que l’IP d’Ubuntu correspond à la destination de la politique.')],
    [b('No logs in Log & Report', 'Aucun journal dans Log & Report'), b('Enable log storage (log disk or log memory) and check logtraffic all on both policies.', 'Activez le stockage (log disk ou log memory) et vérifiez logtraffic all sur les deux politiques.')],
    [b('Policy order incorrect', 'Ordre des politiques incorrect'), b('In the GUI (Policy & Objects → Firewall Policy), drag Allow-SSH above DENY-All; in the CLI, use the move command.', 'Dans l’interface (Policy & Objects → Firewall Policy), faites glisser Allow-SSH au-dessus de DENY-All ; en CLI, utilisez la commande move.')],
    [b('All ports show as open', 'Tous les ports apparaissent ouverts'), b('Policy order is wrong (DENY-All must be below Allow-SSH), or check the zone assignment of the interfaces.', 'L’ordre des politiques est faux (DENY-All doit être sous Allow-SSH), ou vérifiez l’affectation des interfaces aux zones.')],
  ] },
  { type: 'callout', tone: 'checkpoint', title: b('Lab summary', 'Synthèse du lab'), text: b('You deployed a defensible network architecture from scratch: FortiGate zones and policies enforcing strict segmentation between a DMZ and a LAN, validated with industry-standard reconnaissance tools, and logging that turns the firewall from a passive blocker into an active detection instrument. A single firewall rule hides an entire server from an attacker, and logging reveals the scan.', 'Vous avez déployé une architecture réseau défendable de zéro : des zones et politiques FortiGate qui imposent une segmentation stricte entre DMZ et LAN, validées avec des outils de reconnaissance standard, et une journalisation qui fait du pare-feu un instrument de détection actif plutôt qu’un simple bloqueur. Une seule règle cache un serveur entier à l’attaquant, et la journalisation révèle le scan.') },
];
