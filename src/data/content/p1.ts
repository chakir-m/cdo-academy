import type { Block, L10n } from '../types';

// Module page for P1, written from P1_Cyber_Security_Foundations_20261125.02 (slides cited in brackets).
const b = (en: string, fr: string): L10n => ({ en, fr });

export const p1Content: Block[] = [
  { type: 'h2', id: 'paradox', text: b('The core paradox of defense', 'Le paradoxe central de la défense') },
  { type: 'p', text: b('Security is not about being 100% safe. It is about managing risk while enabling the mission. If you make it impossible to work, users will bypass you; if you make it too easy, attackers will own you.', 'La sécurité ne consiste pas à être sûr à 100 %. Elle consiste à gérer le risque tout en permettant à l’organisation de fonctionner. Si vous rendez le travail impossible, les utilisateurs vous contourneront ; si vous le rendez trop facile, les attaquants prendront le contrôle.') },
  { type: 'callout', tone: 'tip', text: b('Your job as a defender is not to say “No”. It is to say “Yes, but here is how we do it safely.”', 'Votre rôle de défenseur n’est pas de dire « Non ». C’est de dire « Oui, mais voici comment le faire en sécurité. »') },

  { type: 'h2', id: 'cia', text: b('CIA and the forgotten pillars', 'La triade CIA et les piliers oubliés') },
  { type: 'table', head: [b('Property', 'Propriété'), b('What it means', 'Ce que cela signifie'), b('Defense focus', 'Moyens de défense')], rows: [
    [b('Confidentiality', 'Confidentialité'), b('Only authorized subjects can access objects.', 'Seuls les sujets autorisés accèdent aux objets.'), b('Encryption at rest and in transit, ACLs, least privilege', 'Chiffrement au repos et en transit, ACL, moindre privilège')],
    [b('Integrity', 'Intégrité'), b('Data is accurate and has not been tampered with.', 'Les données sont exactes et n’ont pas été altérées.'), b('Hashing, digital signatures, checksums, immutable logs', 'Hachage, signatures numériques, sommes de contrôle, logs immuables')],
    [b('Availability', 'Disponibilité'), b('The system is operational when needed.', 'Le système fonctionne quand on en a besoin.'), b('Redundancy, DDoS mitigation, patching, backups, BCP, DR', 'Redondance, protection DDoS, correctifs, sauvegardes, PCA, PRA')],
  ] },
  { type: 'p', text: b('Beyond CIA, modern security also includes authentication, authorization, accountability, non-repudiation and privacy. Attackers today erase logs (non-repudiation) and steal identities (authentication): a modern defender lives in these spaces, with cyber resilience, the ability to operate while compromised, as the north star.', 'Au-delà de la triade CIA, la sécurité moderne inclut l’authentification, l’autorisation, la traçabilité, la non-répudiation et la vie privée. Les attaquants effacent aujourd’hui les logs (non-répudiation) et volent les identités (authentification) : le défenseur moderne vit dans ces espaces, avec pour cap la cyber-résilience, la capacité à fonctionner même compromis.') },

  { type: 'h2', id: 'assume-breach', text: b('From prevention to detection and response', 'De la prévention à la détection et la réponse') },
  { type: 'p', text: b('Old school: build a high wall and trust everyone inside. Modern defense (Zero Trust and assumed breach): assume the wall will fail, detect the intruder in minutes rather than months, then respond to kick them out and recover.', 'L’ancienne école : construire un grand mur et faire confiance à tout ce qui est à l’intérieur. La défense moderne (Zero Trust et « assume breach ») : partir du principe que le mur cèdera, détecter l’intrus en minutes plutôt qu’en mois, puis répondre pour l’expulser et rétablir.') },
  { type: 'callout', tone: 'warning', text: b('In Cyber Defense Operations we are not the wall builders. We are the hunters inside the castle.', 'En Cyber Defense Operations, nous ne sommes pas les bâtisseurs du mur. Nous sommes les chasseurs à l’intérieur du château.') },

  { type: 'h2', id: 'risk', text: b('The defender’s compass: risk', 'La boussole du défenseur : le risque') },
  { type: 'table', head: [b('Element', 'Élément'), b('Question', 'Question'), b('Examples', 'Exemples')], rows: [
    [b('Threat', 'Menace'), b('Who wants to hurt us?', 'Qui veut nous nuire ?'), b('Adversary, malware, hurricane, war', 'Adversaire, malware, ouragan, guerre')],
    [b('Vulnerability', 'Vulnérabilité'), b('A weakness we have', 'Une faiblesse que nous avons'), b('Unpatched server, weak password, misconfiguration', 'Serveur non corrigé, mot de passe faible, mauvaise configuration')],
    [b('Impact', 'Impact'), b('What happens if it is exploited?', 'Que se passe-t-il si elle est exploitée ?'), b('Money, reputation, downtime', 'Argent, réputation, interruption')],
  ] },
  { type: 'callout', tone: 'checkpoint', title: b('Risk = Threat × Vulnerability × Impact', 'Risque = Menace × Vulnérabilité × Impact'), text: b('You cannot fix everything in an 8-hour shift. A critical server with no MFA matters more than a printer with old firmware: prioritise by impact.', 'Vous ne pouvez pas tout corriger en 8 heures de poste. Un serveur critique sans MFA compte plus qu’une imprimante au firmware ancien : priorisez selon l’impact.') },

  { type: 'h2', id: 'models', text: b('Kill Chain, ATT&CK and OODA', 'Kill Chain, ATT&CK et OODA') },
  { type: 'p', text: b('The Lockheed Martin Cyber Kill Chain gives a shared language (a phishing email is Delivery, beaconing is C2) and one key insight: the earlier you detect, the less damage. But it is linear and misses living-off-the-land and identity-based attacks.', 'La Cyber Kill Chain de Lockheed Martin donne un langage commun (un e-mail de phishing relève de la livraison, un beacon du C2) et une idée clé : plus on détecte tôt, moins il y a de dégâts. Mais elle est linéaire et ignore les attaques « living off the land » et celles fondées sur l’identité.') },
  { type: 'p', text: b('MITRE ATT&CK is the defender’s new model: a free knowledge base of adversary tactics (the why) and techniques (the how), built from real-world observations. Enterprise ATT&CK v20 has 15 tactics; Defense Evasion is now split into Stealth and Defense Impairment.', 'MITRE ATT&CK est le nouveau modèle du défenseur : une base de connaissances gratuite des tactiques (le pourquoi) et techniques (le comment) adverses, construite à partir d’observations réelles. Enterprise ATT&CK v20 compte 15 tactiques ; Defense Evasion est désormais séparée en Stealth et Defense Impairment.') },
  { type: 'list', ordered: true, items: [
    b('Observe: collect alerts, logs, intelligence.', 'Observer : collecter alertes, logs, renseignement.'),
    b('Orient: understand what is happening (the hardest step).', 'S’orienter : comprendre ce qui se passe (l’étape la plus difficile).'),
    b('Decide: choose a response action.', 'Décider : choisir une action de réponse.'),
    b('Act: contain, eradicate, recover. Then observe again: speed through this loop wins.', 'Agir : contenir, éradiquer, rétablir. Puis observer à nouveau : la vitesse dans cette boucle fait la différence.'),
  ] },

  { type: 'h2', id: 'first-5', text: b('The first 5 minutes of an incident', 'Les 5 premières minutes d’un incident') },
  { type: 'table', head: [b('Do not', 'À ne pas faire'), b('Do', 'À faire')], rows: [
    [b('Panic', 'Paniquer'), b('Preserve evidence (memory capture, NetFlow logs)', 'Préserver les preuves (capture mémoire, logs NetFlow)')],
    [b('Shut down the server (it destroys memory evidence)', 'Éteindre le serveur (cela détruit les preuves en mémoire)'), b('Contain: isolate via EDR or cut the network, do not reboot', 'Contenir : isoler via l’EDR ou couper le réseau, sans redémarrer')],
    [b('Blame the user (yet)', 'Accuser l’utilisateur (pour l’instant)'), b('Declare: follow your IR plan, call the on-call lead', 'Déclarer : suivre le plan de réponse, appeler le responsable d’astreinte')],
  ] },

  { type: 'h2', id: 'vulns', text: b('Vulnerabilities and how to rate them', 'Les vulnérabilités et leur notation') },
  { type: 'p', text: b('Seven ways in, and only one requires skill (buffer overflow): misconfiguration, default installation, missing patches, design flaws, operating-system flaws and default passwords are administrative failures.', 'Sept portes d’entrée, et une seule demande du talent (le dépassement de tampon) : mauvaise configuration, installation par défaut, correctifs manquants, défauts de conception, failles du système d’exploitation et mots de passe par défaut sont des défaillances d’administration.') },
  { type: 'table', head: [b('Name', 'Nom'), b('What it does', 'Rôle')], rows: [
    ['CVE', b('Identifies a specific vulnerability in a product', 'Identifie une vulnérabilité précise dans un produit')],
    ['CWE', b('Classifies the type of weakness (root cause), e.g. CWE-79 cross-site scripting', 'Classe le type de faiblesse (cause racine), par exemple CWE-79 cross-site scripting')],
    ['CVSS v4', b('Scores severity from 0 to 10', 'Note la gravité de 0 à 10')],
    ['CISA KEV', b('Lists vulnerabilities known to be exploited in the wild', 'Liste les vulnérabilités connues comme exploitées')],
  ] },
  { type: 'callout', tone: 'checkpoint', text: b('Before the lab: can you say in one sentence the difference between a tactic and a technique in ATT&CK?', 'Avant le lab : pouvez-vous dire en une phrase la différence entre une tactique et une technique dans ATT&CK ?') },
];
