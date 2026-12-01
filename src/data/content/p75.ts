import type { Block, L10n } from '../types';
import { c } from './p75code';

// Online version of P7-5-LAB3_AddOn2_Shuffle_OpenCTI_20261125.01. Commands come verbatim from the document (p75code.ts).
const b = (en: string, fr: string): L10n => ({ en, fr });
const code = (key: string, title: string, lang = 'bash'): Block => ({ type: 'code', lang, title, code: c[key] });
// Blocks 30 and 61 hold a config snippet, a blank line, then the command to run: shown as two blocks so each copies cleanly.
const part = (key: string, i: 0 | 1) => c[key].split(/\n\s*\n/)[i].trim();
const fields = (rows: [L10n | string, L10n | string][]): Block => ({ type: 'table', head: [b('Field', 'Champ'), b('Value', 'Valeur')], rows });

export const p75Content: Block[] = [
  { type: 'h2', id: 'overview', text: b('Lab overview', 'Présentation du lab') },
  { type: 'p', text: b('SOAR and threat intelligence platform: Shuffle and OpenCTI for the Mini SOC.', 'SOAR et plateforme de renseignement sur les menaces : Shuffle et OpenCTI pour le Mini SOC.') },
  { type: 'table', head: [b('Item', 'Élément'), b('Details', 'Détails')], rows: [
    [b('Lab', 'Lab'), b('LAB3 · Part 7, add-on 2 (after add-on 1: Suricata & MISP)', 'LAB3 · Partie 7, complément 2 (après le complément 1 : Suricata et MISP)')],
    [b('Difficulty', 'Niveau'), b('Intermediate', 'Intermédiaire')],
    [b('Estimated time', 'Durée estimée'), b('75 min for Shuffle (Tasks A–C); 45 min for OpenCTI (Task D, optional or instructor demo)', '75 min pour Shuffle (tâches A–C) ; 45 min pour OpenCTI (tâche D, facultative ou démonstration de l’instructeur)')],
    [b('Platform', 'Plateforme'), b('Existing Mini SOC + 2 new VMs (shuffle .70, opencti .80)', 'Mini SOC existant + 2 nouvelles VM (shuffle .70, opencti .80)')],
    [b('Key technologies', 'Technologies clés'), 'Shuffle SOAR, OpenCTI, Wazuh 4.x, MISP, DFIR-IRIS'],
  ] },
  { type: 'p', text: b('After add-on 1, your Mini SOC detects the SSH brute force, knows that 192.168.44.30 is a recorded attacker, and opens an IRIS case. A Tier 1 analyst still has to copy data from one tool to the other. This add-on automates that work with Shuffle, an open-source SOAR: Wazuh sends the alert to a Shuffle webhook, the workflow asks MISP about the source IP, then creates the IRIS case and attaches the IOC. OpenCTI (optional) imports the MISP events so you can link the attacker to ATT&CK techniques and threat actors.', 'Après le complément 1, votre Mini SOC détecte la force brute SSH, sait que 192.168.44.30 est un attaquant enregistré et ouvre un cas IRIS. Un analyste de niveau 1 doit encore copier les données d’un outil à l’autre. Ce complément automatise ce travail avec Shuffle, un SOAR open source : Wazuh envoie l’alerte à un webhook Shuffle, le workflow interroge MISP sur l’IP source, puis crée le cas IRIS et y attache l’IOC. OpenCTI (facultatif) importe les événements MISP pour relier l’attaquant aux techniques ATT&CK et aux acteurs de la menace.') },
  { type: 'img', src: 'img/p7-5-architecture.png', alt: b('Add-on 2 architecture: Wazuh sends alerts to the Shuffle webhook (192.168.44.70); Shuffle queries MISP, then creates the DFIR-IRIS case and IOC; OpenCTI (192.168.44.80) imports MISP events.', 'Architecture du complément 2 : Wazuh envoie les alertes au webhook Shuffle (192.168.44.70) ; Shuffle interroge MISP, puis crée le cas et l’IOC dans DFIR-IRIS ; OpenCTI (192.168.44.80) importe les événements MISP.'), caption: b('Figure 1 · Add-on 2 architecture', 'Figure 1 · Architecture du complément 2') },
  { type: 'h3', text: b('Learning objectives', 'Objectifs pédagogiques') },
  { type: 'list', items: [
    b('Deploy Shuffle and receive Wazuh alerts on a webhook', 'Déployer Shuffle et recevoir les alertes Wazuh sur un webhook'),
    b('Build a SOAR workflow: enrich an alert with MISP, then open an IRIS case with the IOC attached', 'Construire un workflow SOAR : enrichir une alerte avec MISP, puis ouvrir un cas IRIS avec l’IOC attaché'),
    b('Measure the time saved per alert (MTTR) and decide what must stay a human decision', 'Mesurer le temps gagné par alerte (MTTR) et décider de ce qui doit rester une décision humaine'),
    b('Deploy OpenCTI, import MISP data and place the attacker in the ATT&CK context', 'Déployer OpenCTI, importer les données MISP et situer l’attaquant dans le contexte ATT&CK'),
  ] },
  { type: 'table', head: [b('VM / hostname', 'VM / nom d’hôte'), b('IP address', 'Adresse IP'), b('Role in this add-on', 'Rôle dans ce complément')], rows: [
    [b('shuffle (NEW)', 'shuffle (NOUVEAU)'), '192.168.44.70', b('Ubuntu 22.04, 4 vCPU, 8 GB RAM, 60 GB disk, Docker', 'Ubuntu 22.04, 4 vCPU, 8 Go de RAM, 60 Go de disque, Docker')],
    [b('opencti (NEW, optional)', 'opencti (NOUVEAU, facultatif)'), '192.168.44.80', b('Ubuntu 22.04, 4 vCPU, 16 GB RAM, 80 GB disk, Docker', 'Ubuntu 22.04, 4 vCPU, 16 Go de RAM, 80 Go de disque, Docker')],
    ['wazuh-server', '192.168.44.10', b('Sends alerts of level 10 or more to Shuffle', 'Envoie à Shuffle les alertes de niveau 10 ou plus')],
    ['misp', '192.168.44.60', b('Answers IOC lookups; feeds OpenCTI', 'Répond aux recherches d’IOC ; alimente OpenCTI')],
    ['dfir-iris', '192.168.44.20', b('Receives cases and IOCs from Shuffle', 'Reçoit les cas et les IOC de Shuffle')],
    ['kali', '192.168.44.30', b('Runs Scenario 1 again (no change)', 'Relance le scénario 1 (aucun changement)')],
  ] },
  { type: 'callout', tone: 'warning', title: b('Before you start', 'Avant de commencer'), text: b('Complete every item below first.', 'Vérifiez d’abord chaque point ci-dessous.') },
  { type: 'list', items: [
    b('Add-on 1 is finished: MISP holds the event with 192.168.44.30, and you have the MISP API key.', 'Le complément 1 est terminé : MISP contient l’événement avec 192.168.44.30, et vous avez la clé API MISP.'),
    b('In DFIR-IRIS, open My settings and copy your API key. Shuffle uses it to create cases.', 'Dans DFIR-IRIS, ouvrez My settings et copiez votre clé API. Shuffle l’utilise pour créer les cas.'),
    b('Low on RAM? Run Tasks A–C only. Task D can be an instructor demo.', 'Peu de RAM ? Faites seulement les tâches A–C. La tâche D peut être une démonstration de l’instructeur.'),
  ] },
  { type: 'p', text: b('The lab files (send_test_alert.sh and sample_wazuh_alert.json) are in the files card above.', 'Les fichiers du lab (send_test_alert.sh et sample_wazuh_alert.json) sont dans la carte des fichiers ci-dessus.') },

  { type: 'h2', id: 'task-a', text: b('Task A · Deploy Shuffle (20 min)', 'Tâche A · Déployer Shuffle (20 min)') },
  { type: 'step', n: 'A1', title: b('Install Docker and start Shuffle on 192.168.44.70', 'Installer Docker et démarrer Shuffle sur 192.168.44.70'), blocks: [
    { type: 'p', text: b('Install Docker exactly as in Step 4 of the manual, then:', 'Installez Docker exactement comme à l’étape 4 du manuel, puis :') },
    code('19', 'shuffle VM'),
  ] },
  { type: 'step', n: 'A2', title: b('First login', 'Première connexion'), blocks: [
    { type: 'list', ordered: true, items: [
      b('Open https://192.168.44.70:3443 (or http://192.168.44.70:3001) and create the admin account.', 'Ouvrez https://192.168.44.70:3443 (ou http://192.168.44.70:3001) et créez le compte administrateur.'),
      b('In Apps, search and activate Http and Shuffle Tools.', 'Dans Apps, cherchez et activez Http et Shuffle Tools.'),
      b('In Workflows, create a new workflow named Wazuh SSH brute force → IRIS.', 'Dans Workflows, créez un nouveau workflow nommé Wazuh SSH brute force → IRIS.'),
    ] },
    { type: 'question', q: { id: 'p75-a-shot', kind: 'evidence', prompt: b('Screenshot: docker compose ps with all Shuffle containers running', 'Capture : docker compose ps avec tous les conteneurs Shuffle en cours d’exécution') } },
  ] },

  { type: 'h2', id: 'task-b', text: b('Task B · Send Wazuh alerts to Shuffle (15 min)', 'Tâche B · Envoyer les alertes Wazuh à Shuffle (15 min)') },
  { type: 'step', n: 'B1', title: b('Add a webhook trigger', 'Ajouter un déclencheur webhook'), blocks: [
    { type: 'list', ordered: true, items: [
      b('Drag the Webhook trigger onto the workflow and name it wazuh.', 'Glissez le déclencheur Webhook sur le workflow et nommez-le wazuh.'),
      b('Click Start, then copy the webhook URL. It looks like http://192.168.44.70:3001/api/v1/hooks/webhook_<id>.', 'Cliquez sur Start, puis copiez l’URL du webhook. Elle ressemble à http://192.168.44.70:3001/api/v1/hooks/webhook_<id>.'),
    ] },
  ] },
  { type: 'step', n: 'B2', title: b('Configure the built-in Wazuh integration', 'Configurer l’intégration Wazuh intégrée'), blocks: [
    { type: 'p', text: b('Wazuh ships a shuffle integration, so no script is needed. Add this block to /var/ossec/etc/ossec.conf on the manager, next to the IRIS and MISP integrations:', 'Wazuh fournit une intégration shuffle : aucun script n’est nécessaire. Ajoutez ce bloc à /var/ossec/etc/ossec.conf sur le gestionnaire, à côté des intégrations IRIS et MISP :') },
    { type: 'code', lang: 'xml', title: '/var/ossec/etc/ossec.conf (manager)', code: part('30', 0) },
    { type: 'code', lang: 'bash', title: 'Wazuh server', code: part('30', 1) },
  ] },
  { type: 'step', n: 'B3', title: b('Test without attacking', 'Tester sans attaquer'), blocks: [
    { type: 'p', text: b('Copy send_test_alert.sh and sample_wazuh_alert.json (lab files) to any VM, then run:', 'Copiez send_test_alert.sh et sample_wazuh_alert.json (fichiers du lab) sur n’importe quelle VM, puis lancez :') },
    code('33', 'any VM'),
    { type: 'p', text: b('In Shuffle, open the workflow Runs: you should see one execution whose input contains "srcip": "192.168.44.30". Wazuh sends the same structure: the full alert is under all_fields.', 'Dans Shuffle, ouvrez les Runs du workflow : vous devez voir une exécution dont l’entrée contient "srcip": "192.168.44.30". Wazuh envoie la même structure : l’alerte complète se trouve sous all_fields.') },
    { type: 'question', q: { id: 'p75-b-shot', kind: 'evidence', prompt: b('Screenshot: the test execution in the workflow Runs', 'Capture : l’exécution de test dans les Runs du workflow') } },
  ] },

  { type: 'h2', id: 'task-c', text: b('Task C · Build the enrichment workflow (40 min)', 'Tâche C · Construire le workflow d’enrichissement (40 min)') },
  { type: 'p', text: b('The workflow has three actions after the webhook. In Shuffle, $exec is the webhook input and $<action_name> is the output of an earlier action.', 'Le workflow comporte trois actions après le webhook. Dans Shuffle, $exec est l’entrée du webhook et $<action_name> la sortie d’une action précédente.') },
  { type: 'table', head: [b('#', '#'), b('Action name', 'Nom de l’action'), b('App / action', 'App / action'), b('What it does', 'Rôle')], rows: [
    ['1', 'misp_lookup', 'Http → POST', b('Asks MISP whether the source IP is a known IOC', 'Demande à MISP si l’IP source est un IOC connu')],
    ['2', 'iris_case', 'Http → POST', b('Creates a DFIR-IRIS case with the alert and the MISP answer', 'Crée un cas DFIR-IRIS avec l’alerte et la réponse de MISP')],
    ['3', 'iris_ioc', 'Http → POST', b('Attaches the source IP as an IOC to that case', 'Attache l’IP source comme IOC à ce cas')],
  ] },
  { type: 'step', n: 'C1', title: b('misp_lookup', 'misp_lookup'), blocks: [
    fields([
      ['URL', 'https://192.168.44.60/attributes/restSearch'],
      ['Headers', b('See the block below', 'Voir le bloc ci-dessous')],
      ['Body', b('See the block below', 'Voir le bloc ci-dessous')],
      ['Verify', b('false (MISP uses a self-signed certificate in the lab)', 'false (MISP utilise un certificat auto-signé dans le lab)')],
    ]),
    { type: 'code', lang: 'http', title: 'misp_lookup · Headers', code: c['c1h'] },
    { type: 'code', lang: 'json', title: 'misp_lookup · Body', code: c['c1b'] },
    { type: 'p', text: b('Click the line between the webhook and misp_lookup and add a condition: $exec.all_fields.rule.level larger than 9. Lower alerts stop here.', 'Cliquez sur la ligne entre le webhook et misp_lookup et ajoutez une condition : $exec.all_fields.rule.level larger than 9. Les alertes plus basses s’arrêtent ici.') },
  ] },
  { type: 'step', n: 'C2', title: b('iris_case', 'iris_case'), blocks: [
    fields([
      ['URL', 'https://192.168.44.20/manage/cases/add'],
      ['Headers', b('See the block below', 'Voir le bloc ci-dessous')],
      ['Verify', 'false'],
    ]),
    { type: 'code', lang: 'http', title: 'iris_case · Headers', code: c['c2h'] },
    { type: 'code', lang: 'json', title: 'iris_case · Body', code: c['43'] },
    { type: 'callout', tone: 'tip', title: b('If the MISP line is empty', 'Si la ligne MISP est vide'), text: b('An empty value means MISP does not know the IP. That is a result too: write it in the case. To see the exact JSON path of any field, open a run, click the misp_lookup node and use the field picker instead of typing the path.', 'Une valeur vide signifie que MISP ne connaît pas l’IP. C’est aussi un résultat : notez-le dans le cas. Pour voir le chemin JSON exact d’un champ, ouvrez une exécution, cliquez sur le nœud misp_lookup et utilisez le sélecteur de champ au lieu de taper le chemin.') },
  ] },
  { type: 'step', n: 'C3', title: b('iris_ioc', 'iris_ioc'), blocks: [
    { type: 'p', text: b('First find the IOC type id for an IP address in your IRIS version:', 'Trouvez d’abord l’identifiant du type d’IOC pour une adresse IP dans votre version d’IRIS :') },
    code('47', 'any VM'),
    fields([
      ['URL', 'https://192.168.44.20/case/ioc/add?cid=$iris_case.body.data.case_id'],
      ['Headers', b('Same as iris_case', 'Identiques à iris_case')],
      ['Body', b('See the block below', 'Voir le bloc ci-dessous')],
    ]),
    { type: 'code', lang: 'json', title: 'iris_ioc · Body', code: c['c3b'] },
  ] },
  { type: 'step', n: 'C4', title: b('Prove it end to end', 'Le prouver de bout en bout'), blocks: [
    { type: 'list', ordered: true, items: [
      b('Send the test alert again (Step B3): one IRIS case tagged shuffle appears, with the IOC attached.', 'Renvoyez l’alerte de test (étape B3) : un cas IRIS étiqueté shuffle apparaît, avec l’IOC attaché.'),
      b('Run Scenario 1 (SSH brute force) from Kali. Wazuh rule 5763 (level 10) fires and a second case appears.', 'Lancez le scénario 1 (force brute SSH) depuis Kali. La règle Wazuh 5763 (niveau 10) se déclenche et un deuxième cas apparaît.'),
      b('Compare with the case created by the Section 7 integration: which one would you rather receive as a Tier 1 analyst, and why?', 'Comparez avec le cas créé par l’intégration de la section 7 : lequel préféreriez-vous recevoir en tant qu’analyste de niveau 1, et pourquoi ?'),
      b('If nothing happens: check /var/ossec/logs/integrations.log on the manager, then the run details in Shuffle.', 'Si rien ne se passe : vérifiez /var/ossec/logs/integrations.log sur le gestionnaire, puis le détail de l’exécution dans Shuffle.'),
    ] },
    { type: 'question', q: { id: 'p75-c-compare', kind: 'long', prompt: b('Which case would you rather receive as a Tier 1 analyst, and why?', 'Quel cas préféreriez-vous recevoir en tant qu’analyste de niveau 1, et pourquoi ?') } },
    { type: 'question', q: { id: 'p75-c-shot', kind: 'evidence', prompt: b('Screenshot: the IRIS case tagged shuffle with the IOC attached', 'Capture : le cas IRIS étiqueté shuffle avec l’IOC attaché') } },
    { type: 'callout', tone: 'warning', title: b('Two paths to IRIS', 'Deux chemins vers IRIS'), text: b('Section 7 (custom-wazuh_iris.py) and Shuffle now both create IRIS records. Keep both during the lab to compare them. In production you keep one path, usually the SOAR, so every case is enriched the same way.', 'La section 7 (custom-wazuh_iris.py) et Shuffle créent maintenant tous deux des enregistrements IRIS. Gardez les deux pendant le lab pour les comparer. En production, on garde un seul chemin, en général le SOAR, pour que chaque cas soit enrichi de la même façon.') },
  ] },

  { type: 'h2', id: 'task-d', text: b('Task D · OpenCTI with the MISP feed (45 min, optional)', 'Tâche D · OpenCTI avec le flux MISP (45 min, facultatif)') },
  { type: 'step', n: 'D1', title: b('Deploy OpenCTI on 192.168.44.80', 'Déployer OpenCTI sur 192.168.44.80'), blocks: [
    code('57', 'opencti VM'),
    { type: 'p', text: b('The official compose file already includes the MITRE ATT&CK connector, so ATT&CK techniques appear in OpenCTI without extra work.', 'Le fichier compose officiel inclut déjà le connecteur MITRE ATT&CK : les techniques ATT&CK apparaissent dans OpenCTI sans travail supplémentaire.') },
  ] },
  { type: 'step', n: 'D2', title: b('Add the MISP connector', 'Ajouter le connecteur MISP'), blocks: [
    { type: 'p', text: b('Append this service to docker-compose.yml. Use the same image tag as opencti/platform in that file:', 'Ajoutez ce service à la fin de docker-compose.yml. Utilisez le même tag d’image que opencti/platform dans ce fichier :') },
    { type: 'code', lang: 'yaml', title: 'opencti/docker-compose.yml', code: '  ' + part('61', 0) },
    { type: 'code', lang: 'bash', title: 'opencti VM', code: part('61', 1) },
  ] },
  { type: 'step', n: 'D3', title: b('Put the attacker in context', 'Situer l’attaquant dans son contexte'), blocks: [
    { type: 'list', ordered: true, items: [
      b('In Data → Ingestion → Connectors, check that MISP is active and has imported your event.', 'Dans Data → Ingestion → Connectors, vérifiez que MISP est actif et a importé votre événement.'),
      b('In Observations, open 192.168.44.30 and its Indicator.', 'Dans Observations, ouvrez 192.168.44.30 et son indicateur.'),
      b('In Analyses → Reports, open the MISP event, then add a relationship from the indicator to T1110.001 Password Guessing (attack pattern).', 'Dans Analyses → Reports, ouvrez l’événement MISP, puis ajoutez une relation de l’indicateur vers T1110.001 Password Guessing (attack pattern).'),
      b('Open the Knowledge graph and take a screenshot for your report.', 'Ouvrez le graphe Knowledge et faites une capture pour votre rapport.'),
    ] },
    { type: 'question', q: { id: 'p75-d-shot', kind: 'evidence', prompt: b('Screenshot: the OpenCTI Knowledge graph', 'Capture : le graphe Knowledge d’OpenCTI') } },
  ] },

  { type: 'h2', id: 'verification', text: b('Verification checklist', 'Liste de vérification') },
  { type: 'question', q: { id: 'p75-verify', kind: 'multi', prompt: b('Tick each item you verified', 'Cochez chaque point vérifié'), options: [
    b('1. All Shuffle containers running (shuffle VM)', '1. Tous les conteneurs Shuffle en cours d’exécution (VM shuffle)'),
    b('2. Test alert visible in workflow Runs (Shuffle)', '2. Alerte de test visible dans les Runs du workflow (Shuffle)'),
    b('3. misp_lookup returns the MISP event for 192.168.44.30 (Shuffle run details)', '3. misp_lookup renvoie l’événement MISP pour 192.168.44.30 (détail de l’exécution Shuffle)'),
    b('4. IRIS case tagged shuffle, with the IOC attached (DFIR-IRIS)', '4. Cas IRIS étiqueté shuffle, avec l’IOC attaché (DFIR-IRIS)'),
    b('5. Scenario 1 creates a case without any manual step (DFIR-IRIS)', '5. Le scénario 1 crée un cas sans aucune étape manuelle (DFIR-IRIS)'),
    b('6. (optional) MISP connector active, indicator linked to T1110.001 (OpenCTI)', '6. (facultatif) Connecteur MISP actif, indicateur relié à T1110.001 (OpenCTI)'),
  ] } },

  { type: 'h2', id: 'knowledge', text: b('Knowledge check', 'Vérification des connaissances') },
  ...([
    ['q1', 'Time how long it takes to create the same case by hand. How much MTTR does the workflow save per alert, and per 100 alerts a day?', 'Chronométrez la création du même cas à la main. Combien de MTTR le workflow fait-il gagner par alerte, et pour 100 alertes par jour ?'],
    ['q2', 'Which action would you never automate without a human approval step (for example blocking an IP or disabling an account)? Why?', 'Quelle action n’automatiseriez-vous jamais sans une étape d’approbation humaine (par exemple bloquer une IP ou désactiver un compte) ? Pourquoi ?'],
    ['q3', 'The workflow trusts data.srcip. How could an attacker abuse that, and how would you protect the workflow?', 'Le workflow fait confiance à data.srcip. Comment un attaquant pourrait-il en abuser, et comment protégeriez-vous le workflow ?'],
    ['q4', 'MISP and OpenCTI both hold the attacker IP. What does OpenCTI add for a CTI analyst that MISP does not?', 'MISP et OpenCTI contiennent tous deux l’IP de l’attaquant. Qu’apporte OpenCTI à un analyste CTI que MISP n’apporte pas ?'],
  ] as const).map(([id, en, fr]): Block => ({ type: 'step', n: id.toUpperCase(), title: b(en, fr), blocks: [{ type: 'question', q: { id: `p75-${id}`, kind: 'long', prompt: b('Your answer', 'Votre réponse') } }] })),
  { type: 'callout', tone: 'instructor', title: b('Instructor notes', 'Notes pour l’instructeur'), text: b('Shuffle needs about 8 GB of RAM on top of the Mini SOC, and OpenCTI needs 16 GB on its own. With one lab laptop per team, show Task D as a demo. JSON paths in Shuffle are case-sensitive: most failed runs come from a wrong path or from verify left at true. For the 3-day certificate, demo Tasks B and C on a pre-built Shuffle VM (about 20 minutes).', 'Shuffle a besoin d’environ 8 Go de RAM en plus du Mini SOC, et OpenCTI de 16 Go à lui seul. Avec un portable de lab par équipe, montrez la tâche D en démonstration. Les chemins JSON dans Shuffle sont sensibles à la casse : la plupart des échecs viennent d’un mauvais chemin ou de verify laissé à true. Pour le certificat de 3 jours, faites la démonstration des tâches B et C sur une VM Shuffle préinstallée (environ 20 minutes).') },
];
