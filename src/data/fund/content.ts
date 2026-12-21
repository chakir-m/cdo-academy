import type { Block, L10n } from '../types';

// Module pages for Cybersecurity Fundamentals, written from the professor's Module 1-10 decks (2026 edition, FR).
// Each page: what the module covers, in short sections (they feed "On this page"), then "Key takeaways" from the deck's summary slide.
const b = (en: string, fr: string): L10n => ({ en, fr });
type Row = [string, string];
const ul = (items: Row[]): Block => ({ type: 'list', items: items.map(([en, fr]) => b(en, fr)) });
const ol = (items: Row[]): Block => ({ type: 'list', ordered: true, items: items.map(([en, fr]) => b(en, fr)) });
const p = (en: string, fr: string): Block => ({ type: 'p', text: b(en, fr) });
const h = (id: string, en: string, fr: string): Block => ({ type: 'h2', id, text: b(en, fr) });
const tip = (en: string, fr: string): Block => ({ type: 'callout', tone: 'tip', text: b(en, fr) });
const warn = (en: string, fr: string): Block => ({ type: 'callout', tone: 'warning', text: b(en, fr) });
const table = (head: Row[], rows: Row[][]): Block => ({ type: 'table', head: head.map(([en, fr]) => b(en, fr)), rows: rows.map((r) => r.map(([en, fr]) => b(en, fr))) });
const takeaways = (items: Row[]): Block[] => [h('takeaways', 'Key takeaways', 'À retenir'), ol(items)];

const m1: Block[] = [
  h('why', 'Why cybersecurity concerns everyone', 'Pourquoi la cybersécurité concerne tout le monde'),
  p('Twenty years ago, cybersecurity was mostly a matter for large IT companies. Today almost everything we do (working, paying, communicating, getting care) goes through a digital system, and every digital service is also a possible door for an attacker. Morocco’s “Digital Morocco 2030” vision and the national “Cyber Security 2030” strategy make the resilience of information systems a sovereignty priority.', 'Il y a vingt ans, la cybersécurité concernait surtout les grandes entreprises informatiques. Aujourd’hui, presque tout ce que nous faisons (travailler, payer, communiquer, se soigner) passe par un système numérique, et chaque service numérique est aussi une porte potentielle pour un attaquant. La vision « Maroc Numérique 2030 » et la stratégie nationale « Cyber Sécurité 2030 » font de la résilience des systèmes d’information une priorité de souveraineté.'),
  p('An information system is much more than computers: it combines hardware, software, data, people and procedures. Industrial systems (OT: SCADA, PLC, sensors) add their own constraints: availability comes first, updates are rare and equipment lasts 20 to 30 years.', 'Un système d’information est bien plus que des ordinateurs : il réunit matériel, logiciels, données, humains et procédures. Les systèmes industriels (OT : SCADA, automates, capteurs) ajoutent leurs propres contraintes : la disponibilité passe avant tout, les mises à jour sont rares et les équipements durent 20 à 30 ans.'),
  tip('Cybersecurity is no longer a technical topic for IT experts only: it is a professional and personal skill, like road safety or first aid.', 'La cybersécurité n’est plus un sujet technique réservé aux experts : c’est une compétence professionnelle et personnelle, au même titre que la sécurité routière ou les premiers secours.'),
  h('figures', 'The figures to remember', 'Les chiffres à retenir'),
  table([['Figure', 'Chiffre'], ['What it means', 'Ce que cela signifie']], [
    [['US$4.44 million', '4,44 millions de dollars'], ['Average global cost of a data breach in 2025 (IBM). Down 9% thanks to faster detection: the faster you detect, the less it costs.', 'Coût moyen mondial d’une violation de données en 2025 (IBM). En baisse de 9 % grâce à une détection plus rapide : plus on détecte vite, moins ça coûte.']],
    [['62%', '62 %'], ['of breaches involve a human factor: social engineering, error or stolen credentials (Verizon DBIR 2026).', 'des violations impliquent un facteur humain : ingénierie sociale, erreur ou identifiants volés (Verizon DBIR 2026).']],
    [['31%', '31 %'], ['of breaches now start by exploiting a software vulnerability, ahead of stolen credentials for the first time.', 'des violations commencent par l’exploitation d’une vulnérabilité logicielle, devant le vol d’identifiants pour la première fois.']],
    [['48%', '48 %'], ['of confirmed breaches involve ransomware (24% in 2023). But 69% of victims now refuse to pay.', 'des violations confirmées impliquent un rançongiciel (24 % en 2023). Mais 69 % des victimes refusent désormais de payer.']],
  ]),
  h('cases', 'Three real attacks, three lessons', 'Trois attaques réelles, trois leçons'),
  ul([
    ['**CNSS, Morocco (2025)**: a group published the personal data of nearly 2 million employees on Telegram (ID numbers, phones, bank details, salary declarations). No organisation is too big or too public to be a target.', '**CNSS, Maroc (2025)** : un groupe publie sur Telegram les données personnelles de près de 2 millions de salariés (CIN, téléphones, coordonnées bancaires, déclarations de salaire). Aucune organisation n’est trop grande ou trop publique pour être une cible.'],
    ['**Marks & Spencer, UK (2025)**: a phone call to the IT help desk of a contractor was enough to reset administrator access, then ransomware stopped online sales. No software flaw was used: a person was hacked, not a system.', '**Marks & Spencer, Royaume-Uni (2025)** : un appel au support informatique d’un prestataire a suffi à réinitialiser des accès administrateur, puis un rançongiciel a paralysé la vente en ligne. Aucune faille logicielle : on a piraté une personne, pas un système.'],
    ['**WannaCry (2017)**: a worm spread through an unpatched Windows flaw to 200,000 computers in 150 countries; UK hospitals cancelled thousands of appointments. A simple update would have prevented it.', '**WannaCry (2017)** : un ver se propage via une faille Windows non corrigée sur 200 000 ordinateurs dans 150 pays ; des hôpitaux britanniques annulent des milliers de rendez-vous. Une simple mise à jour l’aurait évité.'],
  ]),
  h('consequences', 'Financial, legal and human consequences', 'Conséquences financières, juridiques et humaines'),
  ul([
    ['**Financial**: ransom, experts, restoring systems, lost activity, fines, higher insurance, lost customers. Health care is the most expensive sector (US$7.42 million per breach).', '**Financières** : rançon, expertise, restauration, pertes d’activité, amendes, hausse des assurances, perte de clients. La santé est le secteur le plus coûteux (7,42 millions de dollars par violation).'],
    ['**Legal**: in Morocco, law 09-08 (personal data) imposes a duty of security and law 05-20 covers sensitive information systems. A cyberattack does not automatically clear the organisation: what counts is the care it can show.', '**Juridiques** : au Maroc, la loi 09-08 (données personnelles) impose une obligation de sécurité et la loi 05-20 encadre les systèmes d’information sensibles. Une cyberattaque n’exonère pas automatiquement : tout dépend de la diligence démontrée.'],
    ['**Human**: stress for IT teams and victims, loss of trust, damaged reputation and, in extreme cases, closed businesses and job losses.', '**Humaines** : stress des équipes et des victimes, perte de confiance, atteinte à la réputation et, dans les cas extrêmes, fermeture d’activité et pertes d’emplois.'],
  ]),
  h('human', 'Why we are all a target', 'Pourquoi nous sommes tous une cible'),
  p('You hold an access (an account, a network, a system), you are easier to fool than a firewall, your data has value, and you are often the fastest way to a bigger target such as your employer or your bank. A typical attack follows five steps: lure, manipulation, access, spread, impact.', 'Vous détenez un accès (un compte, un réseau, un système), vous êtes plus facile à tromper qu’un pare-feu, vos données ont de la valeur, et vous êtes souvent le chemin le plus rapide vers une cible plus grande comme votre employeur ou votre banque. Une attaque type suit cinq étapes : leurre, manipulation, accès, propagation, impact.'),
  tip('Breaking the chain at any step stops the attack: recognising the lure, refusing to share information, or reporting quickly.', 'Interrompre la chaîne à n’importe quelle étape stoppe l’attaque : reconnaître le leurre, refuser de communiquer une information, ou signaler rapidement.'),
  ...takeaways([
    ['Cybersecurity concerns everyone: it is no longer reserved for IT experts.', 'La cybersécurité concerne tout le monde : elle n’est plus réservée aux experts informatiques.'],
    ['The average global cost of a data breach is US$4.44 million (IBM 2025).', 'Le coût moyen mondial d’une violation de données est de 4,44 millions de dollars (IBM 2025).'],
    ['62% of breaches involve a human factor (DBIR 2026): technology alone is not enough.', '62 % des violations impliquent un facteur humain (DBIR 2026) : la technologie seule ne suffit pas.'],
    ['Ransomware keeps growing (48% of breaches) but is better and better defended.', 'Le rançongiciel progresse (48 % des violations) mais se défend de mieux en mieux.'],
    ['Consequences are financial, legal AND human, rarely “just technical”.', 'Les conséquences sont financières, juridiques ET humaines, rarement « juste techniques ».'],
    ['Real cases (CNSS, M&S, WannaCry) show it happens to every kind of organisation.', 'Des cas réels (CNSS, M&S, WannaCry) montrent que cela arrive à tous types d’organisations.'],
  ]),
];

const m2: Block[] = [
  h('words', 'Getting the words right', 'Clarifier les mots'),
  ul([
    ['**Information security** protects information in every form: paper, conversations, archives and digital. **Cybersecurity** is the part that protects digital systems, networks and data.', '**La sécurité de l’information** protège l’information sous toutes ses formes : papier, conversations, archives et numérique. **La cybersécurité** en est la partie qui protège les systèmes, réseaux et données numériques.'],
    ['**Security** asks “how do I protect the information?” (locks, encryption, access control). **Privacy** asks “who may use this data, and why?” (consent, purpose, retention).', '**La sécurité** répond à « comment je protège l’information ? » (verrous, chiffrement, contrôle d’accès). **La privacy** répond à « qui a le droit d’utiliser ces données, et pourquoi ? » (consentement, finalité, durée de conservation).'],
    ['Four complementary approaches: **defensive** (blue team: protect, detect, block), **offensive** (red team, pentests), **organisational** (policies, training, governance) and **legal** (compliance).', 'Quatre approches complémentaires : **défensive** (équipe bleue : protéger, détecter, bloquer), **offensive** (équipe rouge, tests d’intrusion), **organisationnelle** (politiques, formation, gouvernance) et **juridique** (conformité).'],
  ]),
  h('cia', 'The CIA triad', 'La triade CIA'),
  table([['Pillar', 'Pilier'], ['Definition', 'Définition'], ['Real example', 'Exemple réel']], [
    [['Confidentiality', 'Confidentialité'], ['Only authorised people can access the information (a sealed envelope).', 'Seules les personnes autorisées accèdent à l’information (une enveloppe scellée).'], ['The CNSS leak: ID numbers and bank details published.', 'La fuite CNSS : CIN et coordonnées bancaires publiés.']],
    [['Integrity', 'Intégrité'], ['Information stays accurate and is changed only by authorised people (a notarised contract).', 'L’information reste exacte et n’est modifiée que par les personnes autorisées (un contrat signé devant notaire).'], ['CEO fraud: a supplier’s bank details are replaced by the attacker’s.', 'Fraude au président : les coordonnées bancaires d’un fournisseur sont remplacées par celles de l’attaquant.']],
    [['Availability', 'Disponibilité'], ['Information is accessible when authorised people need it (a safe whose code is lost is useless).', 'L’information est accessible quand les personnes autorisées en ont besoin (un coffre dont on a perdu le code est inutile).'], ['WannaCry: hospital records encrypted and unreachable.', 'WannaCry : dossiers hospitaliers chiffrés et inaccessibles.']],
  ]),
  tip('CIA is a balance, not a ranking: more access controls protect confidentiality but can slow legitimate access (availability). The right balance depends on the context.', 'La CIA est un équilibre, pas une hiérarchie : plus de contrôles d’accès protègent la confidentialité mais peuvent ralentir l’accès légitime (disponibilité). Le bon équilibre dépend du contexte.'),
  h('assets', 'Information assets', 'Les actifs informationnels'),
  p('An asset is anything that has value for an organisation and therefore needs protection (ISO/IEC 27001:2022). Five families: data (customer files, contracts, HR data, intellectual property), hardware, software, people (skills, privileged access) and image and reputation.', 'Un actif est tout élément ayant de la valeur pour une organisation et nécessitant donc une protection (ISO/IEC 27001:2022). Cinq familles : données (dossiers clients, contrats, données RH, propriété intellectuelle), matériel, logiciels, personnes (compétences, accès privilégiés) et image et réputation.'),
  h('risk', 'Threat, vulnerability and risk', 'Menace, vulnérabilité et risque'),
  ul([
    ['A **threat** is anything that could harm an asset (NIST SP 800-30). It is outside your control, like a storm approaching. Four families: intentional human, accidental human, technical, natural or environmental.', 'Une **menace** est tout ce qui pourrait nuire à un actif (NIST SP 800-30). Elle échappe à votre contrôle, comme un orage qui approche. Quatre familles : humaine intentionnelle, humaine accidentelle, technique, naturelle ou environnementale.'],
    ['A **vulnerability** is a weakness a threat could exploit: the door left ajar. It is on your side, so you can reduce it. Four kinds: technical, human, organisational, physical.', 'Une **vulnérabilité** est une faiblesse qu’une menace pourrait exploiter : la porte laissée entrouverte. Elle est de votre côté, vous pouvez donc la réduire. Quatre catégories : techniques, humaines, organisationnelles, physiques.'],
    ['**Risk = Threat × Vulnerability × Impact.** Example: an unencrypted work laptop full of customer data taken on a trip scores 2 × 3 × 3 = 18 out of 27, a high priority.', '**Risque = Menace × Vulnérabilité × Impact.** Exemple : un portable professionnel non chiffré contenant des données clients emporté en déplacement obtient 2 × 3 × 3 = 18 sur 27, une priorité élevée.'],
  ]),
  h('surface', 'The attack surface and how to reduce it', 'La surface d’attaque et comment la réduire'),
  p('The attack surface is every point through which a threat could get in or take data out. Personally: your accounts, devices, habits and exposed data. For an organisation: every employee’s accounts and devices, servers, websites, cloud services and connected suppliers.', 'La surface d’attaque est l’ensemble des points par lesquels une menace pourrait entrer ou extraire des données. À titre personnel : vos comptes, appareils, habitudes et données exposées. Pour une organisation : les comptes et appareils de tous les employés, serveurs, sites web, services cloud et prestataires connectés.'),
  ul([
    ['**Least privilege**: give each person or system only the access their job needs.', '**Moindre privilège** : n’accorder à chacun que les accès nécessaires à sa mission.'],
    ['**Regular inventory**: list accounts, devices and applications, and remove what is no longer needed.', '**Inventaire régulier** : recenser comptes, appareils et applications, et supprimer ce qui ne sert plus.'],
    ['**Segmentation**: separate work and personal uses, isolate sensitive systems.', '**Segmentation** : séparer usages professionnels et personnels, isoler les systèmes sensibles.'],
    ['**Systematic updates**: close known vulnerabilities as soon as fixes are available.', '**Mises à jour systématiques** : fermer les vulnérabilités connues dès que les correctifs existent.'],
  ]),
  ...takeaways([
    ['The CIA triad (Confidentiality, Integrity, Availability) structures every security analysis.', 'La triade CIA (Confidentialité, Intégrité, Disponibilité) structure toute analyse de sécurité.'],
    ['An asset is anything of value: data, hardware, software, people, image.', 'Un actif est tout ce qui a de la valeur : données, matériel, logiciels, personnes, image.'],
    ['The threat is outside; the vulnerability is on your side, and that is what you can reduce.', 'La menace est extérieure ; la vulnérabilité est de votre côté, c’est elle que vous pouvez réduire.'],
    ['Risk combines threat, vulnerability and impact: not all risks are equal.', 'Le risque combine menace, vulnérabilité et impact : tous les risques ne se valent pas.'],
    ['The attack surface is every entry point, and good habits shrink it.', 'La surface d’attaque est l’ensemble des points d’entrée, et de bonnes habitudes la réduisent.'],
  ]),
];

const m3: Block[] = [
  h('what', 'What is malware?', 'Qu’est-ce qu’un malware ?'),
  p('Malware (malicious software) is any program designed to harm a system, steal data or take control of it without the user’s consent. It is the tool through which a threat exploits a vulnerability to damage an asset. One incident often combines several kinds, for example a Trojan that installs ransomware. 48% of incidents analysed in 2026 involve ransomware or other malware (Verizon DBIR).', 'Un malware (logiciel malveillant) est tout programme conçu pour nuire à un système, voler des données ou en prendre le contrôle sans le consentement de l’utilisateur. C’est l’outil par lequel une menace exploite une vulnérabilité pour porter atteinte à un actif. Un même incident combine souvent plusieurs types, par exemple un cheval de Troie qui installe un rançongiciel. 48 % des incidents analysés en 2026 impliquent un rançongiciel ou un autre malware (Verizon DBIR).'),
  h('families', 'The eight families', 'Les huit familles'),
  table([['Family', 'Famille'], ['How it spreads', 'Mode de propagation'], ['Main goal', 'Objectif principal']], [
    [['Virus', 'Virus'], ['Attaches to a host file; needs a human action (e.g. enabling macros)', 'S’attache à un fichier hôte ; nécessite une action humaine (ex. activer les macros)'], ['Corrupt or destroy', 'Corrompre ou détruire']],
    [['Worm', 'Ver'], ['On its own, through the network, by exploiting a flaw', 'Seul, via le réseau, en exploitant une faille'], ['Spread massively', 'Se propager massivement']],
    [['Trojan', 'Cheval de Troie'], ['Installed willingly by a deceived user (a “free PDF converter”)', 'Installé volontairement par une victime trompée (un « convertisseur PDF gratuit »)'], ['Open an access', 'Ouvrir un accès']],
    [['Spyware, keylogger', 'Logiciel espion, keylogger'], ['Discreetly, via a Trojan or attachment', 'Discrètement, via un cheval de Troie ou une pièce jointe'], ['Collect data, passwords, keystrokes', 'Collecter données, mots de passe, frappes']],
    [['Ransomware', 'Rançongiciel'], ['Phishing, stolen credentials, unpatched flaw', 'Hameçonnage, identifiants volés, faille non corrigée'], ['Encrypt and extort (often double extortion)', 'Chiffrer et extorquer (souvent double extorsion)']],
    [['Rootkit', 'Rootkit'], ['Installed after an intrusion, deep in the system', 'Installé après intrusion, au cœur du système'], ['Hide and keep privileged access', 'Se cacher et garder un accès privilégié']],
    [['Botnet', 'Botnet'], ['Infected “zombie” machines controlled remotely', 'Machines « zombies » infectées et pilotées à distance'], ['DDoS attacks, spam, resale', 'Attaques DDoS, spam, revente']],
    [['Adware, PUP', 'Adware, PUP'], ['Bundled with free software', 'Installé avec un logiciel gratuit'], ['Ads, redirects, slowdowns', 'Publicités, redirections, ralentissements']],
  ]),
  warn('The most common confusion: a worm spreads by itself through the network; a botnet is a network of infected machines controlled by an attacker.', 'La confusion la plus fréquente : un ver se propage seul via le réseau ; un botnet est un réseau de machines infectées pilotées par un attaquant.'),
  h('ransomware', 'Anatomy of a ransomware attack', 'Anatomie d’une attaque par rançongiciel'),
  ol([
    ['**Initial intrusion**: phishing, stolen credentials or an unpatched vulnerability.', '**Intrusion initiale** : hameçonnage, identifiants volés ou vulnérabilité non corrigée.'],
    ['**Dwell time and reconnaissance**: the attacker explores the network, often for days or weeks.', '**Latence et reconnaissance** : l’attaquant explore le réseau, souvent pendant des jours ou des semaines.'],
    ['**Data exfiltration**: sensitive data is quietly copied out.', '**Exfiltration** : les données sensibles sont discrètement copiées à l’extérieur.'],
    ['**Mass encryption**: files are locked on as many machines as possible at once.', '**Chiffrement massif** : les fichiers sont verrouillés sur un maximum de machines en même temps.'],
    ['**Ransom demand**, with the threat to publish the stolen data. Paying guarantees neither recovery nor discretion.', '**Demande de rançon**, avec menace de publier les données volées. Payer ne garantit ni la récupération ni la discrétion.'],
  ]),
  p('Real cases: WannaCry (2017) combined a worm for spreading and ransomware for impact; Marks & Spencer (2025) started with manipulating a help desk, not a technical flaw.', 'Cas réels : WannaCry (2017) combinait un ver pour la propagation et un rançongiciel pour l’impact ; Marks & Spencer (2025) a commencé par la manipulation d’un service d’assistance, pas par une faille technique.'),
  h('vectors', 'Infection vectors and warning signs', 'Vecteurs d’infection et signes d’alerte'),
  p('Whatever the family, the door is usually the same: phishing attachments, links to compromised or fake sites, unchecked USB keys, software downloaded outside approved channels, and missing updates.', 'Quelle que soit la famille, la porte d’entrée est souvent la même : pièces jointes d’hameçonnage, liens vers des sites compromis ou imités, clés USB non contrôlées, logiciels téléchargés hors des canaux approuvés et mises à jour manquantes.'),
  ul([
    ['Sudden, unexplained slowness; programs starting on their own; unusual disk or network activity at rest.', 'Ralentissement soudain et inexpliqué ; programmes qui se lancent seuls ; activité disque ou réseau anormale au repos.'],
    ['Renamed or unreadable files with an unusual extension.', 'Fichiers renommés ou illisibles, avec une extension inhabituelle.'],
    ['Unexpected pop-ups, antivirus disabled without your action, contacts receiving odd messages from you.', 'Fenêtres inattendues, antivirus désactivé sans votre action, contacts recevant des messages étranges de votre part.'],
  ]),
  h('protect', 'Protection and first-aid reflexes', 'Protection et réflexes de premiers secours'),
  p('Defence works in layers: antivirus (known signatures), EDR (continuous behaviour monitoring), firewall, filtering of email and web, updates, and backups. If you suspect an infection: disconnect the machine from the network, do not switch it off or try to clean it yourself, write down what you saw, and report it immediately to IT.', 'La défense fonctionne par couches : antivirus (signatures connues), EDR (surveillance continue des comportements), pare-feu, filtrage des e-mails et du web, mises à jour et sauvegardes. En cas de suspicion d’infection : déconnectez la machine du réseau, ne l’éteignez pas et n’essayez pas de la nettoyer vous-même, notez ce que vous avez vu et signalez immédiatement au service informatique.'),
  ...takeaways([
    ['Each malware family has its own way of spreading and its own goal.', 'Chaque famille de malware a son propre mode de propagation et son propre objectif.'],
    ['Ransomware is the dominant model, now often with double extortion.', 'Le rançongiciel est le modèle dominant, désormais souvent avec double extorsion.'],
    ['Most infections start with a human action: an attachment, a link, a download.', 'La plupart des infections démarrent par une action humaine : une pièce jointe, un lien, un téléchargement.'],
    ['No single sign is certain, but several together must alert you.', 'Aucun signe n’est certain seul, mais leur combinaison doit alerter.'],
    ['When in doubt: isolate, do not clean it yourself, report quickly.', 'En cas de doute : isoler, ne pas nettoyer soi-même, signaler vite.'],
  ]),
];

const m4: Block[] = [
  h('levers', 'Social engineering and its psychological levers', 'L’ingénierie sociale et ses leviers psychologiques'),
  p('Social engineering is a set of manipulation techniques that push someone to act or disclose information, going around technical controls instead of attacking them. Attackers rely on universal levers: authority, urgency, fear, trust, curiosity, greed, sympathy and scarcity.', 'L’ingénierie sociale est un ensemble de techniques de manipulation qui poussent une personne à agir ou à divulguer une information, en contournant les contrôles techniques plutôt qu’en les attaquant. Les attaquants s’appuient sur des leviers universels : autorité, urgence, peur, confiance, curiosité, cupidité, sympathie et rareté.'),
  h('phishing', 'Phishing and its five ingredients', 'Le phishing et ses cinq ingrédients'),
  ol([
    ['**A spoofed sender**: an address that looks almost exactly like a legitimate one.', '**Un expéditeur imité** : une adresse qui ressemble à s’y méprendre à une adresse légitime.'],
    ['**A pressing tone**: short deadline, threat of suspension or penalty.', '**Un ton pressant** : délai court, menace de suspension ou de pénalité.'],
    ['**A call to action**: a link or an attachment to open.', '**Un appel à l’action** : un lien ou une pièce jointe à ouvrir.'],
    ['**A believable look**: logo, layout and vocabulary copied from the imitated organisation.', '**Un habillage crédible** : logo, mise en forme et vocabulaire imitant l’entité visée.'],
    ['**A fraudulent destination**: a copied site or a trapped file behind the link.', '**Une destination frauduleuse** : un site copie ou un fichier piégé derrière le lien.'],
  ]),
  h('techniques', 'The techniques compared', 'Les techniques comparées'),
  table([['Technique', 'Technique'], ['Channel', 'Canal'], ['Main goal', 'Objectif principal']], [
    [['Phishing', 'Phishing'], ['Mass, untargeted email', 'E-mail de masse, non ciblé'], ['Steal credentials or data', 'Vol d’identifiants ou de données']],
    [['Spear phishing', 'Spear phishing'], ['Personalised email using real information', 'E-mail personnalisé avec de vraies informations'], ['Reach a specific person or role', 'Atteindre une personne ou une fonction précise']],
    [['Whaling, CEO fraud (BEC)', 'Whaling, fraude au président (BEC)'], ['Impersonating an executive', 'Usurpation d’un dirigeant'], ['Fraudulent bank transfer', 'Virement frauduleux']],
    [['Smishing, vishing', 'Smishing, vishing'], ['Text message, phone call', 'SMS, appel téléphonique'], ['Real-time manipulation', 'Manipulation directe en temps réel']],
    [['Quishing', 'Quishing'], ['A trapped QR code (poster, flyer, email)', 'Un QR code piégé (affiche, flyer, e-mail)'], ['Redirect to a fake site', 'Rediriger vers un faux site']],
    [['Pretexting', 'Pretexting'], ['A built-up scenario and false role', 'Un scénario construit et un faux rôle'], ['Obtain information step by step', 'Obtenir des informations progressivement']],
    [['Baiting, quid pro quo', 'Baiting, quid pro quo'], ['A “lost” USB key; a service in exchange', 'Une clé USB « oubliée » ; un service en échange'], ['Infect a workstation, get access', 'Infecter un poste, obtenir un accès']],
    [['Tailgating', 'Tailgating'], ['Following someone through a secured door', 'Suivre quelqu’un à travers une porte sécurisée'], ['Physical access to the premises', 'Accès physique aux locaux']],
  ]),
  p('Real cases: Marks & Spencer (2025) through its help desk; the Rimasauskas fraud that took over US$100 million from Google and Meta with fake invoices (2013-2015); Crelan Bank (2016), €70 million lost to CEO fraud.', 'Cas réels : Marks & Spencer (2025) via son support informatique ; la fraude Rimasauskas qui a soutiré plus de 100 millions de dollars à Google et Meta avec de fausses factures (2013-2015) ; Crelan Bank (2016), 70 millions d’euros perdus par fraude au président.'),
  tip('An effective phishing email does not necessarily contain spelling mistakes: recent campaigns are often written with almost professional care.', 'Un e-mail de phishing efficace ne comporte pas nécessairement de fautes d’orthographe : les campagnes récentes sont souvent rédigées avec un soin quasi professionnel.'),
  h('signs', 'Warning signs in an email or a website', 'Signaux d’alerte dans un e-mail ou un site'),
  ul([
    ['A sender address slightly different from the usual one; an unusual, pressing or threatening tone.', 'Une adresse d’expéditeur légèrement différente de l’habituelle ; un ton inhabituel, pressant ou menaçant.'],
    ['A link whose real destination (hover over it) does not match the official domain.', 'Un lien dont la vraie destination (survolez-le) ne correspond pas au domaine officiel.'],
    ['An unexpected attachment, or a request to enable macros.', 'Une pièce jointe inattendue, ou une demande d’activer les macros.'],
    ['On a website: read the full address letter by letter. The padlock only means the connection is encrypted, not that the site is honest.', 'Sur un site : lisez l’adresse complète lettre par lettre. Le cadenas indique seulement que la connexion est chiffrée, pas que le site est honnête.'],
  ]),
  h('reflexes', 'Reflexes before acting, and after a click', 'Réflexes avant d’agir, et après un clic'),
  ol([
    ['**Slow down**: never act under the pressure of the message.', '**Ralentir** : ne jamais agir sous la pression du message.'],
    ['**Check the sender**: the full address, not just the display name.', '**Vérifier l’expéditeur** : l’adresse complète, pas seulement le nom affiché.'],
    ['**Hover over links** before clicking.', '**Survoler les liens** avant de cliquer.'],
    ['**Use a second channel**: call the person on a number you already know.', '**Utiliser un second canal** : rappeler la personne sur un numéro déjà connu.'],
    ['**Report** the message, even if you did not click.', '**Signaler** le message, même sans avoir cliqué.'],
  ]),
  tip('Already clicked or replied? Do not panic and do not hide it: disconnect if in doubt, change the password concerned and report immediately. Each report lets the organisation block the same campaign for everyone.', 'Déjà cliqué ou répondu ? Pas de panique et pas de dissimulation : déconnectez en cas de doute, changez le mot de passe concerné et signalez immédiatement. Chaque signalement permet à l’organisation de bloquer la même campagne pour tous.'),
  ...takeaways([
    ['Social engineering exploits universal psychological levers rather than technical flaws.', 'L’ingénierie sociale exploite des ressorts psychologiques universels plutôt que des failles techniques.'],
    ['Phishing, spear phishing and whaling differ by how targeted and personalised they are.', 'Phishing, spear phishing et whaling se distinguent par leur niveau de ciblage et de personnalisation.'],
    ['Smishing, vishing and quishing apply the same principles to other channels.', 'Smishing, vishing et quishing appliquent les mêmes principes à d’autres canaux.'],
    ['Slowing down, checking the sender and using a second channel are the most protective reflexes.', 'Ralentir, vérifier l’expéditeur et utiliser un second canal sont les réflexes les plus protecteurs.'],
    ['Reporting a suspicious message protects the whole organisation, not only you.', 'Signaler un message suspect protège toute l’organisation, pas seulement soi-même.'],
  ]),
];

const m5: Block[] = [
  h('auth', 'Authentication and its three factors', 'L’authentification et ses trois facteurs'),
  p('Authentication is how a system checks that you are who you claim to be before giving access. It uses three families of factors: something you know (password, PIN), something you have (phone, security key) and something you are (fingerprint, face). The password remains the most attacked link: easy to obtain by social engineering and easy to guess or crack.', 'L’authentification est la façon dont un système vérifie que vous êtes bien celui que vous prétendez être avant de vous donner accès. Elle repose sur trois familles de facteurs : ce que l’on sait (mot de passe, code PIN), ce que l’on possède (téléphone, clé de sécurité) et ce que l’on est (empreinte, visage). Le mot de passe reste le maillon le plus attaqué : facile à obtenir par ingénierie sociale et facile à deviner ou à casser.'),
  h('attacks', 'How passwords are cracked', 'Comment les mots de passe sont cassés'),
  ul([
    ['**Brute force**: trying every possible combination.', '**Force brute** : tester toutes les combinaisons possibles.'],
    ['**Dictionary attack**: trying lists of common or already leaked passwords.', '**Attaque par dictionnaire** : tester des listes de mots de passe courants ou déjà fuités.'],
    ['**Credential stuffing**: reusing email-password pairs from an old leak on many other services, betting on reuse.', '**Credential stuffing** : réutiliser des couples e-mail/mot de passe issus d’une fuite sur de nombreux autres services, en pariant sur la réutilisation.'],
    ['**Guessing from personal information** and **phishing**: the most predictable passwords fall first.', '**Devinette à partir d’informations personnelles** et **hameçonnage** : les mots de passe les plus prévisibles tombent en premier.'],
  ]),
  p('Real case: the LinkedIn breach (2012) exposed more than 117 million email-password pairs, stored with weak hashing; the leak was only fully revealed years later.', 'Cas réel : la fuite LinkedIn (2012) a exposé plus de 117 millions de couples e-mail/mot de passe, stockés avec un hachage faible ; la fuite n’a été pleinement révélée que plusieurs années plus tard.'),
  h('strong', 'Building a strong password', 'Construire un mot de passe robuste'),
  p('A weak password is above all a predictable one, like “Marrakech89” (home town + birth year). A passphrase joins several unrelated words: long, so it resists brute force, and easy to remember. Symbols and capitals count less than people think; length and unpredictability count most.', 'Un mot de passe faible est avant tout un mot de passe prévisible, comme « Marrakech89 » (ville + année de naissance). Une phrase de passe assemble plusieurs mots sans lien logique : longue, donc résistante à la force brute, et facile à retenir. Les symboles et majuscules comptent moins qu’on ne le pense ; la longueur et l’imprévisibilité comptent le plus.'),
  warn('Reusing a password means one leak, even on a minor site, opens every account that uses it.', 'Réutiliser un mot de passe signifie qu’une seule fuite, même sur un site secondaire, ouvre tous les comptes qui l’utilisent.'),
  h('manager', 'Password managers', 'Les gestionnaires de mots de passe'),
  p('A password manager generates, stores and fills a unique, complex password for each service, protected by one master password. Prefer a recognised solution, ideally the one provided by your IT department; choose a long, unique master password and protect the manager itself with MFA.', 'Un gestionnaire de mots de passe génère, stocke et remplit un mot de passe unique et complexe pour chaque service, protégé par un seul mot de passe maître. Privilégiez une solution reconnue, idéalement celle fournie par votre service informatique ; choisissez un mot de passe maître long et unique et protégez le gestionnaire lui-même par MFA.'),
  h('mfa', 'Multi-factor authentication and passkeys', 'L’authentification multifacteur et les passkeys'),
  table([['Setup', 'Configuration'], ['Feature', 'Caractéristique'], ['Protection', 'Niveau de protection']], [
    [['Password only', 'Mot de passe seul'], ['One factor, often reused', 'Un seul facteur, souvent réutilisé'], ['Minimal, a favourite target', 'Minimale, cible privilégiée']],
    [['Password + SMS code', 'Mot de passe + code SMS'], ['Two factors, the second is weak', 'Deux facteurs, le second est vulnérable'], ['Good, but open to SIM swapping', 'Bonne, mais faille du SIM swapping']],
    [['Password + authenticator app or key', 'Mot de passe + application ou clé'], ['Two factors, robust second factor', 'Deux facteurs, second facteur robuste'], ['Very good against stolen credentials', 'Très bonne contre le vol d’identifiants']],
    [['Passkey', 'Passkey'], ['No shared secret is sent', 'Aucun secret partagé transmis'], ['The strongest, resists phishing', 'La plus robuste, résiste au phishing']],
  ]),
  p('MFA blocks the vast majority of automated account takeovers. Its limits: SIM swapping (an attacker convinces the phone operator to move your number, as in Terpin v. AT&T, 2018) and MFA fatigue (at Uber in 2022 an attacker sent repeated push requests until one was approved).', 'Le MFA bloque la très grande majorité des prises de contrôle de compte automatisées. Ses limites : le SIM swapping (un attaquant convainc l’opérateur de transférer votre numéro, comme dans l’affaire Terpin contre AT&T, 2018) et la fatigue MFA (chez Uber en 2022, un attaquant a envoyé des demandes répétées jusqu’à ce que l’une soit approuvée).'),
  tip('Never approve an authentication request you did not start, and report it immediately.', 'N’approuvez jamais une demande d’authentification que vous n’avez pas initiée, et signalez-la immédiatement.'),
  h('org', 'Access in the organisation and what to do if compromised', 'Les accès en entreprise et que faire en cas de compromission'),
  p('Least privilege and Zero Trust: each employee gets only the access their role needs, reviewed when they change role or leave. Never share accounts: nobody can then tell who did what. If an account may be compromised: change the password from a trusted device, change it everywhere it was reused, check the account activity, turn on MFA and tell IT.', 'Moindre privilège et Zero Trust : chaque collaborateur n’obtient que les accès nécessaires à sa fonction, revus quand il change de poste ou part. Ne partagez jamais un compte : personne ne peut plus savoir qui a fait quoi. En cas de compromission suspectée : changez le mot de passe depuis un appareil de confiance, changez-le partout où il était réutilisé, vérifiez l’activité du compte, activez le MFA et prévenez le service informatique.'),
  ...takeaways([
    ['A strong password is above all unpredictable; length alone is not enough.', 'Un mot de passe robuste est avant tout imprévisible ; la longueur seule ne suffit pas.'],
    ['Reusing passwords multiplies the impact of a single leak.', 'La réutilisation de mots de passe démultiplie l’impact d’une seule fuite.'],
    ['A password manager makes “one unique password per account” practical.', 'Un gestionnaire de mots de passe rend praticable « un mot de passe unique par compte ».'],
    ['MFA neutralises most automated credential theft.', 'Le MFA neutralise la grande majorité des vols d’identifiants automatisés.'],
    ['Never approve an unsolicited authentication request, and report it.', 'Ne jamais approuver une demande d’authentification non sollicitée, et la signaler.'],
  ]),
];

const m6: Block[] = [
  h('beyond', 'Security does not stop at the office door', 'La sécurité ne s’arrête pas à la porte du bureau'),
  p('The office workstation, protected by the company network, is no longer the only way into work data. Smartphones, laptops on the move, home networks and public spaces are now part of the attack surface, often with fewer protections.', 'Le poste fixe, protégé par le réseau de l’entreprise, n’est plus le seul accès aux données professionnelles. Smartphones, portables en déplacement, réseaux domestiques et espaces publics font désormais partie de la surface d’attaque, souvent avec moins de protections.'),
  h('mobile', 'Securing your smartphone', 'Sécuriser son smartphone'),
  ul([
    ['Lock screen with a code or biometrics, automatic lock, encryption, and updates installed quickly.', 'Verrouillage par code ou biométrie, verrouillage automatique, chiffrement et mises à jour installées rapidement.'],
    ['Install apps only from official stores and check their permissions (contacts, location, microphone) before accepting. A “free battery optimiser” from a third-party site is a classic disguised app.', 'N’installez des applications que depuis les magasins officiels et vérifiez leurs permissions (contacts, localisation, micro) avant d’accepter. Un « optimiseur de batterie gratuit » trouvé sur un site tiers est une application déguisée classique.'],
    ['BYOD (using a personal device for work) blurs personal and company security: follow your organisation’s rules, and enable remote locate and wipe.', 'Le BYOD (appareil personnel utilisé pour le travail) brouille sécurité personnelle et sécurité de l’entreprise : suivez les règles de votre organisation et activez la localisation et l’effacement à distance.'],
  ]),
  h('wifi', 'Public Wi-Fi and the fake access point', 'Le Wi-Fi public et le faux point d’accès'),
  p('On public Wi-Fi, unencrypted traffic can be read by anyone on the same network, and an attacker can sit between you and the internet. The **evil twin** is a fake access point with the same or a similar name as a legitimate one (“Airport_Free_WiFi”): users connect in confidence and their traffic is intercepted. In 2010 the Firesheep tool showed how easily sessions could be hijacked on shared Wi-Fi.', 'Sur un Wi-Fi public, le trafic non chiffré peut être lu par toute personne connectée au même réseau, et un attaquant peut s’interposer entre vous et Internet. Le **faux point d’accès** (evil twin) porte un nom identique ou proche d’un réseau légitime (« Aeroport_Free_WiFi ») : les utilisateurs s’y connectent en confiance et leur trafic est intercepté. En 2010, l’outil Firesheep a montré la facilité de détournement des sessions sur un Wi-Fi partagé.'),
  tip('A network name never guarantees anything on its own. Ask staff for the official name, prefer your phone’s hotspot, and turn on the company VPN before anything else. Never turn the VPN off “to go faster”.', 'Un nom de réseau ne garantit jamais rien à lui seul. Demandez le nom officiel au personnel, préférez le partage de connexion de votre téléphone, et activez le VPN professionnel avant toute chose. Ne désactivez jamais le VPN « pour aller plus vite ».'),
  h('remote', 'Remote work and public spaces', 'Télétravail et espaces publics'),
  ul([
    ['Home network: change the router’s default password, use WPA2 or WPA3, update the router, and keep connected family devices on a separate network if possible.', 'Réseau domestique : changez le mot de passe par défaut du routeur, utilisez WPA2 ou WPA3, mettez le routeur à jour et isolez si possible les objets connectés familiaux sur un réseau séparé.'],
    ['Work equipment at home: lock the computer when you step away, do not let family members use it, and do not mix personal uses.', 'Matériel professionnel à domicile : verrouillez l’ordinateur en vous absentant, ne le laissez pas à la famille et ne mélangez pas les usages personnels.'],
    ['In trains, cafés and coworking spaces: beware of shoulder surfing (use a privacy filter) and of confidential phone calls overheard by strangers.', 'Dans les trains, cafés et espaces de coworking : méfiez-vous de l’observation indiscrète (filtre de confidentialité) et des appels confidentiels entendus par des inconnus.'],
  ]),
  p('Real case: Colonial Pipeline (2021). An attacker used a valid VPN password, probably from an earlier leak, on an account without MFA. The ransomware that followed temporarily stopped a major pipeline in the United States.', 'Cas réel : Colonial Pipeline (2021). Un attaquant a utilisé un mot de passe VPN valide, probablement issu d’une fuite antérieure, sur un compte sans MFA. Le rançongiciel qui a suivi a provoqué l’arrêt temporaire d’un oléoduc majeur aux États-Unis.'),
  h('hygiene', 'Everyday cyber hygiene', 'La cyberhygiène au quotidien'),
  p('Cyber hygiene is a set of small, regular habits that, together, durably reduce exposure, like washing your hands. Automatic screen lock, picking up printouts at once and shredding sensitive paper, a clean desk with nothing sensitive left visible, and an up-to-date browser.', 'La cyberhygiène est un ensemble de petites habitudes régulières qui, ensemble, réduisent durablement l’exposition, comme se laver les mains. Verrouillage automatique de l’écran, impressions récupérées aussitôt et documents sensibles détruits, bureau propre sans rien de sensible visible, navigateur à jour.'),
  table([['Context', 'Contexte'], ['Main risk', 'Risque principal'], ['Protective reflex', 'Réflexe de protection']], [
    [['Office', 'Bureau'], ['Limited, network managed by the company', 'Limité, réseau maîtrisé par l’entreprise'], ['Follow internal procedures', 'Suivre les procédures internes']],
    [['Travel, public Wi-Fi', 'Déplacement, Wi-Fi public'], ['Interception, fake access points', 'Interception, faux points d’accès'], ['VPN always, check the network', 'VPN systématique, vérifier le réseau']],
    [['Remote work', 'Télétravail'], ['Weakly secured home network', 'Réseau domestique peu sécurisé'], ['Updated router, separate uses', 'Routeur à jour, séparation des usages']],
    [['Public space', 'Espace public'], ['Shoulder surfing, eavesdropping', 'Observation indiscrète, écoute'], ['Privacy filter, discretion', 'Filtre d’écran, discrétion']],
  ]),
  ...takeaways([
    ['A locked, up-to-date smartphone is the first protection against loss or theft.', 'Un smartphone verrouillé et à jour reste la première protection contre la perte ou le vol.'],
    ['Always treat public Wi-Fi with caution, ideally with the VPN on.', 'Le Wi-Fi public doit toujours être abordé avec prudence, VPN activé de préférence.'],
    ['Remote work needs the same security as the office, in a less controlled setting.', 'Le télétravail exige la même sécurité qu’au bureau, dans un environnement moins contrôlé.'],
    ['Confidentiality also plays out offline: discretion, tidiness, physical vigilance.', 'La confidentialité se joue aussi hors du numérique : discrétion, rangement, vigilance physique.'],
    ['Everyday cyber hygiene relies on regular small reflexes, not exceptional measures.', 'La cyberhygiène quotidienne repose sur de petits réflexes réguliers, pas sur des mesures exceptionnelles.'],
  ]),
];

const m7: Block[] = [
  h('backup', 'Backups: the best insurance', 'Les sauvegardes : la meilleure assurance'),
  p('Even the best human reflex does not always prevent data from being lost, stolen or encrypted. Against ransomware, a recent backup that really works is the only way to recover without paying.', 'Même le meilleur réflexe humain n’empêche pas toujours qu’une donnée soit perdue, volée ou chiffrée. Face au rançongiciel, une sauvegarde récente et réellement fonctionnelle est le seul moyen de repartir sans payer.'),
  ul([
    ['**The 3-2-1 rule**: at least **3** copies of important data, on **2** different media, with **1** copy off-site or offline.', '**La règle 3-2-1** : au moins **3** copies des données importantes, sur **2** supports différents, dont **1** copie hors site ou déconnectée.'],
    ['Backup types: **full** (everything each time), **incremental** (only what changed since the last backup), **differential** (what changed since the last full backup).', 'Types de sauvegarde : **complète** (tout à chaque fois), **incrémentielle** (seulement ce qui a changé depuis la dernière sauvegarde), **différentielle** (ce qui a changé depuis la dernière complète).'],
    ['**Test restores regularly**, not just the backup itself: a backup that was never tested may not work on the day you need it.', '**Testez régulièrement la restauration**, pas seulement la sauvegarde : une sauvegarde jamais testée peut ne pas fonctionner le jour où on en a besoin.'],
  ]),
  p('Real case: the Irish health service HSE (2021). Ransomware paralysed most IT systems; hospitals went back to paper for weeks, and full recovery took months.', 'Cas réel : le service de santé irlandais HSE (2021). Un rançongiciel a paralysé la plupart des systèmes ; les hôpitaux sont revenus au papier pendant des semaines, et la restauration complète a pris des mois.'),
  h('cloud', 'The cloud and shared responsibility', 'Le cloud et la responsabilité partagée'),
  p('The cloud means data or applications hosted on remote servers run by a provider: SaaS (ready-to-use software such as email or office tools), PaaS (a platform to build applications) and IaaS (infrastructure: servers, storage). Under **shared responsibility**, the provider secures the infrastructure, but the configuration, the access rights and the sharing settings stay yours.', 'Le cloud désigne des données ou applications hébergées sur des serveurs distants gérés par un prestataire : SaaS (logiciel prêt à l’emploi comme la messagerie ou la bureautique), PaaS (plateforme pour créer des applications) et IaaS (infrastructure : serveurs, stockage). Avec la **responsabilité partagée**, le prestataire sécurise l’infrastructure, mais la configuration, les droits d’accès et les paramètres de partage restent de votre ressort.'),
  warn('A folder set to “anyone with the link” in a hurry is one of the most common leaks. Capital One (2019): a misconfigured application firewall exposed the data of more than 100 million customers.', 'Un dossier réglé à la hâte sur « toute personne disposant du lien » est l’une des fuites les plus fréquentes. Capital One (2019) : un pare-feu applicatif mal configuré a exposé les données de plus de 100 millions de clients.'),
  ul([
    ['Check the sharing level of every folder or link before sending it; prefer named people and an expiry date.', 'Vérifiez le niveau de partage de chaque dossier ou lien avant de l’envoyer ; préférez des personnes nommées et une date d’expiration.'],
    ['Review and remove old shares regularly.', 'Revoyez et supprimez régulièrement les anciens partages.'],
    ['Never use a personal cloud account for work documents: the organisation loses control of them.', 'N’utilisez jamais un compte cloud personnel pour des documents professionnels : l’organisation en perd le contrôle.'],
  ]),
  h('personal', 'Personal data', 'Les données personnelles'),
  p('Personal data is any information about a person who can be identified, directly or indirectly: identity, contact details, financial data, location, health data, and more. A few principles appear in every data protection framework: **minimisation** (collect only what is needed), **purpose** (use it only for the stated aim), **limited retention**, **security**, and **transparency** towards the people concerned.', 'Une donnée personnelle est toute information se rapportant à une personne identifiable, directement ou indirectement : identité, coordonnées, données financières, localisation, données de santé, etc. Quelques principes reviennent dans tous les cadres de protection : **minimisation** (ne collecter que le nécessaire), **finalité** (ne l’utiliser que pour le but annoncé), **durée de conservation limitée**, **sécurité** et **transparence** envers les personnes concernées.'),
  p('In Morocco, law 09-08 frames the processing of personal data, under the control of the CNDP; in Europe, the GDPR. People have rights: access, rectification, erasure and objection. Real case: Equifax (2017), a known vulnerability left unpatched for months exposed the data of about 147 million people.', 'Au Maroc, la loi 09-08 encadre le traitement des données personnelles, sous le contrôle de la CNDP ; en Europe, le RGPD. Les personnes ont des droits : accès, rectification, effacement et opposition. Cas réel : Equifax (2017), une vulnérabilité connue laissée sans correctif pendant des mois a exposé les données d’environ 147 millions de personnes.'),
  h('leak', 'Suspected data leak: what to do', 'Suspicion de fuite : que faire'),
  ol([
    ['**Stay calm**: a quick, methodical reaction limits the real impact.', '**Ne pas paniquer** : une réaction rapide et méthodique limite l’impact réel.'],
    ['**Document** what you saw, when, and which data may be concerned.', '**Documenter** ce qui a été observé, quand, et quelles données sont concernées.'],
    ['**Contain** if you can: remove the public link, recall the email.', '**Limiter** si possible : supprimer le lien public, rappeler l’e-mail.'],
    ['**Report** at once to IT and to the data protection officer, without spreading the information widely.', '**Signaler** immédiatement au service informatique et au correspondant données personnelles, sans diffusion large.'],
  ]),
  ...takeaways([
    ['The 3-2-1 rule and regular restore tests make a backup truly reliable.', 'La règle 3-2-1 et le test régulier de restauration rendent une sauvegarde réellement fiable.'],
    ['The cloud relies on shared responsibility: the configuration is always yours.', 'Le cloud repose sur une responsabilité partagée : la configuration reste toujours de votre ressort.'],
    ['Personal data deserves special care, even in everyday internal use.', 'Une donnée personnelle mérite une vigilance particulière, même dans un usage interne quotidien.'],
    ['Minimisation, purpose and security are the core principles of data protection.', 'Minimisation, finalité et sécurité sont les principes centraux de la protection des données.'],
    ['Report any suspected personal data leak without delay, and without spreading it.', 'Toute suspicion de fuite de données personnelles doit être signalée sans délai, sans diffusion large.'],
  ]),
];

const m8: Block[] = [
  h('functions', 'Who does what in the organisation', 'Qui fait quoi dans l’organisation'),
  p('No organisation trusts its security to a single person or tool: it relies on specialised functions, processes and every employee.', 'Aucune organisation ne confie sa sécurité à une seule personne ou à un seul outil : elle repose sur des fonctions spécialisées, des processus et chaque collaborateur.'),
  table([['Actor', 'Acteur'], ['Role in an incident', 'Rôle en cas d’incident'], ['Expected action', 'Action attendue']], [
    [['Employee', 'Collaborateur'], ['Often the first witness', 'Souvent le premier témoin'], ['Isolate if possible and report at once', 'Isoler si possible et signaler immédiatement']],
    [['IT support', 'Support informatique'], ['First level of technical handling', 'Premier niveau de traitement technique'], ['Qualify and escalate if needed', 'Qualifier et transmettre si nécessaire']],
    [['SOC', 'SOC'], ['24/7 monitoring and in-depth analysis', 'Surveillance continue et analyse approfondie'], ['Contain and investigate', 'Confiner et investiguer']],
    [['CISO', 'RSSI'], ['Security strategy and overall response', 'Stratégie de sécurité et pilotage de la réponse'], ['Coordinate teams, inform management', 'Coordonner les équipes, informer la direction']],
    [['Senior management', 'Direction générale'], ['Strategic decisions and external communication', 'Décisions stratégiques et communication externe'], ['Decide and approve crisis communication', 'Arbitrer et valider la communication de crise']],
  ]),
  h('incident', 'What is an incident, and how serious is it?', 'Qu’est-ce qu’un incident, et quelle est sa gravité ?'),
  p('A security incident is any event, confirmed or suspected, that compromises or threatens the confidentiality, integrity or availability of information. Three levels: **minor** (limited impact, quick fix, e.g. a suspicious email reported and blocked), **major** (significant impact on a service or data), **critical** (essential activities stopped or sensitive data massively exposed). An incident with no visible consequence must still be documented.', 'Un incident de sécurité est tout événement, avéré ou suspecté, qui compromet ou menace la confidentialité, l’intégrité ou la disponibilité de l’information. Trois niveaux : **mineur** (impact limité, résolution rapide, ex. un e-mail suspect signalé et bloqué), **majeur** (impact significatif sur un service ou des données), **critique** (activités essentielles arrêtées ou données sensibles massivement exposées). Un incident sans conséquence visible doit quand même être documenté.'),
  h('cycle', 'The incident handling cycle', 'Le cycle de gestion d’incident'),
  ol([
    ['**Preparation**: procedures, tools and roles defined before anything happens.', '**Préparation** : procédures, outils et rôles définis avant que rien n’arrive.'],
    ['**Detection and analysis**: identify the incident and assess its nature and extent. The earlier, the cheaper; many incidents are first noticed by users.', '**Détection et analyse** : identifier l’incident et évaluer sa nature et son ampleur. Plus c’est tôt, moins c’est coûteux ; beaucoup d’incidents sont d’abord remarqués par les utilisateurs.'],
    ['**Containment**: limit the spread, for example by isolating machines.', '**Confinement** : limiter la propagation, par exemple en isolant des machines.'],
    ['**Eradication and recovery**: remove the cause completely, then restore systems safely.', '**Éradication et récupération** : supprimer complètement la cause, puis restaurer les systèmes en sécurité.'],
    ['**Lessons learned**: a structured review to improve, which feeds back into preparation.', '**Retour d’expérience** : une analyse structurée pour s’améliorer, qui alimente la préparation.'],
  ]),
  tip('A blame-free culture works better: an organisation that punishes whoever triggered an incident discourages fast, honest reporting, which is the single most decisive factor in any response.', 'Une culture sans blâme est plus efficace : une organisation qui sanctionne la personne à l’origine d’un incident décourage le signalement rapide et honnête, l’élément le plus déterminant de toute réponse.'),
  h('crisis', 'Crisis communication', 'La communication de crise'),
  p('Communicate only through the designated channels and spokespeople, never on your own or on social networks; share facts, not guesses; and do not hide the incident. Uber (2016) concealed a breach affecting tens of millions of users and paid the attackers to delete the data and keep quiet; it came out a year later, with penalties and a major loss of trust.', 'Communiquez uniquement via les canaux et porte-parole désignés, jamais de votre propre initiative ni sur les réseaux sociaux ; partagez des faits, pas des suppositions ; et ne dissimulez pas l’incident. Uber (2016) a caché une violation touchant des dizaines de millions d’utilisateurs et payé les attaquants pour supprimer les données et se taire ; l’affaire a éclaté un an plus tard, avec sanctions et perte de confiance majeure.'),
  h('bcp', 'Business continuity and disaster recovery', 'Continuité et reprise d’activité'),
  ul([
    ['The **business continuity plan (BCP)** answers: how do we keep essential activities running *during* a major incident (manual procedures, backup sites)?', 'Le **plan de continuité d’activité (PCA)** répond à : comment maintenir les activités essentielles *pendant* un incident majeur (procédures manuelles, sites de repli) ?'],
    ['The **disaster recovery plan (DRP)** answers: how do we restore systems and normal operations *after* the incident?', 'Le **plan de reprise d’activité (PRA)** répond à : comment restaurer les systèmes et le fonctionnement normal *après* l’incident ?'],
    ['Tabletop exercises test both plans on a fictitious but realistic scenario before a real crisis.', 'Les exercices sur table testent ces deux plans sur un scénario fictif mais réaliste avant une vraie crise.'],
  ]),
  p('Real case: Maersk (2017). The NotPetya malware destroyed almost all of its IT in a few hours; more than 4,000 servers and 45,000 computers had to be rebuilt, and one domain controller that happened to be offline in an African subsidiary saved the central directory.', 'Cas réel : Maersk (2017). Le malware NotPetya a détruit en quelques heures la quasi-totalité de son informatique ; plus de 4 000 serveurs et 45 000 postes ont dû être reconstruits, et un contrôleur de domaine resté hors ligne par hasard dans une filiale africaine a permis de reconstituer l’annuaire central.'),
  ...takeaways([
    ['Cybersecurity in the organisation relies on specialised functions, and on every employee.', 'La cybersécurité en entreprise repose sur des fonctions spécialisées, mais aussi sur chaque collaborateur.'],
    ['The incident handling cycle runs from preparation to lessons learned, in a loop.', 'Le cycle de gestion d’incident va de la préparation au retour d’expérience, de façon circulaire.'],
    ['Coordinated crisis communication limits the impact far better than haste or concealment.', 'Une communication de crise coordonnée limite l’impact bien mieux qu’une communication précipitée ou une dissimulation.'],
    ['Business continuity and disaster recovery answer two different, complementary questions.', 'Continuité et reprise d’activité répondent à deux questions différentes et complémentaires.'],
    ['A blame-free culture encourages fast reporting, the most decisive factor of any response.', 'Une culture sans blâme encourage le signalement rapide, élément le plus déterminant de toute réponse.'],
  ]),
];

const m9: Block[] = [
  h('morocco', 'The Moroccan framework', 'Le cadre marocain'),
  table([['Authority', 'Autorité'], ['Reference text', 'Texte de référence'], ['Main scope', 'Périmètre principal']], [
    [['DGSSI', 'DGSSI'], ['Law 05-20 and the DNSSI', 'Loi 05-20 et DNSSI'], ['Security of information systems and vital infrastructures', 'Sécurité des systèmes d’information et des infrastructures d’importance vitale']],
    [['CNDP', 'CNDP'], ['Law 09-08', 'Loi 09-08'], ['Protection of personal data', 'Protection des données à caractère personnel']],
    [['maCERT', 'maCERT'], ['Run by the DGSSI', 'Opéré par la DGSSI'], ['National response to cybersecurity incidents', 'Réponse nationale aux incidents de cybersécurité']],
  ]),
  ul([
    ['The **DGSSI** (created in 2011, part of the National Defence Administration) is Morocco’s national cybersecurity authority.', 'La **DGSSI** (créée en 2011, rattachée à l’Administration de la Défense Nationale) est l’autorité nationale marocaine de cybersécurité.'],
    ['**Law 05-20** (25 July 2020) sets the security rules for the information systems of the State, public bodies and operators of vital infrastructures.', 'La **loi 05-20** (25 juillet 2020) fixe les règles de sécurité des systèmes d’information de l’État, des établissements publics et des opérateurs d’infrastructures d’importance vitale.'],
    ['The **DNSSI** (National Directive for Information Systems Security) turns those obligations into concrete technical measures.', 'La **DNSSI** (Directive Nationale de la Sécurité des Systèmes d’Information) traduit ces obligations en mesures techniques concrètes.'],
    ['**Law 09-08** (18 February 2009) frames personal data processing, enforced by the **CNDP**.', 'La **loi 09-08** (18 février 2009) encadre le traitement des données personnelles, sous le contrôle de la **CNDP**.'],
  ]),
  h('standards', 'International standards', 'Les standards internationaux'),
  ul([
    ['**ISO/IEC 27001**: the international standard for an information security management system, a structured, continuous approach that can be certified.', '**ISO/IEC 27001** : la norme internationale du système de management de la sécurité de l’information, une démarche structurée et continue qui peut être certifiée.'],
    ['**NIST Cybersecurity Framework**: a widely used framework that organises a security programme around six functions: Govern, Identify, Protect, Detect, Respond, Recover.', '**NIST Cybersecurity Framework** : un cadre largement utilisé qui organise un programme de sécurité autour de six fonctions : Gouverner, Identifier, Protéger, Détecter, Répondre, Récupérer.'],
    ['**GDPR**: the European data protection regulation (2018), a worldwide reference that also applies to Moroccan companies handling the data of people in the EU.', '**RGPD** : le règlement européen de protection des données (2018), une référence mondiale qui s’applique aussi aux entreprises marocaines traitant des données de personnes dans l’UE.'],
    ['Sector standards add rules for specific risks, such as **PCI DSS** for card payments.', 'Des normes sectorielles ajoutent des règles pour des risques spécifiques, comme **PCI DSS** pour les paiements par carte.'],
  ]),
  tip('These texts may seem far from your daily work, but they become internal procedures, training, controls and contract clauses that concern every employee.', 'Ces textes peuvent sembler loin de votre quotidien, mais ils se traduisent en procédures internes, formations, contrôles et clauses contractuelles qui concernent chaque collaborateur.'),
  h('audits', 'Audits and certifications', 'Audits et certifications'),
  p('A security audit is a structured review, by an internal team or an independent provider, that checks an organisation against a standard or its own policies. Organisations can be certified (ISO 27001); people can hold professional certifications that attest to a recognised level of skill. A penetration test often reveals what everyone believed was secure.', 'Un audit de sécurité est un examen structuré, mené par une équipe interne ou un prestataire indépendant, qui vérifie une organisation par rapport à un référentiel ou à ses propres politiques. Les organisations peuvent être certifiées (ISO 27001) ; les personnes peuvent obtenir des certifications professionnelles attestant d’un niveau reconnu. Un test d’intrusion révèle souvent ce que tout le monde croyait sécurisé.'),
  h('jobs', 'Cybersecurity jobs', 'Les métiers de la cybersécurité'),
  table([['Job', 'Métier'], ['Typical entry profile', 'Profil d’accès typique'], ['Nature of the work', 'Nature du travail']], [
    [['SOC analyst', 'Analyste SOC'], ['Technical training, often an entry job', 'Formation technique, souvent un poste d’entrée'], ['Continuous monitoring, quick reaction', 'Surveillance continue, réactivité']],
    [['Penetration tester', 'Testeur d’intrusion'], ['Deep technical expertise, certifications', 'Expertise technique approfondie, certifications'], ['Simulated attacks within a legal contract', 'Attaques simulées dans un cadre contractuel']],
    [['GRC consultant', 'Consultant GRC'], ['Legal, organisational or technical', 'Profil juridique, organisationnel ou technique'], ['Compliance, support, audit', 'Conformité, accompagnement, audit']],
    [['CISO', 'RSSI'], ['Seasoned, strategic view', 'Expérience confirmée, vision stratégique'], ['Leading, deciding, reporting', 'Pilotage, arbitrage, reporting']],
  ]),
  p('Many people come to cybersecurity from IT, but also from law, audit, risk management or project management: the paths are more varied than people think.', 'Beaucoup arrivent à la cybersécurité depuis l’informatique, mais aussi depuis le droit, l’audit, la gestion des risques ou la gestion de projet : les parcours sont plus variés qu’on ne le pense.'),
  ...takeaways([
    ['The DGSSI, law 05-20 and the DNSSI are Morocco’s national foundation for information systems security.', 'La DGSSI, la loi 05-20 et la DNSSI forment le socle national marocain de sécurité des systèmes d’information.'],
    ['The CNDP and law 09-08 specifically frame personal data protection in Morocco.', 'La CNDP et la loi 09-08 encadrent spécifiquement la protection des données personnelles au Maroc.'],
    ['ISO 27001, NIST CSF and GDPR are widely recognised international references.', 'ISO 27001, NIST CSF et RGPD sont des références internationales largement reconnues.'],
    ['Audits and certifications turn principles into concrete, recurring checks.', 'Les audits et certifications transforment des principes en vérifications concrètes et récurrentes.'],
    ['Cybersecurity jobs are open to technical and non-technical paths.', 'Les métiers de la cybersécurité sont accessibles par des parcours techniques et non techniques.'],
  ]),
];

const m10: Block[] = [
  h('ai', 'Artificial intelligence, on both sides', 'L’intelligence artificielle, des deux côtés'),
  p('Every major technology helps defenders and attackers at the same time. Attackers use generative AI to write convincing phishing in any language, automate reconnaissance and create deepfakes. Defenders use it in detection tools (EDR, SOC) to spot anomalies faster.', 'Chaque grande technologie profite à la fois aux défenseurs et aux attaquants. Les attaquants utilisent l’IA générative pour rédiger un phishing convaincant dans toutes les langues, automatiser la reconnaissance et créer des deepfakes. Les défenseurs l’intègrent aux outils de détection (EDR, SOC) pour repérer plus vite les anomalies.'),
  h('deepfakes', 'Deepfakes', 'Les deepfakes'),
  p('A deepfake is audio, video or an image generated or altered by AI to imitate a real person’s face or voice. In Hong Kong in 2024, an Arup employee joined a video call where the “CFO” and colleagues were all deepfakes, and made transfers totalling about US$25 million.', 'Un deepfake est un contenu audio, vidéo ou image généré ou modifié par IA pour imiter le visage ou la voix d’une personne réelle. À Hong Kong en 2024, un employé d’Arup a rejoint une visioconférence où le « directeur financier » et les collègues étaient tous des deepfakes, et a effectué des virements d’environ 25 millions de dollars.'),
  tip('Against a deepfake, the reflex is the same as for CEO fraud: check any unusual request through a second channel you already know, however real the voice or face seems.', 'Face à un deepfake, le réflexe est le même que pour la fraude au président : vérifier toute demande inhabituelle par un second canal déjà connu, aussi réels que paraissent la voix ou le visage.'),
  h('genai', 'Using generative AI at work', 'Utiliser l’IA générative au travail'),
  ul([
    ['Confidential information typed into a public AI tool may be stored or reused: never paste customer, HR or strategic data.', 'Les informations confidentielles saisies dans un outil d’IA public peuvent être conservées ou réutilisées : ne collez jamais de données clients, RH ou stratégiques.'],
    ['Prefer tools approved or provided by your organisation, and check the answers: AI can be confidently wrong.', 'Privilégiez les outils validés ou fournis par l’organisation, et vérifiez les réponses : l’IA peut se tromper avec assurance.'],
    ['**Shadow IT**, tools used without IT approval (apps, cloud services, AI), means the organisation loses control of its data.', 'Le **shadow IT**, outils utilisés sans validation du service informatique (applications, cloud, IA), fait perdre à l’organisation le contrôle de ses données.'],
  ]),
  h('iot', 'Connected devices (IoT)', 'Les objets connectés (IoT)'),
  p('Cameras, printers, watches, routers and smart home devices often keep default passwords, rarely get updates and sit on the same network as computers. The Mirai botnet (2016) recruited hundreds of thousands of such devices and took down major websites with DDoS attacks. Reflexes: change default passwords, update, and isolate devices on a separate network. 5G and ever larger networks will connect even more of them.', 'Caméras, imprimantes, montres, routeurs et objets domestiques gardent souvent leur mot de passe par défaut, reçoivent rarement des mises à jour et partagent le réseau des ordinateurs. Le botnet Mirai (2016) a recruté des centaines de milliers de ces objets et fait tomber de grands sites par des attaques DDoS. Réflexes : changer les mots de passe par défaut, mettre à jour, isoler les objets sur un réseau séparé. La 5G et des réseaux toujours plus étendus en connecteront davantage.'),
  table([['Trend', 'Tendance'], ['Related risk', 'Risque associé'], ['Protective reflex', 'Réflexe de protection']], [
    [['Generative AI', 'IA générative'], ['More convincing phishing, data leaks', 'Phishing plus convaincant, fuite de données'], ['Stronger checks, approved tools', 'Vérification renforcée, outils approuvés']],
    [['Deepfakes', 'Deepfakes'], ['Amplified CEO fraud', 'Fraude au président amplifiée'], ['Check through a second channel', 'Vérification par un second canal']],
    [['Connected devices', 'Objets connectés'], ['Recruited into botnets, spying', 'Recrutement en botnet, surveillance'], ['Unique passwords, updates', 'Mots de passe uniques, mises à jour']],
    [['Shadow IT', 'Shadow IT'], ['Loss of control over data', 'Perte de contrôle des données'], ['Approved tools, awareness', 'Outils approuvés, sensibilisation']],
  ]),
  h('plan', 'Your personal action plan', 'Votre plan d’action personnel'),
  p('A personal action plan is a short, prioritised list of concrete actions chosen at the end of the course, to turn what you learned into lasting habits. Look back over the ten modules (fundamentals, threats, identities, work settings and data, organisation and standards, trends), then:', 'Un plan d’action personnel est une liste courte et priorisée d’actions concrètes choisies à la fin de la formation, pour transformer ce que vous avez appris en habitudes durables. Repassez les dix modules (fondamentaux, menaces, identités, contextes de travail et données, organisation et normes, tendances), puis :'),
  ol([
    ['**List** every possible action from the modules.', '**Lister** toutes les actions envisageables issues des modules.'],
    ['**Assess the impact** of each one: which gives the most protection for the least effort?', '**Évaluer l’impact** de chacune : laquelle protège le plus pour le moins d’effort ?'],
    ['**Choose three to five**, personally relevant, with a date (for example: password manager this week, MFA on email and bank, change the router password).', '**En choisir trois à cinq**, personnellement pertinentes, avec une date (par exemple : gestionnaire de mots de passe cette semaine, MFA sur la messagerie et la banque, changer le mot de passe du routeur).'],
    ['**Share** what you learned: each trained person can pass good practices on to colleagues and family.', '**Partager** ce que vous avez appris : chaque personne formée peut transmettre les bonnes pratiques à ses collègues et à sa famille.'],
  ]),
  ...takeaways([
    ['AI and deepfakes amplify known risks rather than create radically new ones.', 'L’IA et les deepfakes amplifient des risques déjà connus plutôt qu’ils n’en créent de radicalement nouveaux.'],
    ['Connected devices widen the attack surface and need the same basic reflexes as any device.', 'Les objets connectés multiplient la surface d’attaque et exigent les mêmes réflexes de base que tout appareil.'],
    ['A short, concrete action plan turns passive knowledge into lasting practice.', 'Un plan d’action concret et limité transforme un savoir passif en pratique durable.'],
    ['Each participant can pass awareness on to the people around them.', 'Chaque participant peut devenir un relais de sensibilisation dans son entourage.'],
    ['The ten modules form a whole, from individual reflexes to collective governance.', 'Les dix modules forment un tout cohérent, du réflexe individuel à la gouvernance collective.'],
  ]),
];

export const fundContent: Record<string, Block[]> = { M1: m1, M2: m2, M3: m3, M4: m4, M5: m5, M6: m6, M7: m7, M8: m8, M9: m9, M10: m10 };
