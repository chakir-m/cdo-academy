import type { Block, L10n } from '../types';

// Online version of P6-1-SOC_Exercise1_BuildYourSOC_20261125.01.
const b = (en: string, fr: string): L10n => ({ en, fr });

const pillars: L10n[] = [
  b('CAT 1 · People', 'CAT 1 · Personnes'),
  b('CAT 2 · Technology', 'CAT 2 · Technologie'),
  b('CAT 3 · Process', 'CAT 3 · Processus'),
  b('CAT 4 · Threat Intelligence', 'CAT 4 · Renseignement sur les menaces'),
  b('CAT 5 · DATA', 'CAT 5 · DONNÉES'),
  b('CAT 6 · Continuous Improvement', 'CAT 6 · Amélioration continue'),
  b('CAT 7 · Governance', 'CAT 7 · Gouvernance'),
  b('CAT 8 · Facilities', 'CAT 8 · Infrastructures'),
];

export const p61Content: Block[] = [
  { type: 'h2', id: 'overview', text: b('Build your SOC', 'Construisez votre SOC') },
  { type: 'p', text: b('$500k. 1,000 people. 8 pillars. Infinite trade-offs. One year to get it right.', '500 k$. 1 000 personnes. 8 piliers. Des arbitrages à l’infini. Un an pour réussir.') },
  { type: 'table', head: [b('Format', 'Format'), b('Budget', 'Budget'), b('Company size', 'Taille de l’entreprise'), b('Presentation', 'Présentation')], rows: [
    [b('Team exercise (3–4 students)', 'Exercice en équipe (3–4 étudiants)'), b('$500,000 / year total', '500 000 $ / an au total'), b('1,000 employees', '1 000 employés'), '30 min'],
  ] },

  { type: 'h2', id: 'brief', text: b('Your company brief', 'Le profil de votre entreprise') },
  { type: 'p', text: b('Before building your SOC, understand the organization you are protecting. Read this brief carefully: your design decisions must match this risk profile.', 'Avant de construire votre SOC, comprenez l’organisation que vous protégez. Lisez attentivement ce profil : vos choix de conception doivent correspondre à ce profil de risque.') },
  { type: 'table', head: [b('NexaBridge Financial Services', 'NexaBridge Financial Services'), b('Company profile', 'Profil de l’entreprise')], rows: [
    [b('Industry', 'Secteur'), b('Financial services: B2B payment processing and corporate treasury management', 'Services financiers : traitement des paiements B2B et gestion de trésorerie d’entreprise')],
    [b('Employees', 'Effectif'), b('1,000 staff across 3 offices (HQ + 2 regional). 200 remote workers.', '1 000 salariés sur 3 sites (siège + 2 régionaux). 200 télétravailleurs.')],
    [b('Revenue', 'Chiffre d’affaires'), b('$85M annual revenue. Processes $2.4B in transactions per year.', '85 M$ de chiffre d’affaires annuel. Traite 2,4 Md$ de transactions par an.')],
    [b('Regulatory', 'Réglementation'), b('PCI-DSS Level 2, ISO 27001 compliance required. Annual external audit.', 'Conformité PCI-DSS niveau 2 et ISO 27001 exigée. Audit externe annuel.')],
    [b('IT environment', 'Environnement IT'), b('350 endpoints (Windows/macOS), 40 servers (on-prem + AWS), 12 SaaS applications', '350 postes (Windows/macOS), 40 serveurs (sur site + AWS), 12 applications SaaS')],
    [b('Current security', 'Sécurité actuelle'), b('Basic AV on endpoints, perimeter firewall, no SIEM, no SOC, no IR plan', 'Antivirus de base sur les postes, pare-feu périmétrique, pas de SIEM, pas de SOC, pas de plan de réponse aux incidents')],
    [b('Known risks', 'Risques connus'), b('Targeted by financially motivated threat actors. Two phishing incidents last year. One undetected intrusion (discovered during annual audit, 47-day dwell time).', 'Ciblée par des acteurs malveillants à motivation financière. Deux incidents de phishing l’an dernier. Une intrusion non détectée (découverte lors de l’audit annuel, 47 jours de présence).')],
    [b('Services', 'Services'), b('Payment processing systems, customer financial data (PII + account numbers), transaction database, executive email', 'Systèmes de traitement des paiements, données financières clients (données personnelles + numéros de compte), base des transactions, messagerie de la direction')],
  ] },
  { type: 'callout', tone: 'warning', title: b('Critical context', 'Contexte critique'), text: b('NexaBridge had a 47-day undetected intrusion last year. The board has approved $500k/year for a new SOC, but the CFO is skeptical and expects quarterly ROI reporting. Your SOC design must be defensible to both a technical and a financial audience.', 'NexaBridge a subi l’an dernier une intrusion non détectée pendant 47 jours. Le conseil a approuvé 500 k$/an pour un nouveau SOC, mais le directeur financier est sceptique et attend un reporting trimestriel du retour sur investissement. Votre conception doit pouvoir être défendue devant un public technique et financier.') },

  { type: 'h2', id: 'budget', text: b('Budget reality check · $500k/year', 'Réalité budgétaire · 500 k$/an') },
  { type: 'p', text: b('Before designing, understand what $500k buys. These are industry benchmarks for a 1,000-person company. Your actual allocations in Part 1 may differ, but you must justify every trade-off.', 'Avant de concevoir, comprenez ce que permettent 500 k$. Voici des repères du secteur pour une entreprise de 1 000 personnes. Vos allocations dans la partie 1 peuvent différer, mais vous devez justifier chaque arbitrage.') },
  { type: 'table', head: [b('SOC category', 'Catégorie SOC'), b('% of budget', '% du budget'), b('$ allocation', 'Montant'), b('Typical components', 'Composants typiques')], rows: [
    [b('People & roles', 'Personnes et rôles'), '40%', '$200,000', b('2–3 FTE analysts + part-time manager', '2–3 analystes ETP + un responsable à temps partiel')],
    [b('Technology & tooling', 'Technologie et outils'), '28%', '$140,000', b('SIEM license, EDR, ticketing system', 'Licence SIEM, EDR, outil de ticketing')],
    [b('Threat intelligence', 'Renseignement sur les menaces'), '8%', '$40,000', b('1 commercial TI feed + OSINT tools', '1 flux TI commercial + outils OSINT')],
    [b('Detection engineering', 'Ingénierie de détection'), '7%', '$35,000', b('Rule dev time (analyst hours)', 'Temps de développement des règles (heures d’analyste)')],
    [b('Process & playbooks', 'Processus et playbooks'), '5%', '$25,000', b('Consultant engagement for playbook development', 'Mission de conseil pour développer les playbooks')],
    [b('Incident response', 'Réponse aux incidents'), '5%', '$25,000', b('IR retainer ($25k) + forensic toolkit', 'Contrat de réponse aux incidents (25 k$) + boîte à outils forensique')],
    [b('Governance', 'Gouvernance'), '4%', '$20,000', b('SOC charter, KPI tooling, compliance reporting', 'Charte SOC, outils de KPI, reporting de conformité')],
    [b('Physical & ops', 'Physique et exploitation'), '3%', '$15,000', b('Secure workstations, on-call comms, backup connectivity', 'Postes sécurisés, communications d’astreinte, connectivité de secours')],
    [b('TOTAL', 'TOTAL'), '100%', '$500,000', b('Industry benchmark: actual allocation is your team’s decision.', 'Repère du secteur : l’allocation réelle est la décision de votre équipe.')],
  ] },

  { type: 'h2', id: 'pillars', text: b('The 8 SOC pillars · what you must cover', 'Les 8 piliers du SOC · ce que vous devez couvrir') },
  { type: 'p', text: b('Every functional SOC requires coverage across all eight pillars. A SOC that excels at technology but neglects process will fail during an incident. A SOC with strong people but no governance will be defunded. Study each pillar, then complete your design in Part 1.', 'Tout SOC fonctionnel doit couvrir les huit piliers. Un SOC excellent en technologie mais qui néglige les processus échouera pendant un incident. Un SOC aux équipes solides mais sans gouvernance perdra son financement. Étudiez chaque pilier, puis complétez votre conception dans la partie 1.') },
  { type: 'table', head: [b('Pillar', 'Pilier'), b('Example components', 'Exemples de composants'), b('Why it cannot be skipped', 'Pourquoi on ne peut pas l’ignorer')], rows: [
    [pillars[0], b('Tier 1/2/3 analysts, SOC manager, threat hunter, incident responder', 'Analystes niveaux 1/2/3, responsable SOC, threat hunter, intervenant de réponse aux incidents'), b('Who monitors, investigates and responds. Without the right people, technology is noise.', 'Qui surveille, enquête et répond. Sans les bonnes personnes, la technologie n’est que du bruit.')],
    [pillars[1], b('SIEM, EDR, NDR, vulnerability scanner, ticketing system, threat intel platform', 'SIEM, EDR, NDR, scanner de vulnérabilités, outil de ticketing, plateforme de renseignement'), b('The tools that collect, correlate and surface threats. Core visibility layer.', 'Les outils qui collectent, corrèlent et font remonter les menaces. La couche de visibilité centrale.')],
    [pillars[2], b('IR playbooks, escalation procedures, alert triage workflow, change management', 'Playbooks de réponse, procédures d’escalade, processus de tri des alertes, gestion des changements'), b('Documented, repeatable procedures. Without these, every incident is improvised.', 'Des procédures documentées et reproductibles. Sans elles, chaque incident est improvisé.')],
    [pillars[3], b('Commercial TI feed, OSINT, ISACs, IOC enrichment, threat profiling', 'Flux TI commercial, OSINT, ISAC, enrichissement des IOC, profilage des menaces'), b('Context that turns raw alerts into actionable knowledge about adversaries.', 'Le contexte qui transforme des alertes brutes en connaissance exploitable sur les adversaires.')],
    [pillars[4], b('SIEM detection rules, Sigma rules, use case library, rule tuning process', 'Règles de détection SIEM, règles Sigma, bibliothèque de cas d’usage, processus d’ajustement des règles'), b('The logic that turns data into alerts. Garbage rules = alert fatigue = missed attacks.', 'La logique qui transforme les données en alertes. Mauvaises règles = fatigue des alertes = attaques manquées.')],
    [pillars[5], b('IR plan, forensic toolkit, containment procedures, post-incident review process', 'Plan de réponse, boîte à outils forensique, procédures de confinement, revue post-incident'), b('The structured approach to containing and recovering from confirmed incidents.', 'L’approche structurée pour confiner les incidents confirmés et s’en remettre.')],
    [pillars[6], b('SOC charter, KPIs/SLAs, legal/privacy counsel, audit reporting, risk framework', 'Charte SOC, KPI/SLA, conseil juridique et protection des données, reporting d’audit, cadre de gestion des risques'), b('The mandate and metrics that justify the SOC’s existence and measure its effectiveness.', 'Le mandat et les indicateurs qui justifient l’existence du SOC et mesurent son efficacité.')],
    [pillars[7], b('Secure SOC facility, out-of-band comms, on-call rotation, backup connectivity', 'Locaux SOC sécurisés, communications hors bande, astreintes, connectivité de secours'), b('The operational infrastructure ensuring the SOC can function during an incident.', 'L’infrastructure opérationnelle qui garantit que le SOC fonctionne pendant un incident.')],
  ] },
  { type: 'callout', tone: 'tip', title: b('Trade-off principle', 'Principe d’arbitrage'), text: b('You cannot buy the best solution in every category on $500k. This exercise is about prioritization, not perfection. A well-reasoned minimal SOC that survives Year 1 is better than an aspirational design that fails to launch. Every team will make different choices: defend yours.', 'Avec 500 k$, vous ne pouvez pas acheter la meilleure solution dans chaque catégorie. Cet exercice porte sur la priorisation, pas la perfection. Un SOC minimal mais bien pensé qui survit à la première année vaut mieux qu’une conception ambitieuse qui ne démarre jamais. Chaque équipe fera des choix différents : défendez les vôtres.') },

  { type: 'h2', id: 'part-1', text: b('Part 1 · Your SOC design worksheet', 'Partie 1 · Votre fiche de conception du SOC') },
  { type: 'question', q: { id: 'p61-team', kind: 'short', prompt: b('Team name', 'Nom de l’équipe') } },
  { type: 'p', text: b('For each of the 8 pillars, name at least one specific component you will include, your budget allocation ($), and your Year 1 priority (Critical / Important / Defer).', 'Pour chacun des 8 piliers, nommez au moins un composant précis que vous retenez, votre allocation budgétaire ($) et votre priorité pour la première année (Critique / Important / Reporté).') },
  { type: 'question', q: { id: 'p61-design', kind: 'table', prompt: b('SOC design', 'Conception du SOC'), columns: [b('Pillar', 'Pilier'), b('Component(s) you choose', 'Composant(s) choisi(s)'), b('Budget ($)', 'Budget ($)'), b('Year 1 priority (Critical / Important / Defer)', 'Priorité année 1 (Critique / Important / Reporté)'), b('Justification (keywords)', 'Justification (mots-clés)')], rows: 8, rowLabels: pillars } },
  { type: 'question', q: { id: 'p61-total', kind: 'table', prompt: b('Budget check (must not exceed $500,000)', 'Contrôle du budget (ne doit pas dépasser 500 000 $)'), columns: [b('Total', 'Total'), b('Allocated ($)', 'Alloué ($)'), b('Remaining ($)', 'Restant ($)')], rows: 1, rowLabels: [b('Total budget', 'Budget total')] } },

  { type: 'h2', id: 'part-2', text: b('Part 2 · Strategic decisions', 'Partie 2 · Décisions stratégiques') },
  { type: 'step', n: 'Q1', title: b('Year 1 critical three: which three components are most critical in your first year, and why?', 'Les trois critiques de l’année 1 : quels sont les trois composants les plus critiques la première année, et pourquoi ?'), blocks: [
    { type: 'p', text: b('Justify each choice in terms of: (a) risk reduction for NexaBridge specifically, (b) dependency on other components, (c) board/CFO messaging.', 'Justifiez chaque choix selon : (a) la réduction du risque pour NexaBridge en particulier, (b) la dépendance envers d’autres composants, (c) le message au conseil et au directeur financier.') },
    { type: 'question', q: { id: 'p61-q1', kind: 'table', prompt: b('Critical three', 'Les trois critiques'), columns: [b('#', 'N°'), b('Component', 'Composant'), b('Justification: why this cannot wait until Year 2', 'Justification : pourquoi cela ne peut pas attendre l’année 2')], rows: 3, rowLabels: ['#1', '#2', '#3'] } },
  ] },
  { type: 'step', n: 'Q2', title: b('Which single component is most likely to be underfunded or overlooked, and what is the consequence?', 'Quel composant risque le plus d’être sous-financé ou oublié, et quelle en est la conséquence ?'), blocks: [
    { type: 'p', text: b('Think about what looks unimportant until it fails. What do most organizations cut first, and regret later?', 'Pensez à ce qui semble sans importance jusqu’à ce que ça échoue. Que coupent la plupart des organisations en premier, pour le regretter ensuite ?') },
    { type: 'question', q: { id: 'p61-q2', kind: 'long', prompt: b('Your answer', 'Votre réponse') } },
  ] },
  { type: 'step', n: 'Q3', title: b('There are wrong answers. Identify TWO decisions that would make your SOC functionally useless regardless of budget.', 'Il existe de mauvaises réponses. Identifiez DEUX décisions qui rendraient votre SOC inutile quel que soit le budget.'), blocks: [
    { type: 'p', text: b('Hint: think about the components where absence creates a critical dependency failure, not just a gap.', 'Indice : pensez aux composants dont l’absence crée une rupture de dépendance critique, et pas seulement un manque.') },
    { type: 'question', q: { id: 'p61-q3', kind: 'long', prompt: b('Your answer', 'Votre réponse') } },
  ] },
  { type: 'step', n: 'Q4', title: b('NexaBridge had a 47-day undetected intrusion last year. Which component in your SOC design would have detected it earliest, and at what stage of the attack?', 'NexaBridge a subi une intrusion non détectée pendant 47 jours. Quel composant de votre SOC l’aurait détectée le plus tôt, et à quelle étape de l’attaque ?'), blocks: [
    { type: 'p', text: b('Reference the MITRE ATT&CK kill chain: Initial Access → Execution → Persistence → Lateral Movement → Exfiltration.', 'Référez-vous à la chaîne d’attaque MITRE ATT&CK : Initial Access → Execution → Persistence → Lateral Movement → Exfiltration.') },
    { type: 'question', q: { id: 'p61-q4', kind: 'long', prompt: b('Your answer', 'Votre réponse') } },
  ] },
  { type: 'question', q: { id: 'p61-slides', kind: 'evidence', prompt: b('Your 30-minute presentation (optional)', 'Votre présentation de 30 minutes (facultatif)') } },
  { type: 'callout', tone: 'checkpoint', title: b('Learning objective', 'Objectif pédagogique'), text: b('After this exercise: (1) name all 8 SOC pillars and explain their interdependencies; (2) justify resource prioritization using a specific risk profile; (3) articulate the business cost of SOC gaps to a non-technical audience; (4) recognize that a SOC without playbooks, charter or governance is not a SOC: it is a monitoring service with no authority to act.', 'À l’issue de cet exercice : (1) nommer les 8 piliers du SOC et expliquer leurs interdépendances ; (2) justifier la priorisation des ressources à partir d’un profil de risque précis ; (3) exprimer le coût métier des lacunes du SOC devant un public non technique ; (4) comprendre qu’un SOC sans playbooks, charte ni gouvernance n’est pas un SOC : c’est un service de surveillance sans autorité pour agir.') },
];
