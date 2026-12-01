import type { Block, L10n } from '../types';

// Module page for P2, written from P2_AI_ML_in_Cybersecurity_20261125.03.
const b = (en: string, fr: string): L10n => ({ en, fr });

export const p2Content: Block[] = [
  { type: 'h2', id: 'vocabulary', text: b('AI, ML and GenAI in one minute', 'IA, ML et IA générative en une minute') },
  { type: 'table', head: [b('Term', 'Terme'), b('What it means', 'Ce que cela signifie')], rows: [
    [b('AI', 'IA'), b('Systems that perform tasks that normally need human intelligence.', 'Des systèmes qui réalisent des tâches demandant normalement l’intelligence humaine.')],
    [b('Machine Learning', 'Apprentissage automatique'), b('Models that learn patterns from data instead of fixed rules. Supervised learns from labelled examples (spam / not spam); unsupervised finds structure or outliers without labels (anomaly detection).', 'Des modèles qui apprennent des motifs à partir des données plutôt que de règles fixes. Le supervisé apprend d’exemples étiquetés (spam / non spam) ; le non supervisé trouve des structures ou des valeurs aberrantes sans étiquettes (détection d’anomalies).')],
    [b('Deep Learning', 'Apprentissage profond'), b('Neural networks with many layers (images, voice, text).', 'Des réseaux de neurones à nombreuses couches (images, voix, texte).')],
    [b('Generative AI / LLM', 'IA générative / LLM'), b('Creates new text, code, images and voice (ChatGPT, Claude, Gemini, Llama).', 'Crée du texte, du code, des images et de la voix (ChatGPT, Claude, Gemini, Llama).')],
  ] },
  { type: 'callout', tone: 'tip', text: b('AI does not replace the analyst. It changes both sides of the fight.', 'L’IA ne remplace pas l’analyste. Elle change les deux camps du combat.') },

  { type: 'h2', id: 'attackers', text: b('How attackers use AI today', 'Comment les attaquants utilisent l’IA aujourd’hui') },
  { type: 'list', items: [
    b('Phishing at scale: fluent, personalised emails in any language, with no spelling mistakes.', 'Phishing à grande échelle : des e-mails fluides et personnalisés, dans toutes les langues, sans fautes.'),
    b('Reconnaissance: summarise OSINT on a target company and its staff in minutes.', 'Reconnaissance : résumer l’OSINT sur une entreprise cible et son personnel en quelques minutes.'),
    b('Voice and video deepfakes: impersonate executives and bypass call-back checks.', 'Deepfakes vocaux et vidéo : usurper des dirigeants et contourner les rappels de vérification.'),
    b('Malware and exploit help: write, translate or obfuscate code, and speed up known exploits.', 'Aide aux malwares et exploits : écrire, traduire ou obfusquer du code, accélérer des exploits connus.'),
    b('Automation: AI agents that chain many steps with little human effort.', 'Automatisation : des agents IA qui enchaînent de nombreuses étapes avec peu d’effort humain.'),
  ] },
  { type: 'p', text: b('Recent examples: criminal LLMs such as WormGPT and FraudGPT sold for phishing and BEC (2023); the LameHug malware reported by CERT-UA, which queries an LLM to generate system commands (2025); and an espionage campaign reported by Anthropic where an AI agent ran most of the intrusion steps (2025). The trend: AI makes attacks faster and cheaper, not yet fundamentally new.', 'Exemples récents : des LLM criminels comme WormGPT et FraudGPT vendus pour le phishing et la fraude au président (2023) ; le malware LameHug signalé par le CERT-UA, qui interroge un LLM pour générer des commandes système (2025) ; et une campagne d’espionnage signalée par Anthropic où un agent IA a mené la plupart des étapes de l’intrusion (2025). La tendance : l’IA rend les attaques plus rapides et moins chères, pas encore fondamentalement nouvelles.') },

  { type: 'h2', id: 'deepfakes', text: b('Deepfakes: process beats technology', 'Deepfakes : le processus l’emporte sur la technologie') },
  { type: 'p', text: b('A few seconds of audio is enough to clone a voice, and real-time face swaps work in Teams, Zoom and WhatsApp calls. In 2024, a finance employee at the engineering firm Arup in Hong Kong joined a video call where the “CFO” and colleagues were all deepfakes, and made 15 transfers worth about US$25 million. Seeing and hearing is no longer proof of identity.', 'Quelques secondes d’audio suffisent pour cloner une voix, et l’échange de visage en temps réel fonctionne dans Teams, Zoom et WhatsApp. En 2024, un employé des finances du cabinet d’ingénierie Arup à Hong Kong a rejoint un appel vidéo où le « directeur financier » et les collègues étaient tous des deepfakes, et a effectué 15 virements d’environ 25 millions de dollars. Voir et entendre n’est plus une preuve d’identité.') },
  { type: 'table', head: [b('Red flag', 'Signal d’alerte'), b('Control', 'Contrôle')], rows: [
    [b('Urgent, secret request from an executive', 'Demande urgente et secrète d’un dirigeant'), b('Call back on a known number, never the one in the message', 'Rappeler sur un numéro connu, jamais celui du message')],
    [b('Payment or bank detail change', 'Changement de paiement ou de coordonnées bancaires'), b('Dual approval above a threshold; cooling-off period', 'Double validation au-delà d’un seuil ; délai de réflexion')],
    [b('Help-desk request to reset MFA', 'Demande au support de réinitialiser la MFA'), b('Identity check with a manager or in person; no reset on voice alone', 'Vérification d’identité avec un responsable ou en personne ; jamais sur la seule voix')],
    [b('Video call with poor quality, no small talk', 'Appel vidéo de mauvaise qualité, sans échange informel'), b('Ask a question only the real person knows; agreed code words', 'Poser une question que seule la vraie personne connaît ; mots de code convenus')],
    [b('Remote job candidate', 'Candidat à distance'), b('Liveness checks, ID verification, camera on during interviews', 'Contrôle du vivant, vérification d’identité, caméra allumée pendant les entretiens')],
  ] },

  { type: 'h2', id: 'attacks-on-ai', text: b('Attacks on AI systems', 'Les attaques contre les systèmes d’IA') },
  { type: 'p', text: b('An AI system is software plus data: both can be attacked, at every step of the ML lifecycle.', 'Un système d’IA, c’est du logiciel plus des données : les deux peuvent être attaqués, à chaque étape du cycle de vie du ML.') },
  { type: 'table', head: [b('Attack', 'Attaque'), b('What happens', 'Ce qui se passe'), b('Defenses', 'Défenses')], rows: [
    [b('Evasion (adversarial examples)', 'Évasion (exemples adverses)'), b('A small crafted change to the input gives a wrong answer: stickers on a STOP sign, or malware tweaked until the detector misses it.', 'Une petite modification de l’entrée donne une mauvaise réponse : des autocollants sur un panneau STOP, ou un malware modifié jusqu’à ce que le détecteur le rate.'), b('Adversarial training, input validation, ensembles of different detectors', 'Entraînement adverse, validation des entrées, combinaison de détecteurs différents')],
    [b('Data poisoning and backdoors', 'Empoisonnement et portes dérobées'), b('Bad samples are added to the training data, or a hidden trigger changes the model’s behaviour (Microsoft Tay, 2016).', 'De mauvais échantillons sont ajoutés aux données d’entraînement, ou un déclencheur caché change le comportement du modèle (Microsoft Tay, 2016).'), b('Data provenance, curated datasets, anomaly checks on training data, testing', 'Provenance des données, jeux de données maîtrisés, contrôle des anomalies, tests')],
    [b('Model theft and privacy attacks', 'Vol de modèle et atteintes à la vie privée'), b('Model extraction through many API queries, membership inference, model inversion, tampering with model files.', 'Extraction du modèle par de nombreuses requêtes API, inférence d’appartenance, inversion de modèle, altération des fichiers du modèle.'), b('Rate limits, monitoring of API use, integrity of model files', 'Limitation des requêtes, surveillance de l’API, intégrité des fichiers du modèle')],
    [b('Prompt injection (the #1 LLM risk)', 'Injection de prompt (risque n° 1 des LLM)'), b('Direct (jailbreak) or indirect: hidden instructions in a web page, email or PDF that the LLM reads. Dangerous when the LLM has tools.', 'Directe (jailbreak) ou indirecte : des instructions cachées dans une page web, un e-mail ou un PDF que le LLM lit. Dangereuse quand le LLM dispose d’outils.'), b('Least privilege for tools, human approval for actions, input/output filtering, isolation of untrusted content', 'Moindre privilège pour les outils, validation humaine des actions, filtrage des entrées et sorties, isolement du contenu non fiable')],
  ] },
  { type: 'callout', tone: 'warning', text: b('If attackers can test against your model, they will find its blind spots.', 'Si les attaquants peuvent tester votre modèle, ils trouveront ses angles morts.') },

  { type: 'h2', id: 'frameworks', text: b('OWASP LLM Top 10 and MITRE ATLAS', 'OWASP LLM Top 10 et MITRE ATLAS') },
  { type: 'p', text: b('The OWASP Top 10 for LLM Applications (2025) is a checklist to use before any LLM project goes live: LLM01 Prompt Injection, LLM02 Sensitive Information Disclosure, LLM03 Supply Chain, LLM04 Data and Model Poisoning, LLM05 Improper Output Handling, LLM06 Excessive Agency, LLM07 System Prompt Leakage, LLM08 Vector and Embedding Weaknesses, LLM09 Misinformation, LLM10 Unbounded Consumption.', 'L’OWASP Top 10 pour les applications LLM (2025) est une liste de contrôle à utiliser avant toute mise en production d’un projet LLM : LLM01 Prompt Injection, LLM02 Sensitive Information Disclosure, LLM03 Supply Chain, LLM04 Data and Model Poisoning, LLM05 Improper Output Handling, LLM06 Excessive Agency, LLM07 System Prompt Leakage, LLM08 Vector and Embedding Weaknesses, LLM09 Misinformation, LLM10 Unbounded Consumption.') },
  { type: 'p', text: b('MITRE ATLAS is ATT&CK for AI systems, with the same logic: tactics, techniques, case studies and mitigations.', 'MITRE ATLAS est l’ATT&CK des systèmes d’IA, avec la même logique : tactiques, techniques, études de cas et mesures d’atténuation.') },
  { type: 'table', head: [b('Scenario', 'Scénario'), b('ATLAS technique (example)', 'Technique ATLAS (exemple)')], rows: [
    [b('Attacker tweaks malware until the ML detector misses it', 'L’attaquant modifie un malware jusqu’à ce que le détecteur ML le rate'), 'AML.T0043 Craft Adversarial Data'],
    [b('Hidden instructions in an email read by an AI assistant', 'Instructions cachées dans un e-mail lu par un assistant IA'), 'AML.T0051 LLM Prompt Injection'],
    [b('User bypasses the chatbot’s safety rules', 'Un utilisateur contourne les règles de sécurité du chatbot'), 'AML.T0054 LLM Jailbreak'],
    [b('Bad samples added to a public training dataset', 'De mauvais échantillons ajoutés à un jeu de données public'), 'AML.T0020 Poison Training Data'],
    [b('Thousands of API queries to copy a model', 'Des milliers de requêtes API pour copier un modèle'), b('AML.T0040 AI Model Inference API Access + exfiltration', 'AML.T0040 AI Model Inference API Access + exfiltration')],
  ] },

  { type: 'h2', id: 'defenders', text: b('Where ML helps defenders', 'Là où le ML aide les défenseurs') },
  { type: 'table', head: [b('Use case', 'Cas d’usage'), b('ML approach', 'Approche ML'), b('Example tools', 'Outils (exemples)')], rows: [
    [b('Email and phishing filtering', 'Filtrage des e-mails et du phishing'), b('Supervised classification', 'Classification supervisée'), 'Microsoft Defender for Office 365, Proofpoint'],
    [b('Malware detection on endpoints', 'Détection de malwares sur les postes'), b('Supervised models on files and behaviour', 'Modèles supervisés sur fichiers et comportements'), 'EDR / XDR (CrowdStrike, SentinelOne, Defender)'],
    [b('User and entity behaviour (UEBA)', 'Comportement des utilisateurs et entités (UEBA)'), b('Unsupervised baselines, risk scores', 'Références non supervisées, scores de risque'), 'Sentinel UEBA, Splunk UBA, Exabeam'],
    [b('Network anomalies (NDR)', 'Anomalies réseau (NDR)'), b('Unsupervised on flows and protocols', 'Non supervisé sur flux et protocoles'), 'Darktrace, Vectra, Zeek + ML'],
    [b('Alert triage and investigation', 'Tri et investigation des alertes'), b('LLM summarisation and enrichment', 'Résumé et enrichissement par LLM'), b('SOC copilots, AI-powered SOAR', 'Copilotes SOC, SOAR assisté par IA')],
  ] },
  { type: 'p', text: b('UEBA learns normal behaviour for each user, host or group, flags deviations (odd hours, new country, unusual data volume, new process) and combines them into a risk score. It is strong for insider threats, compromised accounts and living-off-the-land attacks, and weak when “normal” is noisy or when attackers move slowly to blend in.', 'L’UEBA apprend le comportement normal de chaque utilisateur, hôte ou groupe, signale les écarts (heures inhabituelles, nouveau pays, volume de données anormal, nouveau processus) et les combine en un score de risque. Elle est forte contre les menaces internes, les comptes compromis et les attaques « living off the land », et faible quand le « normal » est bruité ou quand l’attaquant avance lentement pour se fondre dans la masse.') },
  { type: 'callout', tone: 'checkpoint', title: b('The base-rate problem', 'Le problème du taux de base'), text: b('1,000,000 events a day and 100 real attacks: a model with 99% accuracy raises about 10,000 false alerts for 99 true ones. Only about 1% of alerts are real, so tune, enrich and prioritise.', '1 000 000 d’événements par jour et 100 vraies attaques : un modèle précis à 99 % lève environ 10 000 fausses alertes pour 99 vraies. Seulement 1 % environ des alertes sont réelles : il faut ajuster, enrichir et prioriser.') },

  { type: 'h2', id: 'limits', text: b('Limits of AI in the SOC', 'Les limites de l’IA dans le SOC') },
  { type: 'p', text: b('AI-powered SOAR and SOC copilots enrich alerts, summarise incidents, write KQL, SPL or Sigma queries and draft reports, but a human stays in the loop for disruptive actions such as isolating a host or disabling an account.', 'Le SOAR assisté par IA et les copilotes SOC enrichissent les alertes, résument les incidents, écrivent des requêtes KQL, SPL ou Sigma et rédigent des rapports, mais un humain reste dans la boucle pour les actions perturbatrices comme isoler un hôte ou désactiver un compte.') },
  { type: 'list', items: [
    b('Hallucination: wrong answers delivered with confidence.', 'Hallucination : des réponses fausses données avec assurance.'),
    b('Explainability: analysts must justify actions, not just trust a score.', 'Explicabilité : l’analyste doit justifier ses actions, pas seulement faire confiance à un score.'),
    b('Adversarial evasion: attackers test their tools against your models.', 'Évasion adverse : les attaquants testent leurs outils contre vos modèles.'),
    b('Data quality and drift: bad or changing data gives bad results.', 'Qualité et dérive des données : des données mauvaises ou changeantes donnent de mauvais résultats.'),
    b('Privacy: logs contain personal data (CNDP, Law 09-08).', 'Vie privée : les logs contiennent des données personnelles (CNDP, loi 09-08).'),
  ] },
  { type: 'callout', tone: 'tip', text: b('AI is a co-pilot, not the pilot.', 'L’IA est un copilote, pas le pilote.') },

  { type: 'h2', id: 'governance', text: b('Securing and governing AI', 'Sécuriser et gouverner l’IA') },
  { type: 'p', text: b('Shadow AI is real: staff paste code or data into public chatbots (Samsung, 2023). Build an AI inventory, set an acceptable-use policy with approved enterprise tools, red-team AI applications before go-live, and monitor AI use with DLP, CASB and proxy logs.', 'La « shadow AI » est une réalité : des employés collent du code ou des données dans des chatbots publics (Samsung, 2023). Établissez un inventaire de l’IA, une politique d’usage avec des outils d’entreprise approuvés, testez les applications IA en red team avant la mise en production, et surveillez leur usage avec le DLP, le CASB et les logs du proxy.') },
  { type: 'table', head: [b('Framework', 'Référentiel'), b('What it gives you', 'Ce qu’il apporte')], rows: [
    ['NIST AI RMF 1.0 (2023)', b('Risk management functions: Govern, Map, Measure, Manage', 'Fonctions de gestion du risque : Govern, Map, Measure, Manage')],
    ['NIST AI 100-2', b('Common terms for attacks and mitigations on AI', 'Un vocabulaire commun des attaques et atténuations sur l’IA')],
    ['ISO/IEC 42001 (2023)', b('A certifiable AI management system', 'Un système de management de l’IA certifiable')],
    [b('EU AI Act (in force since August 2024)', 'AI Act européen (en vigueur depuis août 2024)'), b('Risk-based legal obligations; relevant for partners in Europe', 'Des obligations légales fondées sur le risque ; utile pour les partenaires européens')],
    [b('Morocco: Law 09-08 (CNDP)', 'Maroc : loi 09-08 (CNDP)'), b('Personal data protection when AI processes personal data', 'Protection des données personnelles quand l’IA traite des données personnelles')],
  ] },
  { type: 'callout', tone: 'checkpoint', text: b('Before the exercise: verify identity by process, not by voice or face. Can you name one attack on AI and the control that stops it?', 'Avant l’exercice : vérifiez l’identité par le processus, pas par la voix ou le visage. Pouvez-vous citer une attaque contre l’IA et le contrôle qui l’arrête ?') },
];
