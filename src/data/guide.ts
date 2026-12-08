import type { Block, L10n } from './types';

// User guide (participants) and admin guide (professor), shown on the Help page (#/help).
// Keep these guides up to date: every change to the platform updates the matching section here,
// and the "Last updated" date below.

export const GUIDE_UPDATED = '2026-12-08';

const b = (en: string, fr: string): L10n => ({ en, fr });
const h2 = (id: string, en: string, fr: string): Block => ({ type: 'h2', id, text: b(en, fr) });
const h3 = (en: string, fr: string): Block => ({ type: 'h3', text: b(en, fr) });
const p = (en: string, fr: string): Block => ({ type: 'p', text: b(en, fr) });
const ul = (...items: [string, string][]): Block => ({ type: 'list', items: items.map(([en, fr]) => b(en, fr)) });
const ol = (...items: [string, string][]): Block => ({ type: 'list', ordered: true, items: items.map(([en, fr]) => b(en, fr)) });
const tip = (en: string, fr: string): Block => ({ type: 'callout', tone: 'tip', title: b('Tip', 'Astuce'), text: b(en, fr) });
const warn = (en: string, fr: string): Block => ({ type: 'callout', tone: 'warning', title: b('Important', 'Important'), text: b(en, fr) });

export interface GuideSection { id: string; title: L10n; blocks: Block[] }

/** Participant guide. */
export const userGuide: GuideSection[] = [
  { id: 'u-start', title: b('Getting started', 'Premiers pas'), blocks: [
    h2('u-start', 'Getting started', 'Premiers pas'),
    ol(
      ['Open the platform and choose **Create an account**. Enter your full name, your email and a password (at least 8 characters).', 'Ouvrez la plateforme et choisissez **Créer un compte**. Saisissez votre nom complet, votre e-mail et un mot de passe (8 caractères au moins).'],
      ['Wait for the professor to approve your account. Until then you see a waiting page: this is normal, and no email is needed from you. The page opens the platform by itself once you are approved.', 'Attendez que le professeur valide votre compte. En attendant, une page d’attente s’affiche : c’est normal, et aucun e-mail n’est nécessaire de votre part. La page ouvre la plateforme d’elle-même dès la validation.'],
      ['Once approved, sign in. You land on your dashboard.', 'Une fois validé, connectez-vous. Vous arrivez sur votre tableau de bord.'],
    ),
    ul(
      ['Forgot your password? Use **Forgot password** on the sign-in page: you receive a reset link by email.', 'Mot de passe oublié ? Utilisez **Mot de passe oublié** sur la page de connexion : un lien de réinitialisation vous est envoyé.'],
      ['**My account**: tap your initials at the top right. There you can correct your name and organisation, see the course(s) you are enrolled in, and **change your password** (type your current password, then the new one twice).', '**Mon compte** : touchez vos initiales en haut à droite. Vous pouvez y corriger votre nom et votre organisation, voir le ou les cours auxquels vous êtes inscrit, et **changer votre mot de passe** (saisissez le mot de passe actuel, puis le nouveau deux fois).'],
      ['You see only the course(s) the professor enrolled you in (5-day program, 3-day executive certificate, or both), with their own activities.', 'Vous ne voyez que le ou les cours auxquels le professeur vous a inscrit (programme de 5 jours, certificat exécutif de 3 jours, ou les deux), avec leurs propres activités.'],
      ['Language: switch between EN and FR at the top right. Theme: the moon or sun icon switches dark and light mode.', 'Langue : basculez entre EN et FR en haut à droite. Thème : l’icône lune ou soleil passe du mode sombre au mode clair.'],
      ['The platform works on a computer, a tablet and a phone. Labs are easier on a computer.', 'La plateforme fonctionne sur ordinateur, tablette et téléphone. Les labs sont plus simples sur ordinateur.'],
    ),
  ] },
  { id: 'u-dashboard', title: b('Dashboard and navigation', 'Tableau de bord et navigation'), blocks: [
    h2('u-dashboard', 'Dashboard and navigation', 'Tableau de bord et navigation'),
    p('The dashboard shows your overall progress, the next activity to continue, announcements from the professor, work waiting for a correction, released corrections, your badges and the status of the exam and certificate.', 'Le tableau de bord affiche votre progression, la prochaine activité à poursuivre, les annonces du professeur, les rendus en attente de correction, les corrections publiées, vos badges et l’état de l’examen et du certificat.'),
    ul(
      ['**My courses**: the course, its 7 Parts and the key ideas of each Part.', '**Mes cours** : le cours, ses 7 Parties et les idées clés de chaque Partie.'],
      ['**Activities**: every lab, exercise and workshop, with filters by status, Part and day.', '**Activités** : tous les labs, exercices et ateliers, avec filtres par état, Partie et jour.'],
      ['**Programme**: the day-by-day plan.', '**Programme** : le plan jour par jour.'],
      ['**Course outline** (left menu): jump straight to a Part.', '**Plan du cours** (menu de gauche) : accès direct à une Partie.'],
      ['**Notifications** (bell at the top, next to the language and theme buttons): a red number shows what is new since you last opened it. You are told about announcements, activities that open (for everyone or just for you), grades, corrections and exam results that are released, an activity that is reopened, reset or given more attempts, an exam you can take again, an exam that opens, a change to your course enrolment, the course feedback survey, your certificate, and calendar dates in the next 2 days. Tap an item to go there; **Mark all as read** clears the number. Menus the professor has hidden send no notifications.', '**Notifications** (cloche en haut, à côté des boutons de langue et de thème) : un nombre rouge indique ce qui est nouveau depuis votre dernière ouverture. Vous êtes prévenu des annonces, des activités qui s’ouvrent (pour tous ou pour vous seul), des notes, corrections et résultats d’examen publiés, d’une activité rouverte, réinitialisée ou avec plus de tentatives, d’un examen que vous pouvez repasser, d’un examen qui s’ouvre, d’un changement de votre inscription aux cours, du questionnaire d’évaluation, de votre certificat et des dates du calendrier dans les 2 jours. Touchez un élément pour y aller ; **Tout marquer comme lu** efface le nombre. Les menus masqués par le professeur n’envoient pas de notification.'],
    ),
    tip('The professor can hide some menus for your group. If a menu is missing, it is not used in your session.', 'Le professeur peut masquer certains menus pour votre groupe. Si un menu manque, il n’est pas utilisé dans votre session.'),
  ] },
  { id: 'u-activities', title: b('Labs, exercises and workshops', 'Labs, exercices et ateliers'), blocks: [
    h2('u-activities', 'Labs, exercises and workshops', 'Labs, exercices et ateliers'),
    p('Each activity is a page with the instructions, the files to download, and the questions to answer.', 'Chaque activité est une page avec les consignes, les fichiers à télécharger et les questions auxquelles répondre.'),
    h3('Statuses', 'États'),
    ul(
      ['**Locked** (grey, not clickable): the professor has not opened it yet. A date may show when it opens.', '**Verrouillée** (grise, non cliquable) : le professeur ne l’a pas encore ouverte. Une date d’ouverture peut s’afficher.'],
      ['**Available**: you can start. **In progress**: you have saved a draft.', '**Disponible** : vous pouvez commencer. **En cours** : vous avez enregistré un brouillon.'],
      ['**Need another attempt?** On a submitted activity, **Ask for another attempt** sends the request to the professor’s notifications.', '**Besoin d’une nouvelle tentative ?** Sur une activité rendue, **Demander une nouvelle tentative** envoie la demande dans les notifications du professeur.'],
      ['**Submitted**: your answers are with the professor. **Corrected**: your grade and the correction are released.', '**Rendue** : vos réponses sont chez le professeur. **Corrigée** : votre note et la correction sont publiées.'],
    ),
    h3('Answering', 'Répondre'),
    ol(
      ['Type your answers. In questions with **drop-down lists**, choose one answer per item: an answer you have used disappears from the other lists, and going back to “Choose…” frees it.', 'Saisissez vos réponses. Dans les questions à **listes déroulantes**, choisissez une réponse par élément : une réponse déjà utilisée disparaît des autres listes, et revenir sur « Choisissez… » la libère.'],
      ['Type your answers. They are saved automatically every few seconds; you can also click **Save draft**.', 'Saisissez vos réponses. Elles sont enregistrées automatiquement toutes les quelques secondes ; vous pouvez aussi cliquer sur **Enregistrer le brouillon**.'],
      ['When you are done, click **Submit** and confirm. After submitting you can no longer edit.', 'Quand vous avez terminé, cliquez sur **Rendre** et confirmez. Après le rendu, vous ne pouvez plus modifier.'],
      ['If the activity shows a closing date, submit before it: after that date it closes.', 'Si l’activité affiche une date de fermeture, rendez avant : après cette date, elle se ferme.'],
    ),
    ul(
      ['Files: use links (for example a shared Google Drive link) and small screenshots. Large uploads are not supported.', 'Fichiers : utilisez des liens (par exemple un lien Google Drive partagé) et de petites captures. Les gros fichiers ne sont pas acceptés.'],
      ['Extra attempts: if the professor allows it, **Start attempt 2** appears after you submit. Your earlier attempt is kept.', 'Tentatives supplémentaires : si le professeur l’autorise, **Commencer la tentative 2** apparaît après le rendu. La tentative précédente est conservée.'],
      ['Some activities link to another one (for example P7-1 uses the alerts of P7-2). Links open the right section.', 'Certaines activités renvoient à une autre (par exemple P7-1 utilise les alertes de P7-2). Les liens ouvrent la bonne section.'],
    ),
  ] },
  { id: 'u-results', title: b('Grades and corrections', 'Notes et corrections'), blocks: [
    h2('u-results', 'Grades and corrections', 'Notes et corrections'),
    p('The professor grades each submitted activity out of 20, with comments. You see the grade only when the professor releases it.', 'Le professeur note chaque activité rendue sur 20, avec des commentaires. Vous voyez la note seulement quand le professeur la publie.'),
    ul(
      ['Before the correction is released, a grey note says the correct answers are kept on the server. Once it is released, a green **Correction available** box replaces it, and under each of your answers you see whether it is correct (✓), partly correct, or to review (✗), with the points found or missing, then the expected answer and why. For drop-down lists, each item shows ✓ or ✗ and the expected choice.', 'Avant la publication de la correction, une note grise indique que les bonnes réponses restent sur le serveur. Une fois publiée, un cadre vert **Correction disponible** la remplace, et sous chacune de vos réponses vous voyez si elle est correcte (✓), partiellement correcte ou à revoir (✗), avec les points trouvés ou manquants, puis la réponse attendue et son explication. Pour les listes déroulantes, chaque élément affiche ✓ ou ✗ et le choix attendu.'],
      ['Open-text answers are checked by key words: an answer can be right in other words. Your grade from the professor is what counts.', 'Les réponses rédigées sont vérifiées par mots-clés : une réponse peut être juste avec d’autres mots. C’est la note du professeur qui compte.'],
      ['**Results** lists all your released grades and your exam results with the explanation of each question.', '**Résultats** liste toutes vos notes publiées et vos résultats d’examen avec l’explication de chaque question.'],
    ),
  ] },
  { id: 'u-exams', title: b('Exams', 'Examens'), blocks: [
    h2('u-exams', 'Exams', 'Examens'),
    ul(
      ['**Monday diagnostic**: 10 questions to see where you start. Not graded.', '**Diagnostic du lundi** : 10 questions pour situer votre niveau. Non noté.'],
      ['**Final exam**: a multiple-choice paper drawn for you, with every Part represented. The number of questions, the time and the pass mark show on the Exams page.', '**Examen final** : une copie à choix multiple tirée pour vous, avec toutes les Parties représentées. Le nombre de questions, la durée et le seuil de réussite s’affichent sur la page Examens.'],
    ),
    ol(
      ['When the exam is open, click **Start the exam**. The timer starts at once and keeps running even if you close the page.', 'Quand l’examen est ouvert, cliquez sur **Commencer l’examen**. Le chronomètre démarre aussitôt et continue même si vous fermez la page.'],
      ['Choose one answer per question. Each click is saved.', 'Choisissez une réponse par question. Chaque clic est enregistré.'],
      ['Click **Finish and submit**. When time is up, the answers already saved are the ones marked.', 'Cliquez sur **Terminer et rendre**. À la fin du temps, ce sont les réponses déjà enregistrées qui sont corrigées.'],
    ),
    ul(
      ['One point per correct answer, no negative marking. Your score is out of 20.', 'Un point par bonne réponse, pas de point négatif. La note est sur 20.'],
      ['Your score and the correction appear when the professor releases the results.', 'Votre note et la correction apparaissent quand le professeur publie les résultats.'],
      ['Another attempt: if the professor allows it and you did not pass, **Start attempt 2** appears on the Exams page. It opens a new paper and starts the timer straight away. Otherwise ask the professor.', 'Autre tentative : si le professeur l’autorise et que vous n’avez pas réussi, **Commencer la tentative 2** apparaît sur la page Examens. Une nouvelle copie s’ouvre et le chronomètre démarre aussitôt. Sinon, demandez au professeur.'],
    ),
    warn('Use a stable connection. If it drops, sign in again quickly: the timer does not stop.', 'Utilisez une connexion stable. En cas de coupure, reconnectez-vous vite : le chronomètre ne s’arrête pas.'),
  ] },
  { id: 'u-cert', title: b('Certificate', 'Certificat'), blocks: [
    h2('u-cert', 'Certificate', 'Certificat'),
    p('When certificates are used in your session, the Certificate page lists the requirements set by the professor and your progress toward each one.', 'Quand les certificats sont utilisés dans votre session, la page Certificat liste les conditions fixées par le professeur et votre progression pour chacune.'),
    ul(
      ['Once the professor issues it, click **Download PDF** and choose “Save as PDF” in the print window.', 'Une fois délivré par le professeur, cliquez sur **Télécharger le PDF** et choisissez « Enregistrer au format PDF ».'],
      ['Each certificate has a number and a QR code. Anyone can check it on the public verification page, without an account.', 'Chaque certificat porte un numéro et un QR code. Chacun peut le vérifier sur la page publique de vérification, sans compte.'],
    ),
  ] },
  { id: 'u-more', title: b('Announcements, calendar, badges, survey', 'Annonces, calendrier, badges, évaluation'), blocks: [
    h2('u-more', 'Announcements, calendar, badges, survey', 'Annonces, calendrier, badges, évaluation'),
    ul(
      ['**Announcements**: messages from the professor. The newest show on your dashboard.', '**Annonces** : messages du professeur. Les plus récentes s’affichent sur le tableau de bord.'],
      ['**Calendar**: opening dates, deadlines and exam dates, plus the professor’s events. Deadlines within 48 hours are in red.', '**Calendrier** : dates d’ouverture, échéances et dates d’examen, plus les événements du professeur. Les échéances à moins de 48 heures sont en rouge.'],
      ['**Badges**: earned automatically as you progress. Only you see them.', '**Badges** : obtenus automatiquement au fil de votre progression. Vous seul les voyez.'],
      ['**Course feedback**: at the end, a short anonymous survey (about 3 minutes) appears in the menu and on the dashboard.', '**Évaluation** : à la fin, un court questionnaire anonyme (environ 3 minutes) apparaît dans le menu et sur le tableau de bord.'],
    ),
  ] },
  { id: 'u-messages', title: b('Messages and team chats', 'Messages et discussions d’équipe'), blocks: [
    h2('u-messages', 'Messages and team chats', 'Messages et discussions d’équipe'),
    p('**Messages** (left menu) lets you chat with the professor and the other participants, one to one or in groups. A red number shows unread chats, and new messages also appear in the bell.', '**Messages** (menu de gauche) permet d’échanger avec le professeur et les autres participants, en direct ou en groupe. Un nombre rouge indique les discussions non lues, et les nouveaux messages apparaissent aussi dans la cloche.'),
    ul(
      ['**+** starts a private chat with one person. Only the two of you can read it; the professor cannot read chats between participants.', '**+** ouvre une discussion privée avec une personne. Vous seuls pouvez la lire ; le professeur ne lit pas les discussions entre participants.'],
      ['**New group** (people icon): **private** (only the people who accept your invitation can read it) or **public** (everyone in the course, including the professor, can read and join it). You can link a group to an activity, or keep it general.', '**Nouveau groupe** (icône personnes) : **privé** (seules les personnes qui acceptent votre invitation peuvent le lire) ou **public** (tout le monde dans le cours, professeur compris, peut le lire et le rejoindre). Vous pouvez lier un groupe à une activité, ou le garder général.'],
      ['**Team chat**: on an activity page, **+ New team chat** creates a group linked to that activity, and the groups you belong to are listed there.', '**Discussion d’équipe** : sur la page d’une activité, **+ Nouvelle discussion d’équipe** crée un groupe lié à cette activité, et vos groupes y sont listés.'],
      ['**Class (everyone)** is the public group of the whole course: open it and click **Join this group** to post.', '**Classe (tout le monde)** est le groupe public de tout le cours : ouvrez-le et cliquez sur **Rejoindre ce groupe** pour écrire.'],
      ['Write and press Enter to send (Shift + Enter for a new line). The smiley adds emojis; the paperclip attaches a file of any type up to **700 KB**. Share bigger files as a link (Drive, OneDrive…).', 'Écrivez et appuyez sur Entrée pour envoyer (Maj + Entrée pour une nouvelle ligne). Le smiley ajoute des émojis ; le trombone joint un fichier de tout type jusqu’à **700 Ko**. Partagez les plus gros par un lien (Drive, OneDrive…).'],
      ['The line under each chat name says who can read it. The bin deletes your own message; the flag reports a message to the professor (only that message is sent to them).', 'La ligne sous le nom de chaque discussion indique qui peut la lire. La corbeille supprime votre message ; le drapeau signale un message au professeur (seul ce message lui est envoyé).'],
      ['Group details (settings icon): see the members, leave the group; its creator can rename it, link it to an activity, invite or remove members, close or delete it.', 'Détails du groupe (icône réglages) : voir les membres, quitter le groupe ; son créateur peut le renommer, le lier à une activité, inviter ou retirer des membres, le fermer ou le supprimer.'],
    ),
    h3('Invitations', 'Invitations'),
    ul(
      ['When you create a group, **Choose** lists every participant of the course and the professor: tick the people to invite. In an existing group, use Group details → **Invite people**.', 'En créant un groupe, **Choisir** liste tous les participants du cours et le professeur : cochez les personnes à inviter. Dans un groupe existant, utilisez Détails du groupe → **Inviter des personnes**.'],
      ['An invited person sees the invitation at the top of their chat list (and in the bell) and clicks **Accept** or **Decline**. Nobody joins a private group without accepting.', 'La personne invitée voit l’invitation en haut de sa liste de discussions (et dans la cloche) et clique sur **Accepter** ou **Refuser**. Personne n’entre dans un groupe privé sans accepter.'],
      ['The group creator sees each answer in Group details: **invited · waiting**, a member once accepted (a “👋 joined the group” message is posted), or **declined** (also in the bell), with **Invite again** or **Cancel**.', 'Le créateur du groupe voit chaque réponse dans Détails du groupe : **invité · en attente**, membre une fois accepté (un message « 👋 joined the group » est publié), ou **a refusé** (aussi dans la cloche), avec **Réinviter** ou **Annuler**.'],
    ),
    h3('In a chat', 'Dans une discussion'),
    ul(
      ['**… is typing** appears under the chat name while someone writes.', '**… écrit** apparaît sous le nom de la discussion pendant que quelqu’un écrit.'],
      ['**Reply** (arrow under a message) quotes that message above yours. **React** (smiley with +) adds 👍 ❤️ 😂 😮 🙏 or ✅; click a reaction again to remove yours.', '**Répondre** (flèche sous un message) cite ce message au-dessus du vôtre. **Réagir** (smiley avec +) ajoute 👍 ❤️ 😂 😮 🙏 ou ✅ ; cliquez de nouveau sur une réaction pour retirer la vôtre.'],
      ['Ticks under your messages: ✓ sent, ✓✓ seen by some members, blue ✓✓ seen by everyone. Messages are grouped by day (Today, Yesterday, date).', 'Coches sous vos messages : ✓ envoyé, ✓✓ vu par certains membres, ✓✓ bleu vu par tous. Les messages sont regroupés par jour (Aujourd’hui, Hier, date).'],
    ),
    h3('Chat while you work', 'Discuter en travaillant'),
    ul(
      ['The round **chat button** at the bottom right of every page opens a small chat window (a red number counts unread chats and invitations). Keep it open while you work on an activity; **⤢** makes it bigger, **Full page** opens Messages, **✕** closes it.', 'Le **bouton rond de discussion** en bas à droite de chaque page ouvre une petite fenêtre de discussion (un nombre rouge compte les discussions non lues et les invitations). Gardez-la ouverte en travaillant sur une activité ; **⤢** l’agrandit, **Pleine page** ouvre Messages, **✕** la ferme.'],
      ['On a phone, the chat opens over the lower part of the screen, so the activity stays visible above it; close it to go back to your answers. Your answers are saved as you type.', 'Sur téléphone, la discussion s’ouvre sur le bas de l’écran, l’activité reste visible au-dessus ; fermez-la pour revenir à vos réponses. Vos réponses sont enregistrées au fil de la saisie.'],
      ['On an activity page, clicking a team chat in the **Team chat** box opens it in this window.', 'Sur la page d’une activité, cliquer sur une discussion d’équipe dans l’encadré **Discussion d’équipe** l’ouvre dans cette fenêtre.'],
    ),
  ] },
  { id: 'u-help', title: b('Help and privacy', 'Aide et confidentialité'), blocks: [
    h2('u-help', 'Help and privacy', 'Aide et confidentialité'),
    ul(
      ['A problem? Use **Report a problem** at the bottom of any page: it opens an email to the professor with the page name.', 'Un problème ? Utilisez **Signaler un problème** en bas de chaque page : un e-mail au professeur s’ouvre avec le nom de la page.'],
      ['Only you and the professor see your answers and grades. Other participants never do.', 'Seuls vous et le professeur voyez vos réponses et vos notes. Les autres participants jamais.'],
      ['Nothing personal is kept in your browser, apart from your language, theme and the last announcement you read.', 'Rien de personnel n’est conservé dans votre navigateur, sauf votre langue, votre thème et la dernière annonce lue.'],
    ),
  ] },
];

/** Professor guide. */
export const adminGuide: GuideSection[] = [
  { id: 'a-setup', title: b('First setup and each new version', 'Mise en place et nouvelle version'), blocks: [
    h2('a-setup', 'First setup and each new version', 'Mise en place et nouvelle version'),
    ol(
      ['**Security rules**: each time Claude says the rules changed, open Firebase console → Firestore → Rules, paste the new firestore.rules and click **Publish**. Without this, new features show errors or stay empty.', '**Règles de sécurité** : chaque fois que Claude indique un changement de règles, ouvrez la console Firebase → Firestore → Règles, collez le nouveau firestore.rules et cliquez sur **Publier**. Sinon, les nouvelles fonctions affichent des erreurs ou restent vides.'],
      ['**Private import file** (question bank and corrections): [Settings](/admin/settings) → load the latest cdo-import JSON. Never put this file on GitHub.', '**Fichier d’import privé** (banque de questions et corrections) : [Paramètres](/admin/settings) → chargez le dernier JSON cdo-import. Ne mettez jamais ce fichier sur GitHub.'],
      ['**Drive links**: in Settings, paste the Google Drive links to the full decks and activity documents (they stay private on Drive).', '**Liens Drive** : dans Paramètres, collez les liens Google Drive des présentations complètes et des documents d’activités (ils restent privés sur Drive).'],
      ['**Sharing documents**: each slides and documents link has a **Shared** switch. Turn it off to stop showing that document to participants. The main switch **Share course and activity documents with participants** stops all of them at once (for example when the course ends) and keeps your per-document choices for later. A link that is not shared is not readable by participants at all; to block a Drive link someone saved earlier, also change the file’s sharing in Google Drive. On the Part and activity pages you see “Not shared with participants” as a reminder.', '**Partage des documents** : chaque lien de diapositives et de documents a un interrupteur **Partagé**. Désactivez-le pour ne plus montrer ce document aux participants. L’interrupteur principal **Partager les documents des cours et des activités avec les participants** les coupe tous d’un coup (par exemple à la fin du cours) et garde vos choix document par document pour plus tard. Un lien non partagé n’est plus lisible du tout par les participants ; pour bloquer un lien Drive gardé par quelqu’un, changez aussi le partage du fichier dans Google Drive. Sur les pages des Parties et des activités, « Non partagé avec les participants » vous le rappelle.'],
      ['**Cohort name**: set it on [Cohorts and reset](/admin/cohorts).', '**Nom de la cohorte** : réglez-le dans [Cohortes et réinitialisation](/admin/cohorts).'],
    ),
    tip('Use **Participant view** at the bottom of the menu to see the platform as a participant does.', 'Utilisez **Vue participant** en bas du menu pour voir la plateforme comme un participant.'),
  ] },
  { id: 'a-people', title: b('Registrations and participants', 'Inscriptions et participants'), blocks: [
    h2('a-people', 'Registrations and participants', 'Inscriptions et participants'),
    ul(
      ['[Registrations](/admin/registrations): approve or reject each new account (the red badge counts those waiting). Rejected and past participants cannot open the course.', '[Inscriptions](/admin/registrations) : validez ou refusez chaque nouveau compte (le badge rouge compte ceux en attente). Les refusés et anciens participants ne peuvent pas ouvrir le cours.'],
      ['**Course enrolment**: before you click **Approve**, tick the course(s) for this person: **5-DAY** (5-day program), **EXEC** (3-day executive certificate) or both. The participant then sees only those courses: their dashboard, course list, activities, programme, calendar, notifications, progress and certificate count only the activities of their course(s). Accounts approved before this option have no course set and still see both courses until you edit them.', '**Inscription au cours** : avant de cliquer sur **Valider**, cochez le ou les cours de la personne : **5-DAY** (programme de 5 jours), **EXEC** (certificat exécutif de 3 jours) ou les deux. Le participant ne voit alors que ces cours : son tableau de bord, la liste des cours, les activités, le programme, le calendrier, les notifications, la progression et le certificat ne comptent que les activités de son ou ses cours. Les comptes validés avant cette option n’ont pas de cours défini et voient encore les deux cours tant que vous ne les modifiez pas.'],
      ['**Edit a participant** ([Participants](/admin/participants) or [Registrations](/admin/registrations) → **Edit**): change the name, the organisation and the course(s). The sign-in email cannot be changed.', '**Modifier un participant** ([Participants](/admin/participants) ou [Inscriptions](/admin/registrations) → **Modifier**) : changez le nom, l’organisation et le ou les cours. L’e-mail de connexion ne peut pas être changé.'],
      ['**Password**: for security, nobody can see or type a participant’s password, not even you. In **Edit**, **Send a password reset link** emails the participant a link to choose a new one. Participants can also change their own password in **My account**.', '**Mot de passe** : par sécurité, personne ne peut voir ni saisir le mot de passe d’un participant, pas même vous. Dans **Modifier**, **Envoyer un lien de réinitialisation** envoie au participant un lien pour en choisir un nouveau. Les participants peuvent aussi changer leur mot de passe eux-mêmes dans **Mon compte**.'],
      ['Participants do not verify their email: your approval is the only check. Only you are notified of new registrations: an email to your address lists the accounts waiting (checked every 15 minutes) when the alert is switched on in GitHub (Actions → Email new registrations).', 'Les participants ne vérifient pas leur e-mail : votre validation est le seul contrôle. Vous seul êtes prévenu des nouvelles inscriptions : un e-mail à votre adresse liste les comptes en attente (vérifié toutes les 15 minutes) quand l’alerte est activée dans GitHub (Actions → Email new registrations).'],
      ['[Participants](/admin/participants): progress per person, and **Activities** to open or close an activity for one person only.', '[Participants](/admin/participants) : progression par personne, et **Activités** pour ouvrir ou fermer une activité pour une seule personne.'],
    ),
  ] },
  { id: 'a-activities', title: b('Opening activities and releasing corrections', 'Ouvrir les activités et publier les corrections'), blocks: [
    h2('a-activities', 'Opening activities and releasing corrections', 'Ouvrir les activités et publier les corrections'),
    ul(
      ['[Activities](/admin/activities): switch an activity on or off for everyone, or a whole Part at once.', '[Activités](/admin/activities) : activez ou désactivez une activité pour tous, ou une Partie entière.'],
      ['**Dates**: set an opening and a closing date per activity or per Part; it opens and closes by itself.', '**Dates** : fixez une date d’ouverture et de fermeture par activité ou par Partie ; elle s’ouvre et se ferme toute seule.'],
      ['**Per participant**: open or close for one person (wins over the setting for everyone).', '**Par participant** : ouvrir ou fermer pour une personne (prime sur le réglage pour tous).'],
      ['**Correction release**: manual, immediately after submitting, on a date, or when everyone has submitted. **Release whole Part** and **Release whole course** buttons do it in one click.', '**Publication de la correction** : manuelle, juste après le rendu, à une date, ou quand tous ont rendu. Les boutons **Publier toute la Partie** et **Publier tout le cours** le font en un clic.'],
      ['**See the answers yourself**: in [Activities](/admin/activities), click **View with answers** next to an activity (or open any activity page), then click **Show the answers** in the **Answer key** box. The expected answer appears under each question, with the debrief notes. Only you see it; participants get it only when you release the correction.', '**Voir les réponses vous-même** : dans [Activités](/admin/activities), cliquez sur **Voir avec les réponses** à côté d’une activité (ou ouvrez la page d’une activité), puis sur **Afficher les réponses** dans l’encadré **Corrigé**. La réponse attendue s’affiche sous chaque question, avec les notes de débriefing. Vous seul la voyez ; les participants ne la reçoivent qu’à la publication de la correction.'],
      ['[Live class view](/admin/live): follow one activity in class: who started, how far, who submitted.', '[Vue en classe](/admin/live) : suivez une activité en classe : qui a commencé, où il en est, qui a rendu.'],
    ),
    warn('“On a date” and “when everyone has submitted” run when your console is open (the free plan has no server).', '« À une date » et « quand tous ont rendu » s’exécutent quand votre console est ouverte (le plan gratuit n’a pas de serveur).'),
  ] },
  { id: 'a-grading', title: b('Grading and attempts', 'Correction et tentatives'), blocks: [
    h2('a-grading', 'Grading and attempts', 'Correction et tentatives'),
    ol(
      ['[Grading](/admin/grading) lists submissions oldest first. Open one to see the answers with the instructor key next to them.', '[Correction](/admin/grading) liste les rendus du plus ancien au plus récent. Ouvrez-en un pour voir les réponses avec le corrigé à côté.'],
      ['Under each answer you see an **automatic check**, then the model answer. Questions with one right answer (drop-down lists, choices, numbers) get ✓ or ✗, next to each drop-down list and each option, with the expected answer when it is wrong. Written answers show which **key points** of the model answer were found (word matching only: read the answer, a good one can use other words). Evidence links are only marked as provided or missing: open them yourself.', 'Sous chaque réponse, vous voyez une **vérification automatique**, puis la réponse modèle. Les questions à réponse unique (listes déroulantes, choix, nombres) reçoivent ✓ ou ✗, à côté de chaque liste déroulante et de chaque option, avec la réponse attendue quand elle est fausse. Les réponses écrites indiquent quels **points clés** de la réponse modèle ont été trouvés (simple recherche de mots : lisez la réponse, une bonne réponse peut utiliser d’autres mots). Les liens de preuve sont seulement marqués fournis ou manquants : ouvrez-les vous-même.'],
      ['**Proposed marks** at the top give a mark from 0 to 5 for each rubric criterion, with how it was computed. **Use these marks and comment** fills the rubric and a comment listing what is missing. Change anything you want, then save. Nothing is released until you choose to.', 'Les **notes proposées** en haut donnent une note de 0 à 5 pour chaque critère de la grille, avec leur mode de calcul. **Utiliser ces notes et ce commentaire** remplit la grille et un commentaire listant ce qui manque. Modifiez ce que vous voulez, puis enregistrez. Rien n’est publié tant que vous ne le décidez pas.'],
      ['The checks come from the answer key file (Settings → Answer keys and question bank). Load the newest file to get them. For a careful second reading of written answers, export the submissions (Analytics and exports) and send the file to Claude.', 'Les vérifications viennent du fichier des corrigés (Paramètres → Corrigés et banque de questions). Chargez le fichier le plus récent pour les obtenir. Pour une seconde lecture attentive des réponses écrites, exportez les rendus (Statistiques et exports) et envoyez le fichier à Claude.'],
      ['Score the 4 rubric criteria, add feedback, save. Then release the grade (one by one or all at once).', 'Notez les 4 critères de la grille, ajoutez un commentaire, enregistrez. Puis publiez la note (une par une ou toutes).'],
      ['**Grade and correction are released separately.** **Save and release the grade** shows only the grade and your comment. To also show this participant the expected answers and ✓/✗, tick **Release the correction to this participant** before saving: only this participant sees it, for this attempt. To release the correction to everyone at once, use the release controls on the [Activities](/admin/activities) page; then Grading says it is already released to everyone.', '**La note et la correction sont publiées séparément.** **Enregistrer et publier la note** ne montre que la note et votre commentaire. Pour montrer aussi à ce participant les réponses attendues et ✓/✗, cochez **Publier la correction à ce participant** avant d’enregistrer : seul ce participant la voit, pour cette tentative. Pour publier la correction à tous d’un coup, utilisez les commandes de publication de la page [Activités](/admin/activities) ; la Correction indique alors qu’elle est déjà publiée pour tous.'],
      ['When you release the correction, participants see the same check under each of their answers: correct (✓), partly correct or to review (✗), the points found or missing, then the expected answer. They are told that open answers are checked by key words and that your grade is what counts.', 'Quand vous publiez la correction, les participants voient la même vérification sous chacune de leurs réponses : correcte (✓), partiellement correcte ou à revoir (✗), les points trouvés ou manquants, puis la réponse attendue. Il leur est indiqué que les réponses rédigées sont vérifiées par mots-clés et que c’est votre note qui compte.'],
    ),
    h3('Attempts and history', 'Tentatives et historique'),
    ul(
      ['In a submission, **Attempts and history**: allow 2 to 5 attempts or unlimited, **Reopen** (edit again), **Reset** (start from blank) or **Invalidate**. A copy is always kept in the history, numbered **Version 1, 2, 3…** in order. **Reopen** keeps the same attempt (the participant corrects the same work), so the versions count every submission while the attempt number only grows when you allow extra attempts. **While the work is open again, the answers stay hidden**: Reopen withdraws the grade and the personal correction until you grade it again, and the correction is hidden from a participant whose work is in draft (reopened or new attempt) or who still has attempts left. Set attempts back to 1 when you want them to see it. The participant is notified each time. When they submit again, you are notified and the work goes back to **To grade**.', 'Dans un rendu, **Tentatives et historique** : autorisez 2 à 5 tentatives ou illimitées, **Rouvrir** (modifier à nouveau), **Réinitialiser** (repartir de zéro) ou **Invalider**. Une copie est toujours conservée dans l’historique, numérotée **Version 1, 2, 3…** dans l’ordre. **Rouvrir** garde la même tentative (le participant corrige le même travail) : les versions comptent chaque rendu, alors que le numéro de tentative n’augmente que si vous autorisez des tentatives supplémentaires. **Tant que le travail est rouvert, les réponses restent masquées** : Rouvrir retire la note et la correction personnelle jusqu’à la nouvelle notation, et la correction est masquée pour un participant dont le travail est en brouillon (rouvert ou nouvelle tentative) ou à qui il reste des tentatives. Remettez 1 tentative quand vous voulez qu’il la voie. Le participant est prévenu à chaque fois. Quand il rend à nouveau, vous êtes prévenu et le travail revient dans **À noter**.'],
      ['[Activity log](/admin/log): every administrative change, newest first, with search and CSV export. Entries cannot be changed.', '[Journal des actions](/admin/log) : chaque changement administratif, du plus récent au plus ancien, avec recherche et export CSV. Les entrées sont inaltérables.'],
    ),
  ] },
  { id: 'a-exams', title: b('Exams', 'Examens'), blocks: [
    h2('a-exams', 'Exams', 'Examens'),
    h3('Settings', 'Paramètres'),
    p('[Exams](/admin/exams) → **Settings** on each exam: questions per Part, duration, pass mark, attempts allowed, shuffled question order and answer order, opening date, closing date (no new starts after it) and results date.', '[Examens](/admin/exams) → **Paramètres** de chaque examen : questions par Partie, durée, seuil, tentatives autorisées, mélange des questions et des réponses, date d’ouverture, date de fermeture (plus de nouveaux départs ensuite) et date des résultats.'),
    h3('Running an exam', 'Faire passer un examen'),
    ol(
      ['Load the import file once (Settings). Then **Prepare papers**: one random paper per approved participant.', 'Chargez une fois le fichier d’import (Paramètres). Puis **Préparer les copies** : une copie aléatoire par participant validé.'],
      ['With more than one attempt, also click **Prepare retake papers** (one paper per extra attempt, drawn in advance).', 'Avec plus d’une tentative, cliquez aussi sur **Préparer les copies de rattrapage** (une copie par tentative supplémentaire, tirée à l’avance).'],
      ['Click **Open** (or set an opening date). Participants see their paper only once they start.', 'Cliquez sur **Ouvrir** (ou fixez une date d’ouverture). Les participants ne voient leur copie qu’au moment de commencer.'],
      ['After the exam, **Mark finished attempts**: the platform marks every paper against the private key (1 point per correct answer, /20, passed or not).', 'Après l’examen, **Corriger les copies terminées** : la plateforme corrige chaque copie avec le corrigé privé (1 point par bonne réponse, /20, réussi ou non).'],
      ['**Release results** to show scores and explanations to participants.', '**Publier les résultats** pour montrer notes et explications aux participants.'],
      ['**Exam reports (PDF)**: one academic A4 report per participant with the full correction, for the administration.', '**Rapports d’examen (PDF)** : un rapport A4 académique par participant avec la correction complète, pour l’administration.'],
    ),
    h3('Retakes', 'Rattrapages'),
    ul(
      ['Tick “Participants who did not pass start their next attempt themselves” to let them retake alone after a released fail, up to the attempts allowed.', 'Cochez « Les non-admis lancent eux-mêmes leur tentative suivante » pour qu’ils repassent seuls après un échec publié, dans la limite des tentatives.'],
      ['Otherwise use **New attempt** on a row, or **New attempt for those who failed**. Earlier answers and scores are kept in the history.', 'Sinon, utilisez **Nouvelle tentative** sur une ligne, ou **Nouvelle tentative pour les non-admis**. Les réponses et notes précédentes sont conservées.'],
    ),
    warn('The results date marks and releases automatically, but only when your console is open at or after that time.', 'La date des résultats corrige et publie automatiquement, mais seulement quand votre console est ouverte à ce moment ou après.'),
  ] },
  { id: 'a-cert', title: b('Certificates', 'Certificats'), blocks: [
    h2('a-cert', 'Certificates', 'Certificats'),
    ul(
      ['[Certificates](/admin/certificates): **Switch on/off**. Off hides the Certificate page from participants; certificates already issued still verify.', '[Certificats](/admin/certificates) : **Activer/Désactiver**. Désactivé, la page Certificat est masquée aux participants ; ceux déjà délivrés restent vérifiables.'],
      ['Requirements: share of open activities submitted, final exam passed, minimum attendance, minimum activities average. Save them, then **Issue** one by one or **Issue to all eligible**.', 'Conditions : part des activités ouvertes rendues, examen final réussi, assiduité minimale, moyenne minimale. Enregistrez-les, puis **Délivrer** un par un ou **Délivrer à tous les éligibles**.'],
      ['Each certificate has a unique number and a QR code to the public verification page. **Revoke** if needed.', 'Chaque certificat a un numéro unique et un QR code vers la page publique de vérification. **Révoquer** si besoin.'],
    ),
  ] },
  { id: 'a-class', title: b('Attendance, survey, announcements, calendar', 'Présences, évaluation, annonces, calendrier'), blocks: [
    h2('a-class', 'Attendance, survey, announcements, calendar', 'Présences, évaluation, annonces, calendrier'),
    ul(
      ['**Notifications** (bell at the top, next to the language and theme buttons): new registrations waiting for approval, activities submitted and not graded yet, exams finished and not marked yet, a participant asking for another attempt, starting a new attempt or an exam retake, a participant changing their name or organisation, new course feedback answers, and calendar dates in the next 2 days. The red number counts what is new since you last opened the bell. Registrations and work to grade stay in the list until you deal with them. Clicking a submitted activity opens Grading on that participant’s submission. Participants have their own bell: everything you do for them notifies them (announcements, opening activities for everyone or one person, releasing grades, corrections and results, reopening or resetting an activity, giving more attempts or a new exam attempt, changing their courses, opening an exam or the survey). These are in-platform only: nothing is emailed.', '**Notifications** (cloche en haut, à côté des boutons de langue et de thème) : nouvelles inscriptions en attente, activités rendues et pas encore notées, examens terminés et pas encore corrigés, un participant qui demande une nouvelle tentative, en commence une ou repasse un examen, un participant qui change son nom ou son organisation, nouvelles réponses à l’évaluation, et dates du calendrier dans les 2 jours. Le nombre rouge compte ce qui est nouveau depuis votre dernière ouverture de la cloche. Inscriptions et travaux à noter restent dans la liste jusqu’à leur traitement. Un clic sur une activité rendue ouvre la Correction sur le rendu de ce participant. Les participants ont leur propre cloche : tout ce que vous faites pour eux les prévient (annonces, ouverture d’activités pour tous ou pour une personne, publication des notes, corrections et résultats, réouverture ou réinitialisation d’une activité, tentatives supplémentaires ou nouvelle tentative d’examen, changement de leurs cours, ouverture d’un examen ou de l’évaluation). Tout reste dans la plateforme : aucun e-mail n’est envoyé.'],
      ['[Attendance](/admin/attendance): mark present, late, absent or excused for each half-day; print the sign-in sheet; export the record. Rates under 80% show in red.', '[Présences](/admin/attendance) : notez présent, en retard, absent ou excusé pour chaque demi-journée ; imprimez la feuille d’émargement ; exportez le registre. Les taux sous 80 % sont en rouge.'],
      ['[Feedback survey](/admin/survey): open it at the end of the course, follow averages, NPS and anonymous comments, export or print. Participants see it (menu and a dashboard banner) only when it is open **and** the Course feedback menu is on in Settings; the banner disappears once they answer.', '[Évaluation](/admin/survey) : ouvrez-la en fin de cours, suivez moyennes, NPS et commentaires anonymes, exportez ou imprimez. Les participants la voient (menu et bandeau du tableau de bord) seulement si elle est ouverte **et** que le menu Évaluation du cours est activé dans les Paramètres ; le bandeau disparaît après leur réponse.'],
      ['[Announcements](/admin/announcements): post, pin, edit or delete messages to the group. Nothing is emailed.', '[Annonces](/admin/announcements) : publiez, épinglez, modifiez ou supprimez des messages au groupe. Rien n’est envoyé par e-mail.'],
      ['[Calendar](/admin/calendar): add sessions, deadlines and events. Activity and exam dates appear by themselves.', '[Calendrier](/admin/calendar) : ajoutez séances, échéances et événements. Les dates des activités et des examens apparaissent d’elles-mêmes.'],
    ),
  ] },
  { id: 'a-messages', title: b('Messages and groups', 'Messages et groupes'), blocks: [
    h2('a-messages', 'Messages and groups', 'Messages et groupes'),
    ul(
      ['[Messages](/messages) works like for participants (see the User guide): private chats, public and private groups, groups linked to an activity, emojis and files up to 700 KB.', '[Messages](/messages) fonctionne comme pour les participants (voir le guide utilisateur) : discussions privées, groupes publics et privés, groupes liés à une activité, émojis et fichiers jusqu’à 700 Ko.'],
      ['**What you can read**: your own chats, and every public group (including **Class (everyone)**, created when you first open Messages). Chats between participants and private groups you are not in stay private: the security rules do not let you read them, and the participants are told so.', '**Ce que vous pouvez lire** : vos propres discussions, et tous les groupes publics (dont **Classe (tout le monde)**, créé à votre première ouverture de Messages). Les discussions entre participants et les groupes privés dont vous n’êtes pas membre restent privés : les règles de sécurité ne vous permettent pas de les lire, et les participants en sont informés.'],
      ['**Reports**: a participant can report a message; it reaches your bell with the message text and who wrote it.', '**Signalements** : un participant peut signaler un message ; il arrive dans votre cloche avec le texte et son auteur.'],
      ['**Moderation**: in a public group, Group details → **Pause their messages** stops a participant from posting anywhere (until you allow them again). You can close, reopen or delete public groups and the groups you are in.', '**Modération** : dans un groupe public, Détails du groupe → **Suspendre ses messages** empêche un participant d’écrire partout (jusqu’à ce que vous le réautorisiez). Vous pouvez fermer, rouvrir ou supprimer les groupes publics et ceux dont vous êtes membre.'],
      ['**Everyone is listed**: when you open Messages, every approved participant is added to the people list, so participants can invite anyone, even someone who has not opened Messages yet. Groups work by invitation (accept or decline); you see invitations and refusals for your own groups like participants do. You also have the chat button at the bottom right, typing indicator, replies, reactions and read ticks.', '**Tout le monde est listé** : en ouvrant Messages, chaque participant validé est ajouté à la liste des personnes, pour que chacun puisse inviter n’importe qui, même quelqu’un qui n’a pas encore ouvert Messages. Les groupes fonctionnent par invitation (accepter ou refuser) ; vous voyez les invitations et les refus de vos groupes comme les participants. Vous avez aussi le bouton de discussion en bas à droite, l’indicateur de saisie, les réponses, les réactions et les coches de lecture.'],
      ['Messages is a participant menu you can hide in Settings → Participant menus. Files are stored in the database (free plan): keep them small.', 'Messages est un menu des participants que vous pouvez masquer dans Paramètres → Menus des participants. Les fichiers sont stockés dans la base (offre gratuite) : gardez-les petits.'],
    ),
  ] },
  { id: 'a-data', title: b('Analytics, exports and cohorts', 'Analyses, exports et cohortes'), blocks: [
    h2('a-data', 'Analytics, exports and cohorts', 'Analyses, exports et cohortes'),
    ul(
      ['[Analytics and exports](/admin/analytics): averages, hardest activities, exam success by Part and the questions most often missed.', '[Analyses et exports](/admin/analytics) : moyennes, activités les plus difficiles, réussite à l’examen par Partie et questions les plus souvent ratées.'],
      ['**Excel workbook (.xlsx)**: 6 sheets (summary, grades, details with feedback, final exam, diagnostic, attendance). Single sheets also in CSV.', '**Classeur Excel (.xlsx)** : 6 feuilles (synthèse, notes, détails avec commentaires, examen final, diagnostic, présences). Chaque feuille aussi en CSV.'],
      ['**Participant records (PDF)**: one full A4 record per participant (activities, attendance, exams, certificate).', '**Dossiers des participants (PDF)** : un dossier A4 complet par participant (activités, présences, examens, certificat).'],
      ['[Cohorts and reset](/admin/cohorts): export first, then start a new cohort. Current participants move to past cohorts and everything closes; their work stays in the database.', '[Cohortes et réinitialisation](/admin/cohorts) : exportez d’abord, puis démarrez une nouvelle cohorte. Les participants actuels passent dans les anciennes cohortes et tout se ferme ; leur travail reste dans la base.'],
    ),
  ] },
  { id: 'a-settings', title: b('Settings and menus', 'Paramètres et menus'), blocks: [
    h2('a-settings', 'Settings and menus', 'Paramètres et menus'),
    ul(
      ['[Settings](/admin/settings) → **Participant menus**: hide any menu (courses, activities, programme, exams, results, certificate, announcements, calendar, badges, course feedback, help). Its page closes too, and so do the links to it on the dashboard, calendar and badges. Hiding courses also removes the course outline from the sidebar.', '[Paramètres](/admin/settings) → **Menus des participants** : masquez n’importe quel menu (cours, activités, programme, examens, résultats, certificat, annonces, calendrier, badges, évaluation du cours, aide). Sa page se ferme aussi, ainsi que ce qui y mène depuis le tableau de bord, le calendrier et les badges. Masquer les cours retire aussi le plan du cours de la barre latérale.'],
      ['[Question bank](/admin/bank): browse the private questions and answers (only you can read them).', '[Banque de questions](/admin/bank) : parcourez les questions et réponses privées (vous seul pouvez les lire).'],
    ),
  ] },
  { id: 'a-trouble', title: b('Troubleshooting and security', 'Dépannage et sécurité'), blocks: [
    h2('a-trouble', 'Troubleshooting and security', 'Dépannage et sécurité'),
    ul(
      ['A page shows “permission-denied” or stays empty: publish the latest rules in the Firebase console.', 'Une page affiche « permission-denied » ou reste vide : publiez les dernières règles dans la console Firebase.'],
      ['A participant cannot start the exam: check the papers are prepared, the exam is open and the closing date has not passed.', 'Un participant ne peut pas commencer l’examen : vérifiez que les copies sont préparées, que l’examen est ouvert et que la date de fermeture n’est pas passée.'],
      ['Automatic actions (dates, results, release when all submitted) need your console open at or after the time.', 'Les actions automatiques (dates, résultats, publication quand tous ont rendu) demandent votre console ouverte à ce moment ou après.'],
      ['Answer keys, the question bank and grades are protected by the Firestore rules: participants never receive them before you release them. Never share the import file or your password.', 'Les corrigés, la banque de questions et les notes sont protégés par les règles Firestore : les participants ne les reçoivent jamais avant votre publication. Ne partagez jamais le fichier d’import ni votre mot de passe.'],
    ),
  ] },
];
