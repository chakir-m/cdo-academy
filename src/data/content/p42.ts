import type { Block, L10n } from '../types';

// Online version of P4-2-LAB1_Defending_the_Architecture_20261125.01 (commands kept from the handout).
// Inline "# ..." comments after FortiGate commands were moved to their own lines so that Copy gives clean CLI input.
const b = (en: string, fr: string): L10n => ({ en, fr });

export const p42Content: Block[] = [
  { type: 'h2', id: 'overview', text: b('Lab overview', 'Présentation du lab') },
  { type: 'p', text: b('You are the Security Operations Engineer deploying the first line of defense for a corporate network. You will design and enforce firewall segmentation between a protected internal LAN (where users and their workstations live) and a DMZ (where the servers exposed to other networks live), with the Internet on a third interface. You then validate your controls with a simulated port scan from an attacker machine inside the LAN, and prove that your logging captures every attempt.', 'Vous êtes l’ingénieur des opérations de sécurité qui déploie la première ligne de défense d’un réseau d’entreprise. Vous allez concevoir et appliquer une segmentation par pare-feu entre un LAN interne protégé (où se trouvent les utilisateurs et leurs postes) et une DMZ (où se trouvent les serveurs exposés aux autres réseaux), avec Internet sur une troisième interface. Vous validez ensuite vos contrôles par un scan de ports simulé depuis une machine attaquante située dans le LAN, et prouvez que votre journalisation capture chaque tentative.') },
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
  { type: 'p', text: b('Your organization has just put a new application server (Ubuntu) in the DMZ. A penetration tester (simulated by the Kali machine) works from the internal LAN, like a compromised employee workstation. The FortiGate also connects to the Internet on port1. Configure the FortiGate so that the LAN can only reach SSH (port 22) on the Ubuntu server, all other probes are silently dropped, and your SOC can see every blocked attempt in the firewall logs.', 'Votre organisation vient de mettre un nouveau serveur d’applications (Ubuntu) en DMZ. Un testeur d’intrusion (simulé par la machine Kali) travaille depuis le LAN interne, comme un poste d’employé compromis. Le FortiGate est aussi relié à Internet sur port1. Configurez le FortiGate pour que le LAN ne puisse atteindre que SSH (port 22) sur le serveur Ubuntu, que toutes les autres sondes soient rejetées en silence, et que votre SOC voie chaque tentative bloquée dans les journaux du pare-feu.') },
  { type: 'p', text: b('The topology is a classic segmentation model: the Internet on port1, a DMZ for servers on port2 and a protected LAN for users on port3, with a stateful FortiGate enforcing every flow between them. There is no direct Layer-2 connectivity between zones: all traffic must cross the firewall.', 'La topologie suit un modèle classique de segmentation : Internet sur port1, une DMZ pour les serveurs sur port2 et un LAN protégé pour les utilisateurs sur port3, avec un FortiGate à états qui contrôle chaque flux entre eux. Il n’y a aucune connectivité directe de niveau 2 entre les zones : tout le trafic doit traverser le pare-feu.') },
  { type: 'code', lang: 'text', title: 'PNETLab topology', copy: false, code: `                        ┌────────────────────┐
                        │      INTERNET      │
                        └─────────┬──────────┘
                                  │ port1 = WAN (DHCP)
┌─────────────┐         ┌─────────┴──────────┐         ┌─────────────┐
│ KALI LINUX  │         │     FORTIGATE      │         │   UBUNTU    │
│ (Attacker)  │◄─ LAN ─►│     (Firewall)     │◄─ DMZ ─►│  (Target)   │
│ 10.0.20.100 │  port3  │                    │  port2  │ 10.0.10.100 │
│ /24 subnet  │10.0.20.1│                    │10.0.10.1│ /24 subnet  │
└─────────────┘         └────────────────────┘         └─────────────┘

 ZONE: lan_zone  VLAN: 20                      ZONE: dmz_zone  VLAN: 10
 POLICY: lan_zone → dmz_zone  ALLOW tcp/22 (SSH)  DENY all other` },
  { type: 'table', head: [b('Component', 'Composant'), b('Interface / zone', 'Interface / zone'), b('IP address', 'Adresse IP'), b('Role', 'Rôle')], rows: [
    ['FortiGate', 'port1 (WAN)', 'DHCP', b('Internet access (licence, updates)', 'Accès Internet (licence, mises à jour)')],
    ['FortiGate', 'port2 (DMZ)', '10.0.10.1/24', b('Default gateway for the DMZ', 'Passerelle par défaut de la DMZ')],
    ['FortiGate', 'port3 (LAN)', '10.0.20.1/24', b('Default gateway for the LAN', 'Passerelle par défaut du LAN')],
    ['Kali Linux', 'eth0 · lan_zone', '10.0.20.100/24', b('Attacker / pen-test machine inside the LAN', 'Machine attaquante / de test d’intrusion dans le LAN')],
    ['Ubuntu Server', 'eth0 · dmz_zone', '10.0.10.100/24', b('Target application server in the DMZ', 'Serveur d’applications cible en DMZ')],
  ] },

  { type: 'h2', id: 'before', text: b('Before you begin · Build the lab environment', 'Avant de commencer · Construire l’environnement du lab') },
  { type: 'p', text: b('This lab runs in PNETLab, a free network emulator that runs as one virtual machine on your computer. Inside it you run three devices: a FortiGate firewall, a Kali Linux attacker and an Ubuntu server. This section installs everything, once, before the lab day. Allow 2 to 3 hours, most of it downloads.', 'Ce lab tourne dans PNETLab, un émulateur réseau gratuit qui s’exécute comme une machine virtuelle sur votre ordinateur. À l’intérieur, vous faites tourner trois équipements : un pare-feu FortiGate, un attaquant Kali Linux et un serveur Ubuntu. Cette section installe tout, une seule fois, avant le jour du lab. Comptez 2 à 3 heures, surtout des téléchargements.') },
  { type: 'callout', tone: 'tip', title: b('Already have a ready PNETLab?', 'Vous avez déjà un PNETLab prêt ?'), text: b('If your professor gives you access to a shared PNETLab server with the lab already built, skip this section and go to “Lab setup and prerequisites”.', 'Si votre professeur vous donne accès à un serveur PNETLab partagé où le lab est déjà construit, passez cette section et allez à « Mise en place et prérequis ».') },
  { type: 'h3', text: b('What your computer needs', 'Ce dont votre ordinateur a besoin') },
  { type: 'table', head: [b('Item', 'Élément'), b('Minimum (PNETLab)', 'Minimum (PNETLab)'), b('Recommended for this lab', 'Recommandé pour ce lab')], rows: [
    [b('Processor', 'Processeur'), b('Intel i5/i7 or AMD equivalent, 4 logical processors, virtualization enabled in the BIOS', 'Intel i5/i7 ou équivalent AMD, 4 processeurs logiques, virtualisation activée dans le BIOS'), b('8 logical processors', '8 processeurs logiques')],
    [b('Memory (RAM)', 'Mémoire (RAM)'), '8 GB', '16 GB'],
    [b('Free disk space', 'Espace disque libre'), '40 GB', '80 GB (SSD)'],
    [b('System', 'Système'), b('Windows 10/11, Linux, or an Intel Mac', 'Windows 10/11, Linux, ou un Mac Intel'), b('Windows 11 or Linux', 'Windows 11 ou Linux')],
  ] },
  { type: 'callout', tone: 'warning', title: b('Apple Silicon Macs (M1 to M4)', 'Mac Apple Silicon (M1 à M4)'), text: b('PNETLab and the FortiGate image are built for Intel/AMD (x86) processors and do not run on Apple Silicon Macs. Use a Windows or Linux PC, or ask your professor for access to a shared server.', 'PNETLab et l’image FortiGate sont conçus pour les processeurs Intel/AMD (x86) et ne tournent pas sur les Mac Apple Silicon. Utilisez un PC Windows ou Linux, ou demandez à votre professeur un accès à un serveur partagé.') },
  { type: 'p', text: b('Sources: the official PNETLab documentation (pnetlab.com → Documentation: Install PNETLab, Hardware requirements, Supported virtualization platforms), the professor’s tested procedure “PNETLab on VMware Workstation: Lab Mode / Secure Mode” (Windows 11), EVE-NG image naming (PNETLab uses the same image folders), Fortinet and Kali documentation.', 'Sources : la documentation officielle de PNETLab (pnetlab.com → Documentation : Install PNETLab, Hardware requirements, Supported virtualization platforms), la procédure testée du professeur « PNETLab sur VMware Workstation : mode Lab / mode Sécurisé » (Windows 11), la convention de nommage des images EVE-NG (PNETLab utilise les mêmes dossiers d’images), les documentations Fortinet et Kali.') },

  { type: 'step', n: '0.1', title: b('Enable virtualization on your computer', 'Activer la virtualisation sur votre ordinateur'), blocks: [
    { type: 'p', text: b('PNETLab runs virtual machines inside a virtual machine (nested virtualization). FortiGate, Kali and Ubuntu run in PNETLab with QEMU/KVM, which needs Intel VT-x (or AMD-V) inside the PNETLab VM. Without it, the nodes start and stop immediately.', 'PNETLab fait tourner des machines virtuelles dans une machine virtuelle (virtualisation imbriquée). FortiGate, Kali et Ubuntu tournent dans PNETLab avec QEMU/KVM, qui a besoin d’Intel VT-x (ou AMD-V) à l’intérieur de la VM PNETLab. Sans cela, les nœuds démarrent puis s’arrêtent aussitôt.') },
    { type: 'list', ordered: true, items: [
      b('All systems: the processor’s virtualization must be on in the BIOS/UEFI. On Windows, open Task Manager → Performance → CPU and check “Virtualization: Enabled”. If it says Disabled, restart, enter the BIOS/UEFI setup (usually F2, F10, F12 or Del at start-up) and enable Intel VT-x (Intel Virtualization Technology) or AMD-V (SVM Mode).', 'Tous les systèmes : la virtualisation du processeur doit être activée dans le BIOS/UEFI. Sous Windows, ouvrez le Gestionnaire des tâches → Performances → Processeur et vérifiez « Virtualisation : Activé ». S’il indique Désactivé, redémarrez, entrez dans le BIOS/UEFI (souvent F2, F10, F12 ou Suppr au démarrage) et activez Intel VT-x (Intel Virtualization Technology) ou AMD-V (SVM Mode).'),
      b('Linux and Intel Mac: nothing else to do. PNETLab installs and runs without problems on VMware (and even on VirtualBox). On Linux, the check below must print a number above 0.', 'Linux et Mac Intel : rien d’autre à faire. PNETLab s’installe et tourne sans problème sur VMware (et même sur VirtualBox). Sous Linux, la vérification ci-dessous doit afficher un nombre supérieur à 0.'),
      b('Windows 11: Windows starts its own hypervisor for Virtualization-Based Security (VBS). While it runs, VMware cannot pass VT-x to PNETLab and shows “Virtualized Intel VT-x/EPT is not supported on this platform” or “Module ‘HV’ power on failed”. Follow step 0.2 to switch Windows to Lab Mode.', 'Windows 11 : Windows lance son propre hyperviseur pour la sécurité basée sur la virtualisation (VBS). Tant qu’il tourne, VMware ne peut pas transmettre VT-x à PNETLab et affiche « Virtualized Intel VT-x/EPT is not supported on this platform » ou « Module ‘HV’ power on failed ». Suivez l’étape 0.2 pour passer Windows en mode Lab.'),
    ] },
    { type: 'code', lang: 'bash', title: 'Linux', code: `$ egrep -c '(vmx|svm)' /proc/cpuinfo` },
  ] },

  { type: 'step', n: '0.2', title: b('Windows 11 only · Switch to Lab Mode with the PowerShell script', 'Windows 11 uniquement · Passer en mode Lab avec le script PowerShell'), blocks: [
    { type: 'p', text: b('The script **PNETLab-LabMode.ps1** (in **Small support files** on this page) switches Windows 11 between Secure Mode (normal use) and Lab Mode (no Windows hypervisor, so VMware can give VT-x to PNETLab). It always saves a backup first and has a restore path. It was tested on Windows 11 Pro 25H2 with VMware Workstation. Linux and Mac users skip this step.', 'Le script **PNETLab-LabMode.ps1** (dans **Petits fichiers d’appui** sur cette page) fait passer Windows 11 du mode Sécurisé (usage normal) au mode Lab (sans hyperviseur Windows, pour que VMware donne VT-x à PNETLab), et inversement. Il enregistre toujours une sauvegarde d’abord et prévoit une restauration. Il a été testé sur Windows 11 Pro 25H2 avec VMware Workstation. Les utilisateurs Linux et Mac passent cette étape.') },
    { type: 'callout', tone: 'warning', title: b('Read this first', 'À lire d’abord'), text: b('Lab Mode turns off Windows security features (Virtualization-Based Security, Memory Integrity, Secure Launch). Use it only while you run PNETLab labs, then go back to Secure Mode (see “After the lab · Back to Secure Mode”). Before any switch, save your BitLocker recovery key somewhere off the computer: the script shows the key and stops until you confirm. Do not do this on a company-managed laptop: ask your IT team, or use a personal or lab computer.', 'Le mode Lab désactive des protections de Windows (sécurité basée sur la virtualisation, intégrité de la mémoire, lancement sécurisé). Utilisez-le seulement pendant les labs PNETLab, puis revenez au mode Sécurisé (voir « Après le lab · Retour au mode Sécurisé »). Avant tout changement, gardez votre clé de récupération BitLocker hors de l’ordinateur : le script affiche la clé et s’arrête jusqu’à votre confirmation. Ne le faites pas sur un ordinateur géré par une entreprise : demandez à votre service informatique, ou utilisez un ordinateur personnel ou de lab.') },
    { type: 'table', head: [b('', ''), b('Secure Mode (normal use)', 'Mode Sécurisé (usage normal)'), b('Lab Mode (PNETLab with QEMU)', 'Mode Lab (PNETLab avec QEMU)')], rows: [
      [b('Windows hypervisor', 'Hyperviseur Windows'), b('Running', 'Actif'), b('Off', 'Arrêté')],
      [b('VBS / Memory Integrity / Secure Launch', 'VBS / Intégrité de la mémoire / Lancement sécurisé'), b('On', 'Activés'), b('Off', 'Désactivés')],
      [b('Enhanced Sign-in Security', 'Connexion renforcée (Windows Hello)'), b('On', 'Activée'), b('Off (face / fingerprint in standard mode)', 'Désactivée (visage / empreinte en mode standard)')],
      [b('VMware “Virtualize Intel VT-x/EPT”', 'VMware « Virtualize Intel VT-x/EPT »'), b('Must be unchecked', 'Doit être décoché'), b('Checked', 'Coché')],
      [b('PNETLab QEMU nodes', 'Nœuds QEMU de PNETLab'), b('Do not run', 'Ne tournent pas'), b('Run with KVM', 'Tournent avec KVM')],
      [b('WSL2, Docker Desktop, Windows Sandbox', 'WSL2, Docker Desktop, Windows Sandbox'), b('Work (if enabled)', 'Fonctionnent (si activés)'), b('Do not work', 'Ne fonctionnent pas')],
    ] },
    { type: 'h3', text: b('Before you start', 'Avant de commencer') },
    { type: 'list', ordered: true, items: [
      b('Download **PNETLab-LabMode.ps1** from Small support files and copy it to a fixed folder, for example C:\\Tools\\.', 'Téléchargez **PNETLab-LabMode.ps1** depuis Petits fichiers d’appui et copiez-le dans un dossier fixe, par exemple C:\\Tools\\.'),
      b('Open PowerShell as administrator (right-click Start → Terminal (Admin)), then allow the script for this window only and unblock it (it came from a download):', 'Ouvrez PowerShell en administrateur (clic droit sur Démarrer → Terminal (Admin)), puis autorisez le script pour cette fenêtre seulement et débloquez-le (il vient d’un téléchargement) :'),
    ] },
    { type: 'code', lang: 'powershell', title: 'Windows · administrator PowerShell', code: `cd C:\\Tools
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force
Unblock-File .\\PNETLab-LabMode.ps1
# Your BitLocker recovery key: write it down or save it off the computer (or aka.ms/myrecoverykey)
manage-bde -protectors -get C:` },
    { type: 'list', ordered: true, items: [
      b('Shut down the PNETLab VM and close VMware Workstation. Close other heavy programs: PNETLab needs 8 GB of RAM.', 'Arrêtez la VM PNETLab et fermez VMware Workstation. Fermez les autres programmes lourds : PNETLab a besoin de 8 Go de RAM.'),
    ] },
    { type: 'h3', text: b('Switch to Lab Mode', 'Passer en mode Lab') },
    { type: 'code', lang: 'powershell', title: 'Windows · administrator PowerShell, in C:\\Tools', code: `.\\PNETLab-LabMode.ps1 -Action Status   # current mode
.\\PNETLab-LabMode.ps1 -Action LabOn    # backup, then Lab Mode` },
    { type: 'list', ordered: true, items: [
      b('LabOn shows the current state, then saves a backup in C:\\VBS-Backup\\<date-time>\\.', 'LabOn affiche l’état actuel, puis enregistre une sauvegarde dans C:\\VBS-Backup\\<date-heure>\\.'),
      b('It shows the BitLocker recovery key. Type YES once it is saved off the computer. BitLocker is then suspended for 2 restarts and resumes by itself.', 'Il affiche la clé de récupération BitLocker. Tapez YES une fois qu’elle est sauvegardée hors de l’ordinateur. BitLocker est alors suspendu pour 2 redémarrages et reprend tout seul.'),
      b('It applies the Lab Mode settings: boot configuration (hypervisorlaunchtype off), registry values, and the Windows features that load the hypervisor (Hyper-V, Virtual Machine Platform, Windows Hypervisor Platform, Sandbox).', 'Il applique les réglages du mode Lab : configuration de démarrage (hypervisorlaunchtype off), valeurs du registre, et les fonctionnalités Windows qui chargent l’hyperviseur (Hyper-V, Plateforme de machine virtuelle, Plateforme de l’hyperviseur Windows, Bac à sable).'),
      b('Check the items it lists in the Windows interface: Windows Security → Device security → Core isolation: Memory integrity Off, Firmware protection Off. If your antivirus uses hardware virtualization (for example Kaspersky → Settings → “Use hardware virtualization”), turn it off.', 'Vérifiez les éléments qu’il liste dans l’interface de Windows : Sécurité Windows → Sécurité de l’appareil → Isolation du noyau : Intégrité de la mémoire désactivée, Protection du microprogramme désactivée. Si votre antivirus utilise la virtualisation matérielle (par exemple Kaspersky → Paramètres → « Utiliser la virtualisation matérielle »), désactivez-la.'),
      b('Answer Y to shut down. This must be a full shutdown, not Restart: wait about 10 seconds, then power on.', 'Répondez Y pour éteindre. Il faut un arrêt complet, pas Redémarrer : attendez environ 10 secondes, puis rallumez.'),
    ] },
    { type: 'callout', tone: 'tip', title: b('Full shutdown, not Restart', 'Arrêt complet, pas Redémarrer'), text: b('After a switch, power off with shutdown /s /t 0, wait about 10 seconds, then power on. The Start-menu “Shut down” can use Fast Startup and keep the old state.', 'Après un changement, éteignez avec shutdown /s /t 0, attendez environ 10 secondes, puis rallumez. Le bouton « Arrêter » du menu Démarrer peut utiliser le démarrage rapide et garder l’ancien état.') },
    { type: 'h3', text: b('Check that Windows is in Lab Mode', 'Vérifier que Windows est en mode Lab') },
    { type: 'code', lang: 'powershell', title: 'Windows · after power-on', code: `.\\PNETLab-LabMode.ps1 -Action Status                                   # expected: LAB MODE
(Get-CimInstance Win32_ComputerSystem).HypervisorPresent               # expected: False
systeminfo | findstr /C:"Virtualization-based security"                # expected: Not enabled` },
    { type: 'p', text: b('In the last lines of systeminfo, the line “A hypervisor has been detected” must be gone.', 'Dans les dernières lignes de systeminfo, la ligne « Un hyperviseur a été détecté » doit avoir disparu.') },
    { type: 'h3', text: b('Without the script (manual procedure, same result)', 'Sans le script (procédure manuelle, même résultat)') },
    { type: 'p', text: b('Use these commands only if you cannot run the script, in an administrator terminal, after saving the BitLocker key. Back up first: the .reg files are what let you undo the change.', 'Utilisez ces commandes seulement si vous ne pouvez pas lancer le script, dans un terminal administrateur, après avoir sauvegardé la clé BitLocker. Sauvegardez d’abord : les fichiers .reg permettent d’annuler le changement.') },
    { type: 'code', lang: 'powershell', title: 'Windows · administrator PowerShell · manual Lab Mode', code: `# 1. Backup
mkdir C:\\VBS-Backup\\manual
bcdedit /export C:\\VBS-Backup\\manual\\bcd-store.bak
reg export "HKLM\\SYSTEM\\CurrentControlSet\\Control\\DeviceGuard" C:\\VBS-Backup\\manual\\DeviceGuard.reg /y
reg export "HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\DeviceGuard" C:\\VBS-Backup\\manual\\Policy-DeviceGuard.reg /y
systeminfo > C:\\VBS-Backup\\manual\\systeminfo.txt
# 2. Suspend BitLocker for 2 restarts
manage-bde -protectors -disable C: -RebootCount 2
# 3. Stop the Windows hypervisor at boot (the last line may say the value does not exist: fine)
bcdedit /set hypervisorlaunchtype off
bcdedit /set vsmlaunchtype off
bcdedit /deletevalue hypervisordebug
# 4. Disable VBS in the registry
reg add "HKLM\\SYSTEM\\CurrentControlSet\\Control\\DeviceGuard" /v EnableVirtualizationBasedSecurity /t REG_DWORD /d 0 /f
reg add "HKLM\\SYSTEM\\CurrentControlSet\\Control\\DeviceGuard" /v RequirePlatformSecurityFeatures /t REG_DWORD /d 0 /f
reg add "HKLM\\SYSTEM\\CurrentControlSet\\Control\\DeviceGuard\\Scenarios\\HypervisorEnforcedCodeIntegrity" /v Enabled /t REG_DWORD /d 0 /f
reg add "HKLM\\SYSTEM\\CurrentControlSet\\Control\\DeviceGuard\\Scenarios\\SystemGuard" /v Enabled /t REG_DWORD /d 0 /f
reg add "HKLM\\SYSTEM\\CurrentControlSet\\Control\\DeviceGuard\\Scenarios\\SecureBiometrics" /v Enabled /t REG_DWORD /d 0 /f
reg add "HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\DeviceGuard" /v EnableVirtualizationBasedSecurity /t REG_DWORD /d 0 /f
reg add "HKLM\\SYSTEM\\CurrentControlSet\\Control\\Lsa" /v LsaCfgFlags /t REG_DWORD /d 0 /f
# 5. Remove the Windows features that load the hypervisor (an error for a feature already off is fine)
dism /online /disable-feature /featurename:Microsoft-Hyper-V-All /norestart
dism /online /disable-feature /featurename:VirtualMachinePlatform /norestart
dism /online /disable-feature /featurename:HypervisorPlatform /norestart
dism /online /disable-feature /featurename:Containers-DisposableClientVM /norestart` },
    { type: 'p', text: b('Step 6, in the Windows interface, before the shutdown: Core isolation → Memory integrity Off, Firmware protection Off, Kernel-mode Hardware-enforced Stack Protection Off (if shown). gpedit.msc → Computer Configuration → Administrative Templates → System → Device Guard → Turn On Virtualization Based Security = Disabled, then gpupdate /force. Settings → Accounts → Sign-in options: turn On “Sign in with an external camera or fingerprint reader” (this turns off Enhanced Sign-in Security). Antivirus hardware virtualization Off. Step 7: full shutdown (shutdown /s /t 0), wait 10 seconds, power on, and check as above.', 'Étape 6, dans l’interface de Windows, avant l’arrêt : Isolation du noyau → Intégrité de la mémoire désactivée, Protection du microprogramme désactivée, Protection de pile appliquée par le matériel en mode noyau désactivée (si affichée). gpedit.msc → Configuration ordinateur → Modèles d’administration → Système → Device Guard → Activer la sécurité basée sur la virtualisation = Désactivé, puis gpupdate /force. Paramètres → Comptes → Options de connexion : activez « Se connecter avec une caméra externe ou un lecteur d’empreintes » (cela désactive la connexion renforcée). Virtualisation matérielle de l’antivirus désactivée. Étape 7 : arrêt complet (shutdown /s /t 0), attendez 10 secondes, rallumez et vérifiez comme ci-dessus.') },
  ] },

  { type: 'step', n: '0.3', title: b('Install VMware Workstation and import the PNETLab virtual machine', 'Installer VMware Workstation et importer la machine virtuelle PNETLab'), blocks: [
    { type: 'list', ordered: true, items: [
      b('Install VMware Workstation Pro (Windows, Linux). It is free for personal use since 2024: download it from the Broadcom support portal (free account): support.broadcom.com → VMware Cloud Foundation → My Downloads → VMware Workstation Pro. Install it with the default options and restart if asked. VMware is officially supported by PNETLab (Workstation/Player 12.5 or later, ESXi 6.0 or later).', 'Installez VMware Workstation Pro (Windows, Linux). Il est gratuit pour un usage personnel depuis 2024 : téléchargez-le depuis le portail Broadcom (compte gratuit) : support.broadcom.com → VMware Cloud Foundation → My Downloads → VMware Workstation Pro. Installez-le avec les options par défaut et redémarrez si demandé. VMware est officiellement pris en charge par PNETLab (Workstation/Player 12.5 ou plus, ESXi 6.0 ou plus).'),
      b('Go to pnetlab.com → Download and download the latest PNETLab .ova file (about 2 GB; version 4.2.10 at the time of writing).', 'Allez sur pnetlab.com → Download et téléchargez le dernier fichier .ova de PNETLab (environ 2 Go ; version 4.2.10 au moment de la rédaction).'),
      b('In VMware: File → Open → choose the .ova → Import.', 'Dans VMware : File → Open → choisissez le .ova → Import.'),
      b('Before the first start (VM powered off), change the VM settings as in the table below.', 'Avant le premier démarrage (VM éteinte), modifiez les réglages de la VM comme dans le tableau ci-dessous.'),
    ] },
    { type: 'table', head: [b('VMware setting', 'Réglage VMware'), b('Value', 'Valeur')], rows: [
      [b('Memory', 'Mémoire'), b('8 GB for this lab (6 GB is the PNETLab minimum), and not more than your free RAM', '8 Go pour ce lab (6 Go est le minimum de PNETLab), et pas plus que votre RAM libre')],
      [b('Processors', 'Processeurs'), b('4 to 6 processors', '4 à 6 processeurs')],
      [b('Nested virtualization', 'Virtualisation imbriquée'), b('Tick “Virtualize Intel VT-x/EPT or AMD-V/RVI”. On Windows 11 this works only in Lab Mode (step 0.2).', 'Cochez « Virtualize Intel VT-x/EPT or AMD-V/RVI ». Sous Windows 11, cela ne fonctionne qu’en mode Lab (étape 0.2).')],
      [b('Network adapter', 'Carte réseau'), b('NAT', 'NAT')],
    ] },
    { type: 'callout', tone: 'tip', title: b('Why 8 GB?', 'Pourquoi 8 Go ?'), text: b('Inside PNETLab, this lab needs about 2 GB for FortiGate, 2 GB for Kali and 1 to 2 GB for Ubuntu, plus PNETLab itself.', 'Dans PNETLab, ce lab demande environ 2 Go pour le FortiGate, 2 Go pour Kali et 1 à 2 Go pour Ubuntu, plus PNETLab lui-même.') },
    { type: 'p', text: b('Linux or Intel Mac without VMware: VirtualBox 7.x also works (File → Import Appliance, 4 CPUs, 8192 MB, tick “Enable Nested VT-x/AMD-V”, or run VBoxManage modifyvm "PNETLab" --nested-hw-virt on with the VM off). It is slower and not on PNETLab’s official list, so prefer VMware.', 'Linux ou Mac Intel sans VMware : VirtualBox 7.x fonctionne aussi (Fichier → Importer un appareil virtuel, 4 CPU, 8192 Mo, cochez « Activer VT-x/AMD-V imbriqué », ou lancez VBoxManage modifyvm "PNETLab" --nested-hw-virt on VM éteinte). C’est plus lent et absent de la liste officielle de PNETLab : préférez VMware.') },
  ] },

  { type: 'step', n: '0.4', title: b('First start and first login', 'Premier démarrage et première connexion'), blocks: [
    { type: 'list', ordered: true, items: [
      b('Start the VM. When it has booted, its console shows the IP address of the box.', 'Démarrez la VM. Une fois démarrée, sa console affiche l’adresse IP de la box.'),
      b('Log in on the console with root / pnet. A short setup wizard starts: set a new root password, keep the default answers if you are not sure (address by DHCP, no proxy).', 'Connectez-vous dans la console avec root / pnet. Un court assistant démarre : définissez un nouveau mot de passe root, gardez les réponses par défaut en cas de doute (adresse par DHCP, pas de proxy).'),
      b('On your computer, open a browser at http://<box-IP> (the address shown on the console).', 'Sur votre ordinateur, ouvrez un navigateur sur http://<IP-de-la-box> (l’adresse affichée dans la console).'),
      b('Choose the mode. Offline mode needs no internet and no account: log in with admin / pnet. Online mode needs internet and a free account (Sign Up, then confirm the email) and gives access to the PNETLab Store. Offline mode is enough for this lab.', 'Choisissez le mode. Le mode Offline n’a besoin ni d’internet ni de compte : connectez-vous avec admin / pnet. Le mode Online demande internet et un compte gratuit (Sign Up, puis confirmation par e-mail) et donne accès au PNETLab Store. Le mode Offline suffit pour ce lab.'),
    ] },
    { type: 'p', text: b('To copy images into PNETLab, install WinSCP (Windows) or FileZilla (Windows, Linux, Mac) and connect with SFTP, port 22, user root and your new root password, to the box IP. In the steps below, run commands on the PNETLab console or in an SSH session to the box (ssh root@<box-IP>).', 'Pour copier les images dans PNETLab, installez WinSCP (Windows) ou FileZilla (Windows, Linux, Mac) et connectez-vous en SFTP, port 22, utilisateur root et votre nouveau mot de passe root, à l’IP de la box. Dans les étapes suivantes, lancez les commandes dans la console de PNETLab ou dans une session SSH vers la box (ssh root@<IP-de-la-box>).') },
    { type: 'p', text: b('Check that KVM works inside PNETLab before adding images (console or SSH):', 'Vérifiez que KVM fonctionne dans PNETLab avant d’ajouter les images (console ou SSH) :') },
    { type: 'code', lang: 'bash', title: 'PNETLab · KVM check', code: `$ egrep -c vmx /proc/cpuinfo     # greater than 0 (svm on AMD)
$ kvm-ok                         # "KVM acceleration can be used"
$ ip a                           # IP address of pnet0` },
    { type: 'callout', tone: 'tip', title: b('How images work in PNETLab', 'Comment fonctionnent les images dans PNETLab'), text: b('Each image is a folder in /opt/unetlab/addons/qemu/ whose name starts with the device type (fortinet- for FortiGate, linux- for any Linux), and its disk is named virtioa.qcow2. After copying an image, always run fixpermissions.', 'Chaque image est un dossier dans /opt/unetlab/addons/qemu/ dont le nom commence par le type d’équipement (fortinet- pour FortiGate, linux- pour tout Linux), et son disque s’appelle virtioa.qcow2. Après avoir copié une image, lancez toujours fixpermissions.') },
  ] },

  { type: 'callout', tone: 'tip', title: b('Two ways to add the images', 'Deux façons d’ajouter les images'), text: b('Option A (steps 0.5 to 0.7): download each image from its official website. Option B (step 0.8): download FortiGate, Kali and a switch directly inside PNETLab with the community tool ishare2. Ubuntu Server always follows step 0.7.', 'Option A (étapes 0.5 à 0.7) : téléchargez chaque image depuis son site officiel. Option B (étape 0.8) : téléchargez FortiGate, Kali et un switch directement dans PNETLab avec l’outil communautaire ishare2. Ubuntu Server suit toujours l’étape 0.7.') },
  { type: 'step', n: '0.5', title: b('Option A · Add the FortiGate image', 'Option A · Ajouter l’image FortiGate'), blocks: [
    { type: 'list', ordered: true, items: [
      b('Create a free account on support.fortinet.com (FortiCloud). It is also used for the free trial licence.', 'Créez un compte gratuit sur support.fortinet.com (FortiCloud). Il sert aussi pour la licence d’essai gratuite.'),
      b('Go to Support → VM Images (or Support → Firmware Download), product FortiGate, platform KVM, and download the newest FortiOS 7.x file named like FGT_VM64_KVM-v7.x.x…FORTINET.out.kvm.zip.', 'Allez dans Support → VM Images (ou Support → Firmware Download), produit FortiGate, plateforme KVM, et téléchargez le fichier FortiOS 7.x le plus récent, nommé comme FGT_VM64_KVM-v7.x.x…FORTINET.out.kvm.zip.'),
      b('On the box, create the folder, copy the zip into it with WinSCP or FileZilla, then run:', 'Sur la box, créez le dossier, copiez-y le zip avec WinSCP ou FileZilla, puis lancez :'),
    ] },
    { type: 'code', lang: 'bash', title: 'PNETLab console · FortiGate image', code: `mkdir -p /opt/unetlab/addons/qemu/fortinet-FGT-v7
# copy the FGT_VM64_KVM ... .zip file into this folder, then:
cd /opt/unetlab/addons/qemu/fortinet-FGT-v7
unzip FGT_VM64_KVM-*.zip
mv fortios.qcow2 virtioa.qcow2
rm -f FGT_VM64_KVM-*.zip
/opt/unetlab/wrappers/unl_wrapper -a fixpermissions` },
    { type: 'callout', tone: 'warning', title: b('FortiGate trial licence', 'Licence d’essai FortiGate'), text: b('Since FortiOS 7.2.1 the FortiGate-VM has a free permanent trial licence, activated with your FortiCloud account (one per account). Its limits: 1 CPU, 2 GB of memory, at most 3 interfaces, 3 firewall policies and 3 routes. That is enough for this lab (2 policies). Activation needs internet once: see step 0.9.', 'Depuis FortiOS 7.2.1, le FortiGate-VM dispose d’une licence d’essai permanente gratuite, activée avec votre compte FortiCloud (une par compte). Ses limites : 1 CPU, 2 Go de mémoire, au plus 3 interfaces, 3 politiques de pare-feu et 3 routes. C’est suffisant pour ce lab (2 politiques). L’activation demande internet une fois : voir l’étape 0.9.') },
  ] },

  { type: 'step', n: '0.6', title: b('Option A · Add the Kali Linux image', 'Option A · Ajouter l’image Kali Linux'), blocks: [
    { type: 'p', text: b('Kali publishes a ready-made QEMU disk. Go to kali.org → Get Kali → Virtual Machines → QEMU, and download kali-linux-<version>-qemu-amd64.7z. Extract it on your computer (7-Zip), copy the .qcow2 file into the folder below, then:', 'Kali publie un disque QEMU prêt à l’emploi. Allez sur kali.org → Get Kali → Virtual Machines → QEMU et téléchargez kali-linux-<version>-qemu-amd64.7z. Extrayez-le sur votre ordinateur (7-Zip), copiez le fichier .qcow2 dans le dossier ci-dessous, puis :') },
    { type: 'code', lang: 'bash', title: 'PNETLab console · Kali image', code: `mkdir -p /opt/unetlab/addons/qemu/linux-kali-qemu
# copy kali-linux-<version>-qemu-amd64.qcow2 into this folder, then:
cd /opt/unetlab/addons/qemu/linux-kali-qemu
mv kali-linux-*-qemu-amd64.qcow2 virtioa.qcow2
/opt/unetlab/wrappers/unl_wrapper -a fixpermissions` },
    { type: 'p', text: b('Kali login: kali / kali. Nmap is already installed.', 'Connexion Kali : kali / kali. Nmap est déjà installé.') },
  ] },

  { type: 'step', n: '0.7', title: b('Add the Ubuntu Server image (installed from the ISO)', 'Ajouter l’image Ubuntu Server (installée depuis l’ISO)'), blocks: [
    { type: 'p', text: b('Download the Ubuntu Server 24.04 LTS ISO from ubuntu.com → Download → Ubuntu Server. The image is built once from the ISO, following the official procedure:', 'Téléchargez l’ISO Ubuntu Server 24.04 LTS sur ubuntu.com → Download → Ubuntu Server. L’image est construite une fois depuis l’ISO, selon la procédure officielle :') },
    { type: 'code', lang: 'bash', title: 'PNETLab console · prepare the Ubuntu image', code: `mkdir -p /opt/unetlab/addons/qemu/linux-ubuntu-server-24.04
# copy ubuntu-24.04.x-live-server-amd64.iso into this folder (no spaces in the name), then:
cd /opt/unetlab/addons/qemu/linux-ubuntu-server-24.04
mv ubuntu-24.04*-live-server-amd64.iso cdrom.iso
/opt/qemu/bin/qemu-img create -f qcow2 virtioa.qcow2 20G
/opt/unetlab/wrappers/unl_wrapper -a fixpermissions` },
    { type: 'list', ordered: true, items: [
      b('In PNETLab, create a temporary lab, add one node from the image linux-ubuntu-server-24.04 (2 CPU, 2048 MB, console VNC), and connect it to a Management(Cloud0) network so the installer has internet.', 'Dans PNETLab, créez un lab temporaire, ajoutez un nœud depuis l’image linux-ubuntu-server-24.04 (2 CPU, 2048 Mo, console VNC) et reliez-le à un réseau Management(Cloud0) pour que l’installateur ait internet.'),
      b('Start the node, open its console and install Ubuntu with the default answers. On the SSH screen, tick “Install OpenSSH server”. Create the user you will use in the lab.', 'Démarrez le nœud, ouvrez sa console et installez Ubuntu avec les réponses par défaut. Sur l’écran SSH, cochez « Install OpenSSH server ». Créez l’utilisateur que vous utiliserez dans le lab.'),
      b('When the install has finished and the node has rebooted, shut it down (sudo poweroff).', 'Quand l’installation est finie et que le nœud a redémarré, éteignez-le (sudo poweroff).'),
      b('Find the lab ID (Lab details in the left menu) and the node ID (right-click the node). The admin user uses pod 0. Then save the installation into the image:', 'Relevez l’ID du lab (Lab details dans le menu de gauche) et l’ID du nœud (clic droit sur le nœud). L’utilisateur admin utilise le pod 0. Puis enregistrez l’installation dans l’image :'),
    ] },
    { type: 'code', lang: 'bash', title: 'PNETLab console · save the installed Ubuntu as the image', code: `cd /opt/unetlab/tmp/0/<lab-id>/<node-id>/
/opt/qemu/bin/qemu-img commit virtioa.qcow2
rm -f /opt/unetlab/addons/qemu/linux-ubuntu-server-24.04/cdrom.iso
/opt/unetlab/wrappers/unl_wrapper -a fixpermissions` },
    { type: 'p', text: b('You can now delete the temporary lab. Every new Ubuntu node starts from the installed system with OpenSSH.', 'Vous pouvez maintenant supprimer le lab temporaire. Chaque nouveau nœud Ubuntu démarre sur le système installé avec OpenSSH.') },
  ] },

  { type: 'step', n: '0.8', title: b('Option B · Get FortiGate, Kali and a switch with ishare2', 'Option B · Obtenir FortiGate, Kali et un switch avec ishare2'), blocks: [
    { type: 'p', text: b('ishare2 is a free command-line tool, made by the community for PNETLab and EVE-NG (github.com/ishare2-org/ishare2-cli), that searches and downloads ready-made images straight into the right folder. The PNETLab box needs internet. Run the commands as root on the PNETLab console or over SSH.', 'ishare2 est un outil gratuit en ligne de commande, créé par la communauté pour PNETLab et EVE-NG (github.com/ishare2-org/ishare2-cli), qui recherche et télécharge des images prêtes à l’emploi directement dans le bon dossier. La box PNETLab doit avoir internet. Lancez les commandes en root dans la console de PNETLab ou en SSH.') },
    { type: 'code', lang: 'bash', title: 'PNETLab console · install ishare2', code: `curl https://ishare2.sh/install | sh
# or: wget -qO- https://ishare2.sh/install | sh
ishare2 upgrade` },
    { type: 'p', text: b('Search, note the ID number of the image in the list, then pull it with that ID. Images are of type qemu (full virtual machines), bin (Cisco IOL) or dynamips.', 'Recherchez, notez le numéro (ID) de l’image dans la liste, puis téléchargez-la avec cet ID. Les images sont de type qemu (machines virtuelles complètes), bin (Cisco IOL) ou dynamips.') },
    { type: 'code', lang: 'bash', title: 'PNETLab console · FortiGate, Kali and a switch', code: `# FortiGate: prefer a FortiOS 7.x image
ishare2 search qemu fortinet
ishare2 pull qemu <ID>

# Kali Linux
ishare2 search qemu kali
ishare2 pull qemu <ID>

# Layer-2 switch (for example Cisco vIOS-L2)
ishare2 search qemu viosl2
ishare2 pull qemu <ID>

# Check what is installed, then fix the permissions (not done automatically)
ishare2 installed all
ishare2 fix permissions` },
    { type: 'list', items: [
      b('ishare2 places each image in /opt/unetlab/addons/qemu/ with the right folder name: the images appear in the node list straight away.', 'ishare2 place chaque image dans /opt/unetlab/addons/qemu/ avec le bon nom de dossier : les images apparaissent aussitôt dans la liste des nœuds.'),
      b('FortiGate from ishare2: FortiOS 7.2.1 and later still need the free trial licence (step 0.9). Older images start with the built-in 15-day evaluation and need no account.', 'FortiGate depuis ishare2 : FortiOS 7.2.1 et plus demandent toujours la licence d’essai gratuite (étape 0.9). Les images plus anciennes démarrent avec l’évaluation intégrée de 15 jours et ne demandent pas de compte.'),
      b('Kali from ishare2: the login is shown in the image name or its description (usually kali / kali or root / toor).', 'Kali depuis ishare2 : l’identifiant figure dans le nom de l’image ou sa description (souvent kali / kali ou root / toor).'),
      b('Downloads can hit a daily quota: if a pull fails, try again later.', 'Les téléchargements peuvent atteindre un quota journalier : si un téléchargement échoue, réessayez plus tard.'),
    ] },
    { type: 'callout', tone: 'warning', title: b('Licences and trust', 'Licences et confiance'), text: b('ishare2 is not made by PNETLab, Fortinet, Cisco or Kali. It shares copies of vendor images, and the vendors’ licence terms still apply to them: use them only for learning in this course. Option A (official downloads) is always the safest route. As with any script piped into a shell, install it only on your lab box.', 'ishare2 n’est édité ni par PNETLab, ni par Fortinet, Cisco ou Kali. Il partage des copies d’images d’éditeurs, dont les licences s’appliquent toujours : utilisez-les uniquement pour l’apprentissage dans ce cours. L’option A (téléchargements officiels) reste toujours la voie la plus sûre. Comme pour tout script lancé directement dans un shell, installez-le uniquement sur votre box de lab.') },
  ] },

  { type: 'step', n: '0.9', title: b('Build the LAB1 topology', 'Construire la topologie du LAB1'), blocks: [
    { type: 'list', ordered: true, items: [
      b('In PNETLab, create a folder and a new lab named “Lab 1 — Defending the Architecture”.', 'Dans PNETLab, créez un dossier et un nouveau lab nommé « Lab 1 — Defending the Architecture ».'),
      b('Add three nodes (right-click on the canvas → Node, or the + button): FortiGate-VM from the Fortinet FortiGate template (1 CPU, 2048 MB, 4 interfaces); Kali-Attacker from linux-kali-qemu (2 CPU, 2048 to 4096 MB, console VNC); Ubuntu-Target from linux-ubuntu-server-24.04 (1 CPU, 2048 MB).', 'Ajoutez trois nœuds (clic droit sur le canevas → Node, ou le bouton +) : FortiGate-VM depuis le modèle Fortinet FortiGate (1 CPU, 2048 Mo, 4 interfaces) ; Kali-Attacker depuis linux-kali-qemu (2 CPU, 2048 à 4096 Mo, console VNC) ; Ubuntu-Target depuis linux-ubuntu-server-24.04 (1 CPU, 2048 Mo).'),
      b('Add two internal networks (type bridge) named DMZ and LAN, and one Management(Cloud0) network named Internet.', 'Ajoutez deux réseaux internes (type bridge) nommés DMZ et LAN, et un réseau Management(Cloud0) nommé Internet.'),
      b('Connect: FortiGate port1 → Internet (licence and updates), FortiGate port2 → DMZ, FortiGate port3 → LAN, Ubuntu eth0 → DMZ, Kali eth0 → LAN.', 'Reliez : FortiGate port1 → Internet (licence et mises à jour), FortiGate port2 → DMZ, FortiGate port3 → LAN, Ubuntu eth0 → DMZ, Kali eth0 → LAN.'),
      b('Optional, with a switch image (step 0.8): add a switch node (for example vIOS-L2) and connect FortiGate port3 and Kali eth0 to it instead of the LAN network. Its ports are in VLAN 1 by default, so traffic passes with no configuration. PNETLab’s bridge networks already act as simple switches.', 'Facultatif, avec une image de switch (étape 0.8) : ajoutez un nœud switch (par exemple vIOS-L2) et reliez-y FortiGate port3 et Kali eth0 au lieu du réseau LAN. Ses ports sont dans le VLAN 1 par défaut, le trafic passe donc sans configuration. Les réseaux bridge de PNETLab se comportent déjà comme des switchs simples.'),
      b('Start the nodes and wait for green status.', 'Démarrez les nœuds et attendez le statut vert.'),
    ] },
    { type: 'p', text: b('FortiGate first login (console): user admin, empty password, then choose a new password. Give port1 (Internet) an address by DHCP and activate the trial licence; the FortiGate reboots:', 'Première connexion au FortiGate (console) : utilisateur admin, mot de passe vide, puis choisissez un nouveau mot de passe. Donnez à port1 (Internet) une adresse par DHCP et activez la licence d’essai ; le FortiGate redémarre :') },
    { type: 'code', lang: 'text', title: 'FortiGate CLI · internet on port1 and trial licence', code: `config system interface
    edit port1
        set mode dhcp
        set allowaccess ping
    next
end
execute vm-license-options account-id <your-forticloud-email>
execute vm-license-options account-password <your-forticloud-password>
execute vm-license` },
    { type: 'p', text: b('After the reboot, give port2 (DMZ) and port3 (LAN) their lab addresses and roles (Task A starts by checking them):', 'Après le redémarrage, donnez à port2 (DMZ) et port3 (LAN) leurs adresses et rôles du lab (la tâche A commence par les vérifier) :') },
    { type: 'code', lang: 'text', title: 'FortiGate CLI · DMZ and LAN interfaces', code: `config system interface
    edit port2
        set mode static
        set ip 10.0.10.1 255.255.255.0
        set allowaccess ping
        set role dmz
        set alias DMZ
    next
    edit port3
        set mode static
        set ip 10.0.20.1 255.255.255.0
        set allowaccess ping https ssh
        set role lan
        set alias LAN
    next
end` },
    { type: 'p', text: b('Kali (open its VNC console, log in kali / kali, open a terminal). Find the connection name with the first command, then set the address:', 'Kali (ouvrez sa console VNC, connectez-vous kali / kali, ouvrez un terminal). Trouvez le nom de la connexion avec la première commande, puis réglez l’adresse :') },
    { type: 'code', lang: 'bash', title: 'Kali · static address in the LAN', code: `$ nmcli connection show
$ sudo nmcli connection modify "Wired connection 1" ipv4.method manual ipv4.addresses 10.0.20.100/24 ipv4.gateway 10.0.20.1
$ sudo nmcli connection up "Wired connection 1"
$ ip -br addr` },
    { type: 'p', text: b('Ubuntu: find the interface name (often ens3), then replace the content of the netplan file and apply it:', 'Ubuntu : trouvez le nom de l’interface (souvent ens3), puis remplacez le contenu du fichier netplan et appliquez-le :') },
    { type: 'code', lang: 'bash', title: 'Ubuntu · static address in the DMZ', code: `$ ip -br link
$ sudo nano /etc/netplan/50-cloud-init.yaml` },
    { type: 'code', lang: 'yaml', title: '/etc/netplan/50-cloud-init.yaml', code: `network:
  version: 2
  ethernets:
    ens3:
      dhcp4: false
      addresses: [10.0.10.100/24]
      routes:
        - to: default
          via: 10.0.10.1` },
    { type: 'code', lang: 'bash', title: 'Ubuntu', code: `$ sudo netplan apply
$ ip -br addr
$ systemctl status ssh` },
    { type: 'callout', tone: 'checkpoint', title: b('Environment ready', 'Environnement prêt'), text: b('FortiGate is licensed (port1 has an Internet address) and answers on 10.0.10.1 and 10.0.20.1, Kali has 10.0.20.100, Ubuntu has 10.0.10.100 with SSH running. Continue with “Lab setup and prerequisites”. Tip: in PNETLab, keep the nodes’ disks (do not “wipe” them) so your work survives a restart.', 'Le FortiGate est licencié (port1 a une adresse Internet) et répond sur 10.0.10.1 et 10.0.20.1, Kali a 10.0.20.100, Ubuntu a 10.0.10.100 avec SSH actif. Continuez avec « Mise en place et prérequis ». Astuce : dans PNETLab, gardez les disques des nœuds (ne les « wipe » pas) pour que votre travail survive à un redémarrage.') },
  ] },

  { type: 'h2', id: 'setup', text: b('Lab setup and prerequisites', 'Mise en place et prérequis') },
  { type: 'list', ordered: true, items: [
    b('Log into the PNETLab web interface (http://<your-pnetlab-ip>) with your credentials.', 'Connectez-vous à l’interface web de PNETLab (http://<your-pnetlab-ip>) avec vos identifiants.'),
    b('Open “Lab 1 — Defending the Architecture” (the lab you built in “Before you begin”, or the one from the course lab library).', 'Ouvrez « Lab 1 — Defending the Architecture » (le lab construit dans « Avant de commencer », ou celui de la bibliothèque de labs du cours).'),
    b('Start all three nodes: FortiGate-VM, Kali-Attacker, Ubuntu-Target.', 'Démarrez les trois nœuds : FortiGate-VM, Kali-Attacker, Ubuntu-Target.'),
    b('Wait for all nodes to report a green status (about 90 seconds for FortiGate).', 'Attendez que tous les nœuds soient au vert (environ 90 secondes pour le FortiGate).'),
    b('Connect to each node via the web console or SSH before proceeding.', 'Connectez-vous à chaque nœud par la console web ou SSH avant de continuer.'),
  ] },
  { type: 'callout', tone: 'warning', title: b('Final check', 'Vérification finale'), text: b('Complete every item below before Task A. A misconfigured baseline gives misleading results in Tasks B and C.', 'Vérifiez chaque point ci-dessous avant la tâche A. Une base mal configurée donne des résultats trompeurs aux tâches B et C.') },
  { type: 'list', items: [
    b('FortiGate is booted and its GUI is reachable from Kali at https://10.0.20.1', 'Le FortiGate a démarré et son interface web répond depuis Kali sur https://10.0.20.1'),
    b('Kali can ping the FortiGate LAN interface', 'Kali peut pinger l’interface LAN du FortiGate'),
    b('Ubuntu is running with OpenSSH installed and active', 'Ubuntu tourne avec OpenSSH installé et actif'),
    b('No firewall policy exists yet between lan_zone and dmz_zone', 'Aucune politique n’existe encore entre lan_zone et dmz_zone'),
    b('You have console or SSH access to all three nodes', 'Vous avez un accès console ou SSH aux trois nœuds'),
  ] },
  { type: 'code', lang: 'bash', title: 'Kali · check the LAN gateway', code: '$ ping -c 3 10.0.20.1' },
  { type: 'code', lang: 'bash', title: 'Ubuntu · install SSH if needed', code: '$ sudo apt update && sudo apt install -y openssh-server && sudo systemctl enable --now ssh' },

  { type: 'h2', id: 'task-a', text: b('Task A · Configure FortiGate firewall policies', 'Tâche A · Configurer les politiques du FortiGate') },
  { type: 'p', text: b('Create two policies: one that explicitly allows only SSH (TCP/22) from the LAN zone to the DMZ zone, and an explicit deny that blocks everything else. This is the segmentation boundary you test in Task B.', 'Créez deux politiques : l’une autorise explicitement uniquement SSH (TCP/22) de la zone LAN vers la zone DMZ, l’autre refuse explicitement tout le reste. C’est la frontière de segmentation que vous testerez à la tâche B.') },
  { type: 'step', n: 'A1', title: b('Configure FortiGate network interfaces', 'Configurer les interfaces réseau du FortiGate'), blocks: [
    { type: 'code', lang: 'bash', title: 'FortiGate CLI', code: `# Connect to FortiGate CLI
$ ssh admin@10.0.20.1
# Verify interfaces are UP
get system interface` },
    { type: 'p', text: b('In the GUI, go to Network → Interfaces and confirm: port1 has an Internet address (DHCP) with role WAN, port2 has IP 10.0.10.1/24 with role DMZ, and port3 has IP 10.0.20.1/24 with role LAN.', 'Dans l’interface web, allez dans Network → Interfaces et vérifiez : port1 a une adresse Internet (DHCP) et le rôle WAN, port2 a l’IP 10.0.10.1/24 et le rôle DMZ, port3 a l’IP 10.0.20.1/24 et le rôle LAN.') },
  ] },
  { type: 'step', n: 'A2', title: b('Create security zones', 'Créer les zones de sécurité'), blocks: [
    { type: 'p', text: b('Go to Policy & Objects → Zones and create the two zones if they do not exist, or use the CLI:', 'Allez dans Policy & Objects → Zones et créez les deux zones si elles n’existent pas, ou utilisez la CLI :') },
    { type: 'code', lang: 'text', title: 'FortiGate CLI · create zones', code: `config system zone
    edit "dmz_zone"
        set intrazone allow
        set interface "port2"
    next
    edit "lan_zone"
        set intrazone allow
        set interface "port3"
    next
end` },
  ] },
  { type: 'step', n: 'A3', title: b('Create the Allow-SSH firewall policy', 'Créer la politique Allow-SSH'), blocks: [
    { type: 'p', text: b('This is the critical allow rule. Only TCP port 22 is permitted from the LAN to the DMZ; everything else falls to the deny.', 'C’est la règle d’autorisation critique. Seul le port TCP 22 est permis du LAN vers la DMZ ; tout le reste tombe dans le refus.') },
    { type: 'code', lang: 'text', title: 'FortiGate CLI · policy 1', code: `# Policy 1: Allow SSH from LAN to DMZ
config firewall policy
    edit 1
        set name "Allow-SSH-LAN-to-DMZ"
        set srcintf "lan_zone"
        set dstintf "dmz_zone"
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
    { type: 'code', lang: 'text', title: 'FortiGate CLI · policy 2', code: `# Policy 2: Explicit DENY all other LAN -> DMZ traffic (with logging)
config firewall policy
    edit 2
        set name "DENY-All-LAN-to-DMZ"
        set srcintf "lan_zone"
        set dstintf "dmz_zone"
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
    { type: 'output', code: `edit 1 → Allow-SSH-LAN-to-DMZ (action: accept)
edit 2 → DENY-All-LAN-to-DMZ  (action: deny)` },
    { type: 'callout', tone: 'checkpoint', title: b('Task A completion criteria', 'Critères de fin de la tâche A'), text: b('Policy & Objects → Firewall Policy shows Allow-SSH-LAN-to-DMZ (seq 1, accept) and DENY-All-LAN-to-DMZ (seq 2, deny). Take a screenshot of the policy list.', 'Policy & Objects → Firewall Policy affiche Allow-SSH-LAN-to-DMZ (séq. 1, accept) et DENY-All-LAN-to-DMZ (séq. 2, deny). Faites une capture de la liste des politiques.') },
    { type: 'question', q: { id: 'p42-a-shot', kind: 'evidence', prompt: b('Screenshot of the firewall policy list', 'Capture de la liste des politiques du pare-feu') } },
  ] },

  { type: 'h2', id: 'task-b', text: b('Task B · Validate segmentation with an Nmap scan', 'Tâche B · Valider la segmentation avec un scan Nmap') },
  { type: 'p', text: b('From Kali, run a stealth SYN scan across the first 1000 ports of the Ubuntu server, in two phases: a baseline, then after confirming SSH is running, to see port 22 open through the firewall.', 'Depuis Kali, lancez un scan SYN furtif sur les 1000 premiers ports du serveur Ubuntu, en deux temps : une référence, puis après avoir vérifié que SSH tourne, pour voir le port 22 ouvert à travers le pare-feu.') },
  { type: 'callout', tone: 'tip', title: b('What is a SYN scan?', 'Qu’est-ce qu’un scan SYN ?'), text: b('A SYN scan (-sS) sends a TCP SYN packet to each port. An open port answers SYN-ACK, a closed port answers RST, and a filtered port (dropped by the firewall) returns nothing. It is the most common reconnaissance technique: fast, stealthy and hard to tell from normal connection attempts.', 'Un scan SYN (-sS) envoie un paquet TCP SYN à chaque port. Un port ouvert répond SYN-ACK, un port fermé répond RST, et un port filtré (rejeté par le pare-feu) ne renvoie rien. C’est la technique de reconnaissance la plus courante : rapide, discrète et difficile à distinguer de connexions normales.') },
  { type: 'step', n: 'B1', title: b('Open a terminal on Kali Linux', 'Ouvrir un terminal sur Kali Linux'), blocks: [
    { type: 'code', lang: 'bash', title: 'Kali', code: `# Verify Kali can reach the FortiGate LAN interface
$ ping -c 3 10.0.20.1
# Verify Nmap is installed
$ nmap --version` },
  ] },
  { type: 'step', n: 'B2', title: b('Baseline scan', 'Scan de référence'), blocks: [
    { type: 'p', text: b('Run the scan before confirming SSH is running. It shows the firewall’s deny behaviour: the ports appear filtered (no response).', 'Lancez le scan avant de vérifier que SSH tourne. Il montre le comportement de refus du pare-feu : les ports apparaissent filtrés (aucune réponse).') },
    { type: 'code', lang: 'bash', title: 'Kali', code: `# Stealth SYN scan, ports 1 to 1000 (needs sudo: raw sockets)
# -sS TCP SYN scan · -p 1-1000 first 1000 ports · -v verbose
$ sudo nmap -sS -p 1-1000 -v 10.0.10.100` },
    { type: 'output', code: `Nmap scan report for 10.0.10.100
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
$ sudo nmap -sS -p 1-1000 -Pn -v --reason 10.0.10.100` },
    { type: 'output', code: `Nmap scan report for 10.0.10.100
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
$ sudo nmap -sS -p 1-1000 -Pn -v --open 10.0.10.100
# Optional faster scan (-T4 aggressive timing: faster, noisier)
$ sudo nmap -sS -p 1-1000 -T4 -Pn 10.0.10.100` },
  ] },
  { type: 'step', n: 'C4', title: b('Inspect the logs in FortiGate', 'Examiner les journaux dans le FortiGate'), blocks: [
    { type: 'p', text: b('In the GUI, go to Log & Report → Traffic → Forward Traffic. Filter on source IP 10.0.20.100 (Kali), destination IP 10.0.10.100 (Ubuntu), action Deny and policy DENY-All-LAN-to-DMZ. You should see a flood of deny entries. Or query from the CLI:', 'Dans l’interface web, allez dans Log & Report → Traffic → Forward Traffic. Filtrez sur l’IP source 10.0.20.100 (Kali), l’IP destination 10.0.10.100 (Ubuntu), l’action Deny et la politique DENY-All-LAN-to-DMZ. Vous devez voir une avalanche d’entrées de refus. Ou interrogez depuis la CLI :') },
    { type: 'code', lang: 'text', title: 'FortiGate CLI · denied traffic from Kali', code: `execute log filter reset
execute log filter device 0
execute log filter category traffic
execute log filter field srcip 10.0.20.100
execute log filter field action deny
execute log display` },
    { type: 'output', code: `date=2024-11-15 time=14:23:41 devname="FortiGate-VM"
logid="0000000013" type=traffic subtype=forward level=warning
action=deny policyid=2 policyname="DENY-All-LAN-to-DMZ"
srcip=10.0.20.100 srcport=54312
dstip=10.0.10.100 dstport=80 proto=6 (TCP)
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

  { type: 'h2', id: 'after-lab', text: b('After the lab · Windows 11: back to Secure Mode', 'Après le lab · Windows 11 : retour au mode Sécurisé') },
  { type: 'p', text: b('Go back to Secure Mode at the end of each lab session. In Lab Mode the kernel is no longer protected by Memory Integrity and Secure Launch no longer checks the boot chain: avoid client data and untrusted downloads while it is on. Linux and Mac users have nothing to undo.', 'Revenez au mode Sécurisé à la fin de chaque séance de lab. En mode Lab, le noyau n’est plus protégé par l’intégrité de la mémoire et le lancement sécurisé ne vérifie plus la chaîne de démarrage : évitez les données de clients et les téléchargements douteux tant qu’il est actif. Les utilisateurs Linux et Mac n’ont rien à annuler.') },
  { type: 'step', n: 'R.1', title: b('Restore with the script (recommended)', 'Restaurer avec le script (recommandé)'), blocks: [
    { type: 'list', ordered: true, items: [
      b('In VMware, power off PNETLab, then uncheck “Virtualize Intel VT-x/EPT” for the VM. Otherwise the VM will not start in Secure Mode.', 'Dans VMware, éteignez PNETLab, puis décochez « Virtualize Intel VT-x/EPT » pour la VM. Sinon la VM ne démarrera pas en mode Sécurisé.'),
      b('In an administrator PowerShell, in C:\\Tools, run the Restore command below. It uses the latest backup taken in Secure Mode, which LabOn made on your computer, and first saves a backup of the current Lab Mode state so the restore can also be undone.', 'Dans un PowerShell administrateur, dans C:\\Tools, lancez la commande Restore ci-dessous. Elle utilise la dernière sauvegarde prise en mode Sécurisé, faite par LabOn sur votre ordinateur, et enregistre d’abord une sauvegarde de l’état Lab actuel pour que la restauration puisse aussi être annulée.'),
      b('If the local Group Policy still sets VBS, gpedit opens: set Turn On Virtualization Based Security to Not Configured, close gpedit and press ENTER.', 'Si la stratégie de groupe locale définit encore VBS, gpedit s’ouvre : réglez Activer la sécurité basée sur la virtualisation sur Non configuré, fermez gpedit et appuyez sur ENTRÉE.'),
      b('Confirm the BitLocker key with YES. The script restores the registry values, the boot configuration and the Windows features that were enabled in the backup.', 'Confirmez la clé BitLocker avec YES. Le script restaure les valeurs du registre, la configuration de démarrage et les fonctionnalités Windows qui étaient activées dans la sauvegarde.'),
      b('Check the items it lists: Core isolation → Memory integrity On, Firmware protection On. Settings → Accounts → Sign-in options: turn Off “Sign in with an external camera or fingerprint reader”, then set up face or fingerprint again if Windows asks (the PIN always works). Antivirus hardware virtualization can go back On.', 'Vérifiez les éléments qu’il liste : Isolation du noyau → Intégrité de la mémoire activée, Protection du microprogramme activée. Paramètres → Comptes → Options de connexion : désactivez « Se connecter avec une caméra externe ou un lecteur d’empreintes », puis reconfigurez visage ou empreinte si Windows le demande (le code PIN fonctionne toujours). La virtualisation matérielle de l’antivirus peut être réactivée.'),
      b('Answer Y to shut down, then power on and run Status. Expected: SECURE MODE, Hypervisor present True, VBS Running.', 'Répondez Y pour éteindre, puis rallumez et lancez Status. Attendu : SECURE MODE, Hypervisor present True, VBS Running.'),
    ] },
    { type: 'code', lang: 'powershell', title: 'Windows · administrator PowerShell, in C:\\Tools', code: `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force
.\\PNETLab-LabMode.ps1 -Action Restore                                   # latest Secure Mode backup
.\\PNETLab-LabMode.ps1 -Action Restore -BackupPath C:\\VBS-Backup\\<folder>   # a specific backup
.\\PNETLab-LabMode.ps1 -Action Status                                    # after power-on
# Add -NoShutdown to any action to skip the shutdown prompt` },
    { type: 'callout', tone: 'warning', title: b('Do not use -UseDefaults on your computer', 'N’utilisez pas -UseDefaults sur votre ordinateur'), text: b('The script also has -UseDefaults, and it falls back to those values when it finds no Secure Mode backup. They are the original values of the professor’s test laptop, not of yours. Keep your C:\\VBS-Backup folder, and copy the first Secure Mode backup to a USB key or OneDrive: if Windows does not start, you cannot read files on C: easily.', 'Le script a aussi -UseDefaults, et il revient à ces valeurs quand il ne trouve aucune sauvegarde en mode Sécurisé. Ce sont les valeurs d’origine de l’ordinateur de test du professeur, pas du vôtre. Gardez votre dossier C:\\VBS-Backup, et copiez la première sauvegarde en mode Sécurisé sur une clé USB ou OneDrive : si Windows ne démarre plus, vous ne pourrez pas lire facilement les fichiers de C:.') },
  ] },
  { type: 'step', n: 'R.2', title: b('Restore without the script', 'Restaurer sans le script'), blocks: [
    { type: 'list', ordered: true, items: [
      b('Group Policy: gpedit.msc → Device Guard → Turn On Virtualization Based Security = Not Configured, then gpupdate /force.', 'Stratégie de groupe : gpedit.msc → Device Guard → Activer la sécurité basée sur la virtualisation = Non configuré, puis gpupdate /force.'),
      b('Run the commands below. Importing your own DeviceGuard.reg backup puts your original registry values back.', 'Lancez les commandes ci-dessous. Importer votre propre sauvegarde DeviceGuard.reg remet vos valeurs d’origine du registre.'),
      b('Windows features: re-enable only those that were enabled before (see systeminfo.txt in the backup), for example dism /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart for WSL2.', 'Fonctionnalités Windows : réactivez seulement celles qui étaient activées avant (voir systeminfo.txt dans la sauvegarde), par exemple dism /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart pour WSL2.'),
      b('In the interface: Memory integrity On, Firmware protection On, external camera sign-in option Off. In VMware, uncheck “Virtualize Intel VT-x/EPT”.', 'Dans l’interface : Intégrité de la mémoire activée, Protection du microprogramme activée, option de connexion par caméra externe désactivée. Dans VMware, décochez « Virtualize Intel VT-x/EPT ».'),
      b('Full shutdown, power on, and check that systeminfo shows Virtualization-based security: Status: Running.', 'Arrêt complet, rallumez, et vérifiez que systeminfo affiche Sécurité basée sur la virtualisation : État : En cours d’exécution.'),
    ] },
    { type: 'code', lang: 'powershell', title: 'Windows · administrator PowerShell · manual restore', code: `manage-bde -protectors -disable C: -RebootCount 2
bcdedit /set hypervisorlaunchtype auto
bcdedit /deletevalue vsmlaunchtype
reg import C:\\VBS-Backup\\manual\\DeviceGuard.reg
reg import C:\\VBS-Backup\\manual\\Policy-DeviceGuard.reg` },
  ] },
  { type: 'step', n: 'R.3', title: b('Emergency recovery', 'Récupération d’urgence'), blocks: [
    { type: 'list', ordered: true, items: [
      b('BitLocker recovery screen at boot: type the 48-digit recovery password you saved. Windows starts normally. Then run manage-bde -protectors -enable C: if protection stays suspended.', 'Écran de récupération BitLocker au démarrage : tapez la clé de récupération de 48 chiffres que vous avez sauvegardée. Windows démarre normalement. Lancez ensuite manage-bde -protectors -enable C: si la protection reste suspendue.'),
      b('Windows does not start after a switch: let the PC fail to boot twice, or hold Shift while clicking Restart, to reach Windows Recovery → Troubleshoot → Advanced options → Command Prompt (enter the BitLocker key if asked). Find the backup folder (the drive letter can differ: try dir C:\\VBS-Backup, then dir D:\\VBS-Backup) and import the boot configuration saved before the change, as below. With no backup, run bcdedit /set {default} hypervisorlaunchtype auto. Close the prompt and choose Continue.', 'Windows ne démarre plus après un changement : laissez le PC échouer deux fois au démarrage, ou maintenez Maj en cliquant sur Redémarrer, pour atteindre la récupération Windows → Dépannage → Options avancées → Invite de commandes (entrez la clé BitLocker si demandé). Trouvez le dossier de sauvegarde (la lettre du lecteur peut changer : essayez dir C:\\VBS-Backup, puis dir D:\\VBS-Backup) et importez la configuration de démarrage enregistrée avant le changement, comme ci-dessous. Sans sauvegarde, lancez bcdedit /set {default} hypervisorlaunchtype auto. Fermez l’invite et choisissez Continuer.'),
    ] },
    { type: 'code', lang: 'bat', title: 'Windows Recovery · Command Prompt', code: `bcdedit /import C:\\VBS-Backup\\<folder>\\bcd-store.bak` },
    { type: 'p', text: b('To undo a registry change, once Windows has started, import the backup in an administrator terminal, then do a full shutdown and power on:', 'Pour annuler un changement du registre, une fois Windows démarré, importez la sauvegarde dans un terminal administrateur, puis faites un arrêt complet et rallumez :') },
    { type: 'code', lang: 'powershell', title: 'Windows · administrator PowerShell', code: `reg import C:\\VBS-Backup\\<folder>\\DeviceGuard.reg
reg import C:\\VBS-Backup\\<folder>\\Policy-DeviceGuard.reg` },
  ] },

  { type: 'h2', id: 'troubleshooting', text: b('Troubleshooting', 'Dépannage') },
  { type: 'table', head: [b('Symptom', 'Symptôme'), b('Resolution', 'Solution')], rows: [
    [b('A node starts and stops immediately', 'Un nœud démarre puis s’arrête aussitôt'), b('Nested virtualization is off: enable VT-x/AMD-V in the BIOS, tick “Virtualize Intel VT-x/EPT” (VMware) or “Enable Nested VT-x/AMD-V” (VirtualBox), on Windows 11 switch to Lab Mode (step 0.2). Also run fixpermissions.', 'La virtualisation imbriquée est désactivée : activez VT-x/AMD-V dans le BIOS, cochez « Virtualize Intel VT-x/EPT » (VMware) ou « Activer VT-x/AMD-V imbriqué » (VirtualBox), passez Windows 11 en mode Lab (étape 0.2). Lancez aussi fixpermissions.')],
    [b('VMware: “Virtualized Intel VT-x/EPT is not supported on this platform”', 'VMware : « Virtualized Intel VT-x/EPT is not supported on this platform »'), b('The Windows hypervisor is still running. Run the Status check (step 0.2), then repeat LabOn.', 'L’hyperviseur Windows tourne encore. Lancez la vérification Status (étape 0.2), puis relancez LabOn.')],
    [b('VMware: “Module ‘HV’ power on failed”', 'VMware : « Module ‘HV’ power on failed »'), b('Same cause, with the VT-x box checked: switch to Lab Mode, or uncheck the VT-x box while in Secure Mode.', 'Même cause, avec la case VT-x cochée : passez en mode Lab, ou décochez la case VT-x en mode Sécurisé.')],
    [b('HypervisorPresent still True in Lab Mode', 'HypervisorPresent toujours True en mode Lab'), b('The policy value came back to 1, Enhanced Sign-in Security is on, or you used the Start-menu shutdown (Fast Startup). Run Status; check gpedit = Disabled; turn on the external-camera sign-in option; use shutdown /s /t 0.', 'La valeur de stratégie est revenue à 1, la connexion renforcée est active, ou vous avez utilisé l’arrêt du menu Démarrer (démarrage rapide). Lancez Status ; vérifiez gpedit = Désactivé ; activez l’option de connexion par caméra externe ; utilisez shutdown /s /t 0.')],
    [b('VMware refuses VT-x although HypervisorPresent is False', 'VMware refuse VT-x alors que HypervisorPresent est False'), b('Your antivirus uses hardware virtualization: turn it off (for example Kaspersky → Settings → “Use hardware virtualization”).', 'Votre antivirus utilise la virtualisation matérielle : désactivez-la (par exemple Kaspersky → Paramètres → « Utiliser la virtualisation matérielle »).')],
    [b('kvm-ok fails inside PNETLab', 'kvm-ok échoue dans PNETLab'), b('The VT-x box is unchecked in the VM settings: power off the VM and check “Virtualize Intel VT-x/EPT”.', 'La case VT-x est décochée dans les réglages de la VM : éteignez la VM et cochez « Virtualize Intel VT-x/EPT ».')],
    [b('The script will not run (“running scripts is disabled”)', 'Le script ne se lance pas (« l’exécution de scripts est désactivée »)'), b('Open PowerShell as administrator, run Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force and Unblock-File .\\PNETLab-LabMode.ps1 in the same window.', 'Ouvrez PowerShell en administrateur, lancez Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force et Unblock-File .\\PNETLab-LabMode.ps1 dans la même fenêtre.')],
    [b('VBS not Running after Restore', 'VBS pas actif après la restauration'), b('gpedit is still Disabled, or there was no full shutdown: set gpedit to Not Configured, gpupdate /force, full shutdown.', 'gpedit est encore sur Désactivé, ou il n’y a pas eu d’arrêt complet : réglez gpedit sur Non configuré, gpupdate /force, arrêt complet.')],
    [b('Face / fingerprint sign-in asks to be set up again', 'La connexion par visage / empreinte demande une nouvelle configuration'), b('Enhanced Sign-in Security was switched. Set up Windows Hello again; the PIN always works.', 'La connexion renforcée a été modifiée. Reconfigurez Windows Hello ; le code PIN fonctionne toujours.')],
    [b('WSL2 or Docker stopped working', 'WSL2 ou Docker ne fonctionne plus'), b('Expected in Lab Mode (Virtual Machine Platform is off). Restore Secure Mode to use them.', 'Normal en mode Lab (la Plateforme de machine virtuelle est désactivée). Revenez au mode Sécurisé pour les utiliser.')],
    [b('The new image does not appear in the node list', 'La nouvelle image n’apparaît pas dans la liste des nœuds'), b('Check the folder name starts with fortinet- or linux-, the disk is named virtioa.qcow2, and run /opt/unetlab/wrappers/unl_wrapper -a fixpermissions (with ishare2: ishare2 fix permissions).', 'Vérifiez que le nom du dossier commence par fortinet- ou linux-, que le disque s’appelle virtioa.qcow2, et lancez /opt/unetlab/wrappers/unl_wrapper -a fixpermissions (avec ishare2 : ishare2 fix permissions).')],
    [b('ishare2: command not found, or a pull fails', 'ishare2 : commande introuvable, ou un téléchargement échoue'), b('The box needs internet (ping 8.8.8.8 and ping github.com from the console). Re-run the install command, then ishare2 upgrade. A failed pull is often the daily quota: try later.', 'La box doit avoir internet (ping 8.8.8.8 et ping github.com depuis la console). Relancez la commande d’installation, puis ishare2 upgrade. Un téléchargement qui échoue vient souvent du quota journalier : réessayez plus tard.')],
    [b('FortiGate licence activation fails', 'L’activation de la licence FortiGate échoue'), b('port1 must reach the internet: check it got a DHCP address (get system interface) and that execute ping 8.8.8.8 works. One trial per FortiCloud account: decommission an old VM in FortiCloud before registering a new one.', 'port1 doit atteindre internet : vérifiez qu’il a une adresse DHCP (get system interface) et que execute ping 8.8.8.8 fonctionne. Un essai par compte FortiCloud : retirez l’ancienne VM dans FortiCloud avant d’en enregistrer une nouvelle.')],
    [b('Kali cannot ping 10.0.20.1', 'Kali ne pingue pas 10.0.20.1'), b('Check port3 is in lan_zone, Kali’s IP is in 10.0.20.0/24, and FortiGate port3 is UP.', 'Vérifiez que port3 est dans lan_zone, que l’IP de Kali est dans 10.0.20.0/24 et que port3 est UP.')],
    [b('Nmap shows “Host down” for Ubuntu', 'Nmap indique « Host down » pour Ubuntu'), b('Use -Pn to skip host discovery. Check ICMP is not blocked, or use -PE.', 'Utilisez -Pn pour ignorer la découverte d’hôte. Vérifiez qu’ICMP n’est pas bloqué, ou utilisez -PE.')],
    [b('Port 22 shows filtered, not open', 'Le port 22 apparaît filtré, pas ouvert'), b('Confirm SSH is running (sudo systemctl status ssh) and the Ubuntu IP matches the policy destination.', 'Vérifiez que SSH tourne (sudo systemctl status ssh) et que l’IP d’Ubuntu correspond à la destination de la politique.')],
    [b('No logs in Log & Report', 'Aucun journal dans Log & Report'), b('Enable log storage (log disk or log memory) and check logtraffic all on both policies.', 'Activez le stockage (log disk ou log memory) et vérifiez logtraffic all sur les deux politiques.')],
    [b('Policy order incorrect', 'Ordre des politiques incorrect'), b('In the GUI (Policy & Objects → Firewall Policy), drag Allow-SSH above DENY-All; in the CLI, use the move command.', 'Dans l’interface (Policy & Objects → Firewall Policy), faites glisser Allow-SSH au-dessus de DENY-All ; en CLI, utilisez la commande move.')],
    [b('All ports show as open', 'Tous les ports apparaissent ouverts'), b('Policy order is wrong (DENY-All must be below Allow-SSH), or check the zone assignment of the interfaces.', 'L’ordre des politiques est faux (DENY-All doit être sous Allow-SSH), ou vérifiez l’affectation des interfaces aux zones.')],
  ] },
  { type: 'callout', tone: 'checkpoint', title: b('Lab summary', 'Synthèse du lab'), text: b('You deployed a defensible network architecture from scratch: FortiGate zones and policies enforcing strict segmentation between a LAN and a DMZ, with the Internet on its own interface, validated with industry-standard reconnaissance tools, and logging that turns the firewall from a passive blocker into an active detection instrument. A single firewall rule hides an entire server from an attacker, and logging reveals the scan.', 'Vous avez déployé une architecture réseau défendable de zéro : des zones et politiques FortiGate qui imposent une segmentation stricte entre LAN et DMZ, avec Internet sur sa propre interface, validées avec des outils de reconnaissance standard, et une journalisation qui fait du pare-feu un instrument de détection actif plutôt qu’un simple bloqueur. Une seule règle cache un serveur entier à l’attaquant, et la journalisation révèle le scan.') },
];
