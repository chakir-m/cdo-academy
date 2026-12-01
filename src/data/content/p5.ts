import type { Block, L10n } from '../types';

// Module page for P5, written from P5_Zero_Trust_Architecture_IAM_20261125.02.
const b = (en: string, fr: string): L10n => ({ en, fr });

export const p5Content: Block[] = [
  { type: 'h2', id: 'idea', text: b('The key idea', 'L’idée clé') },
  { type: 'p', text: b('The perimeter no longer exists: data is in the cloud, users work from home and coffee shops, contractors bring their own laptops, and supply-chain attacks, insiders and lateral movement defeat the castle-and-moat model. Before Zero Trust, being inside the network meant being trusted. With Zero Trust, every request is evaluated as if it came from the Internet. Zero Trust is an architecture, not a product.', 'Le périmètre n’existe plus : les données sont dans le cloud, les utilisateurs travaillent depuis chez eux ou un café, les prestataires apportent leur propre ordinateur, et les attaques par la chaîne d’approvisionnement, les menaces internes et les déplacements latéraux mettent en échec le modèle du château et des douves. Avant le Zero Trust, être dans le réseau voulait dire être de confiance. Avec le Zero Trust, chaque requête est évaluée comme si elle venait d’Internet. Le Zero Trust est une architecture, pas un produit.') },
  { type: 'p', text: b('Zero Trust was developed by John Kindervag at Forrester in 2010 and defined by NIST SP 800-207 in August 2020. Its principles: access every resource securely with no difference between inside and outside, grant access per session, apply least privilege, assume breach, inspect all traffic, use dynamic policies (user, device, location, behaviour) and monitor continuously.', 'Le Zero Trust a été conçu par John Kindervag chez Forrester en 2010 et défini par la NIST SP 800-207 en août 2020. Ses principes : accéder à chaque ressource de façon sécurisée sans différence entre intérieur et extérieur, accorder l’accès par session, appliquer le moindre privilège, présumer la compromission, inspecter tout le trafic, utiliser des politiques dynamiques (utilisateur, équipement, lieu, comportement) et surveiller en continu.') },
  { type: 'table', head: [b('Traditional defense', 'Défense traditionnelle'), b('Zero Trust defense in depth', 'Défense en profondeur Zero Trust')], rows: [
    [b('Perimeter firewall (one big wall)', 'Pare-feu périmétrique (un grand mur)'), b('Micro-perimeters around every resource', 'Des micro-périmètres autour de chaque ressource')],
    [b('Trust inside, distrust outside', 'Confiance à l’intérieur, méfiance à l’extérieur'), b('Trust nothing, verify everything', 'Ne faire confiance à rien, tout vérifier')],
    [b('VPN gives full network access', 'Le VPN donne accès à tout le réseau'), b('Application-level access, no network access', 'Accès au niveau applicatif, pas au réseau')],
    [b('Static rules (allow port 443)', 'Règles statiques (autoriser le port 443)'), b('Dynamic policies (user, device, behaviour, location)', 'Politiques dynamiques (utilisateur, équipement, comportement, lieu)')],
    [b('Detect once, trust for hours', 'Vérifier une fois, faire confiance pendant des heures'), b('Re-verify every request', 'Revérifier chaque requête')],
    [b('Lateral movement is easy', 'Le déplacement latéral est facile'), b('Lateral movement is blocked by default', 'Le déplacement latéral est bloqué par défaut')],
  ] },

  { type: 'h2', id: 'nist', text: b('NIST SP 800-207 in one picture', 'La NIST SP 800-207 en une image') },
  { type: 'table', head: [b('Component', 'Composant'), b('Role', 'Rôle')], rows: [
    ['Policy Engine (PE)', b('Decides whether a request is granted, using identity, device health, location, behaviour and data sensitivity.', 'Décide si une requête est accordée, selon l’identité, l’état de l’équipement, le lieu, le comportement et la sensibilité des données.')],
    ['Policy Administrator (PA)', b('Turns the decision into action: configures the enforcement point for this session.', 'Traduit la décision en action : configure le point d’application pour cette session.')],
    ['Policy Enforcement Point (PEP)', b('Sits in the data path and opens or closes the session. It can be an agent on the endpoint, an API gateway or a firewall.', 'Se trouve sur le chemin des données et ouvre ou ferme la session. Ce peut être un agent sur le poste, une passerelle API ou un pare-feu.')],
  ] },
  { type: 'p', text: b('How it works: the user requests a resource; the PEP asks the PE “should I allow this?”; the PE checks the context and tells the PA “allow, but only for 5 minutes”; the PA configures the PEP; after 5 minutes, the request is verified again. The decision is per request and can change with new information, such as a login from a new country.', 'Fonctionnement : l’utilisateur demande une ressource ; le PEP demande au PE « dois-je autoriser ? » ; le PE vérifie le contexte et dit au PA « autoriser, mais seulement 5 minutes » ; le PA configure le PEP ; au bout de 5 minutes, la requête est revérifiée. La décision est prise à chaque requête et peut changer avec une nouvelle information, comme une connexion depuis un nouveau pays.') },

  { type: 'h2', id: 'pillars', text: b('The five CISA pillars', 'Les cinq piliers de la CISA') },
  { type: 'list', items: [
    b('Identity: verify every user, device and application with strong authentication and behavioural monitoring.', 'Identité : vérifier chaque utilisateur, équipement et application par une authentification forte et une surveillance du comportement.'),
    b('Devices: allow only compliant, healthy devices.', 'Équipements : n’autoriser que des équipements conformes et sains.'),
    b('Networks: segment so that users reach only what their role needs.', 'Réseaux : segmenter pour que chacun n’atteigne que ce dont son rôle a besoin.'),
    b('Applications and workloads: limit privileges, update, monitor for unauthorized access.', 'Applications et charges de travail : limiter les privilèges, mettre à jour, surveiller les accès non autorisés.'),
    b('Data: classify and encrypt, with least-privilege access.', 'Données : classer et chiffrer, avec un accès au moindre privilège.'),
  ] },
  { type: 'p', text: b('The pillars rely on three capabilities: visibility and analytics, automation and orchestration, governance and compliance. Each layer is independent: steal a password and you still need a compliant device; have a compliant device and you still need authorization to the specific data. Zero Trust does not replace defense in depth, it operationalizes it: many walls become many independent questions.', 'Les piliers reposent sur trois capacités : visibilité et analyse, automatisation et orchestration, gouvernance et conformité. Chaque couche est indépendante : voler un mot de passe ne suffit pas sans équipement conforme ; un équipement conforme ne suffit pas sans autorisation sur la donnée précise. Le Zero Trust ne remplace pas la défense en profondeur, il la rend opérationnelle : beaucoup de murs deviennent beaucoup de questions indépendantes.') },

  { type: 'h2', id: 'threats', text: b('Threats to Zero Trust and how it stops attacks', 'Les menaces contre le Zero Trust et comment il arrête les attaques') },
  { type: 'table', head: [b('Threat', 'Menace'), b('Blue Team countermeasure', 'Contre-mesure Blue Team')], rows: [
    [b('Identity compromise: stolen MFA tokens or session cookies', 'Compromission d’identité : jetons MFA ou cookies de session volés'), b('Continuous authentication, short session timeouts, hardware keys', 'Authentification continue, sessions courtes, clés matérielles')],
    [b('API abuse: a trusted service account is misused', 'Abus d’API : un compte de service de confiance détourné'), b('API throttling, anomaly detection, service account monitoring', 'Limitation des appels, détection d’anomalies, surveillance des comptes de service')],
    [b('Insider with legitimate access', 'Utilisateur interne avec un accès légitime'), b('Just-in-time access, UEBA, DLP', 'Accès juste-à-temps, UEBA, DLP')],
  ] },
  { type: 'p', text: b('Three scenarios from the slides: a phished password is worthless without a compliant device and normal behaviour (Conditional Access, Intune, Identity Protection); microsegmentation keeps an attacker inside the User Zone while EDR and just-in-time privileged access watch them; and with no standing privileges, an insider gets temporary, approved access while DLP blocks exfiltration.', 'Trois scénarios des diapositives : un mot de passe volé par phishing ne sert à rien sans équipement conforme et comportement normal (Conditional Access, Intune, Identity Protection) ; la micro-segmentation garde l’attaquant dans la zone utilisateurs pendant que l’EDR et l’accès privilégié juste-à-temps le surveillent ; et sans privilèges permanents, un utilisateur interne obtient un accès temporaire et approuvé tandis que le DLP bloque l’exfiltration.') },

  { type: 'h2', id: 'models', text: b('Deployment models and why a VPN is not enough', 'Modèles de déploiement et limites du VPN') },
  { type: 'table', head: [b('Model', 'Modèle'), b('How it works', 'Fonctionnement'), b('Pros', 'Avantages'), b('Cons', 'Inconvénients')], rows: [
    [b('Device-based (agent)', 'Basé sur l’équipement (agent)'), b('Software on the laptop intercepts traffic and enforces policy', 'Un logiciel sur le poste intercepte le trafic et applique la politique'), b('Works anywhere, no network changes', 'Fonctionne partout, sans changer le réseau'), b('Requires an agent on every device', 'Exige un agent sur chaque équipement')],
    [b('Network-based (SDN)', 'Basé sur le réseau (SDN)'), b('Firewalls and routers enforce microsegmentation', 'Pare-feu et routeurs appliquent la micro-segmentation'), b('No agent, good for legacy devices', 'Sans agent, adapté aux équipements anciens'), b('Complex, expensive, on-prem only', 'Complexe, coûteux, sur site uniquement')],
    [b('Service-based (ZTNA)', 'Basé sur un service (ZTNA)'), b('A cloud proxy inspects traffic and grants access', 'Un proxy cloud inspecte le trafic et accorde l’accès'), b('No or lightweight agent, scales easily', 'Agent léger ou absent, passe facilement à l’échelle'), b('Latency, third-party dependency', 'Latence, dépendance à un tiers')],
  ] },
  { type: 'p', text: b('A VPN grants network access: once connected, the user can reach any internal IP, with no per-request verification. ZTNA grants application-level access, never shows internal IPs, encrypts end to end and integrates identity and device checks. Most organizations start with ZTNA for remote access, then add device-based compliance, then network microsegmentation, not all three at once.', 'Un VPN donne un accès réseau : une fois connecté, l’utilisateur atteint n’importe quelle IP interne, sans vérification à chaque requête. Le ZTNA donne un accès applicatif, ne montre jamais les IP internes, chiffre de bout en bout et intègre les contrôles d’identité et d’équipement. La plupart des organisations commencent par le ZTNA pour l’accès distant, puis ajoutent la conformité des équipements, puis la micro-segmentation réseau, et pas les trois à la fois.') },
  { type: 'callout', tone: 'tip', text: b('“VPN is a castle gate. ZTNA is a bouncer at every single door.” You show your ID at the HR door, then again at finance, then again at the database.', '« Le VPN est la porte du château. Le ZTNA est un videur à chaque porte. » Vous montrez votre badge à la porte des RH, puis aux finances, puis à la base de données.') },

  { type: 'h2', id: 'myths', text: b('Myths and the maturity roadmap', 'Idées reçues et feuille de route') },
  { type: 'table', head: [b('Myth', 'Idée reçue'), b('Reality', 'Réalité')], rows: [
    [b('Zero Trust means trust no one, ever.', 'Zero Trust veut dire ne faire confiance à personne, jamais.'), b('It means verify every request, not trust blindly.', 'Cela veut dire vérifier chaque requête, pas faire confiance aveuglément.')],
    [b('It requires a complete rip-and-replace.', 'Il faut tout remplacer.'), b('You can implement it incrementally: one app, one user group.', 'On peut avancer pas à pas : une application, un groupe d’utilisateurs.')],
    [b('Zero Trust is just microsegmentation.', 'Le Zero Trust, c’est seulement de la micro-segmentation.'), b('Identity, devices and data are equally important.', 'Identité, équipements et données sont tout aussi importants.')],
    [b('Zero Trust kills productivity.', 'Le Zero Trust tue la productivité.'), b('Done right, users notice nothing except MFA sometimes.', 'Bien fait, les utilisateurs ne remarquent rien, sauf parfois la MFA.')],
    [b('You need a “Zero Trust” product.', 'Il faut acheter un produit « Zero Trust ».'), b('It is an architecture: many tools work together.', 'C’est une architecture : plusieurs outils travaillent ensemble.')],
  ] },
  { type: 'table', head: [b('Phase', 'Phase'), b('What you do', 'Ce que l’on fait')], rows: [
    [b('1 · Months 1–6', '1 · Mois 1 à 6'), b('Inventory everything, enable logging, find all assets.', 'Tout inventorier, activer la journalisation, trouver tous les actifs.')],
    [b('2 · Months 6–12', '2 · Mois 6 à 12'), b('Enforce MFA for all users, segment critical assets, patch.', 'Imposer la MFA à tous, segmenter les actifs critiques, corriger.')],
    [b('3 · Year 1–2', '3 · Années 1 à 2'), b('Deploy ZTNA to replace VPN, device compliance, automated containment.', 'Déployer le ZTNA à la place du VPN, conformité des équipements, confinement automatisé.')],
    [b('4 · Year 2+', '4 · Au-delà de 2 ans'), b('Continuous risk scoring, just-in-time access, adaptive policies.', 'Score de risque continu, accès juste-à-temps, politiques adaptatives.')],
  ] },
  { type: 'p', text: b('Google BeyondCorp (2011 to today) proved it at scale: no VPN, every request authenticated, authorized and encrypted, access based on device inventory and user identity rather than IP address. Phishing still happens, but stolen credentials alone are useless without a compliant device.', 'Google BeyondCorp (de 2011 à aujourd’hui) l’a prouvé à grande échelle : pas de VPN, chaque requête authentifiée, autorisée et chiffrée, un accès fondé sur l’inventaire des équipements et l’identité plutôt que sur l’adresse IP. Le phishing existe toujours, mais des identifiants volés ne suffisent pas sans équipement conforme.') },

  { type: 'h2', id: 'iam', text: b('IAM: identity is the new perimeter', 'IAM : l’identité est le nouveau périmètre') },
  { type: 'table', head: [b('Pillar', 'Pilier'), b('Question', 'Question'), b('Controls', 'Contrôles'), b('Tools', 'Outils')], rows: [
    [b('Identity', 'Identité'), b('Who are you?', 'Qui êtes-vous ?'), b('Directories, governance', 'Annuaires, gouvernance'), 'Azure AD, Okta'],
    [b('Authentication', 'Authentification'), b('Prove it', 'Prouvez-le'), b('MFA, passwordless', 'MFA, sans mot de passe'), 'Duo, YubiKey'],
    [b('Authorization', 'Autorisation'), b('What can you do?', 'Que pouvez-vous faire ?'), b('RBAC, ABAC, PIM, least privilege', 'RBAC, ABAC, PIM, moindre privilège'), 'CyberArk, PIM'],
  ] },
  { type: 'table', head: [b('Concept', 'Concept'), b('One-line definition', 'Définition en une ligne')], rows: [
    ['MFA', b('Two or more proofs of identity: something you know, have or are', 'Au moins deux preuves d’identité : ce que l’on sait, possède ou est')],
    ['SSO', b('One login for many apps, through a trust relationship (certificate) between an identity provider and service providers', 'Une connexion pour plusieurs applications, grâce à une relation de confiance (certificat) entre un fournisseur d’identité et les fournisseurs de service')],
    ['RBAC / ABAC', b('Access based on job role / on attributes (location, department, time)', 'Accès selon le rôle / selon des attributs (lieu, service, horaire)')],
    ['PIM', b('Just-in-time admin access, no standing privileges', 'Accès administrateur juste-à-temps, sans privilèges permanents')],
    ['AAA', b('Authentication (who are you?), Authorization (what rights?), Accounting (what have you done?), with RADIUS, TACACS+, LDAP, Kerberos; OAuth 2.0 delegates authorization to third-party apps', 'Authentification (qui êtes-vous ?), autorisation (quels droits ?), traçabilité (qu’avez-vous fait ?), avec RADIUS, TACACS+, LDAP, Kerberos ; OAuth 2.0 délègue l’autorisation à des applications tierces')],
  ] },
  { type: 'callout', tone: 'checkpoint', text: b('“MFA stops 99% of attacks. Least privilege stops the rest.” Before LAB2: can you explain in one sentence why a VPN grants network access while ZTNA grants application access?', '« La MFA arrête 99 % des attaques. Le moindre privilège arrête le reste. » Avant le LAB2 : pouvez-vous expliquer en une phrase pourquoi un VPN donne un accès réseau alors que le ZTNA donne un accès applicatif ?') },
];
