// Emails the professor one message listing the accounts waiting for approval that were not announced yet,
// then marks them with notified: true. The service-account key and the app password come from GitHub secrets only.
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import nodemailer from 'nodemailer';

const { FIREBASE_SERVICE_ACCOUNT: sa, GMAIL_APP_PASSWORD: pass } = process.env;
const to = process.env.NOTIFY_EMAIL || ['chakirsmi', 'gmail.com'].join('@');
if (!sa || !pass) {
  console.log('Secrets FIREBASE_SERVICE_ACCOUNT and GMAIL_APP_PASSWORD are not set yet: nothing to do.');
  process.exit(0);
}

initializeApp({ credential: cert(JSON.parse(sa)) });
const db = getFirestore();
const snap = await db.collection('users').where('status', '==', 'pending').get();
const fresh = snap.docs.filter((d) => !d.get('notified') && String(d.get('email')).toLowerCase() !== to.toLowerCase());
if (!fresh.length) { console.log('No new registration.'); process.exit(0); }

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const when = (d) => d.get('createdAt')?.toDate().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
const link = 'https://chakir-m.github.io/cdo-academy/#/admin/registrations';
const rows = fresh.map((d) => `<tr><td>${esc(d.get('name'))}</td><td>${esc(d.get('organisation'))}</td><td>${esc(d.get('email'))}</td><td>${when(d)}</td></tr>`).join('');
const n = fresh.length;
const html = `<p>${n} new registration${n > 1 ? 's are' : ' is'} waiting for your approval on CDO Academy.</p>
<table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse"><tr><th>Name</th><th>Organisation</th><th>Email</th><th>Registered</th></tr>${rows}</table>
<p><a href="${link}">Open Registrations to approve or reject</a></p>
<p style="color:#777">Until you approve them, these accounts cannot use the platform.</p>`;

const mail = nodemailer.createTransport({ service: 'gmail', auth: { user: to, pass } });
await mail.sendMail({ from: `CDO Academy <${to}>`, to, subject: `CDO Academy: ${n} new registration${n > 1 ? 's' : ''} to approve`, html });

const batch = db.batch();
fresh.forEach((d) => batch.update(d.ref, { notified: true }));
await batch.commit();
console.log(`Emailed about ${n} registration(s).`);
