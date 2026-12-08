import { useState } from 'react';
import { EmailAuthProvider, reauthenticateWithCredential, sendPasswordResetEmail, updatePassword } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { KeyRound, Loader2, UserRound } from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { useI18n } from '../lib/i18n';
import { authMessage, useAuth } from '../lib/auth';
import { DEMO, useSession } from '../lib/session';
import { notifyProf } from '../lib/data';
import { saveDirectory } from '../lib/chat';
import { Button, Card, PageHeader, cx } from '../components/ui';

/** My account: my details, my courses, and changing my password. */
export default function ProfilePage() {
  const { pick, lang } = useI18n();
  const a = useAuth();
  const { role, myCourses, userName } = useSession();
  const [name, setName] = useState(a.profile?.name ?? userName);
  const [org, setOrg] = useState(a.profile?.organisation ?? '');
  const [cur, setCur] = useState(''); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('');
  const [msg, setMsg] = useState<{ k: 'info' | 'pw'; ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState('');
  const fail = (k: 'info' | 'pw', e: unknown) => setMsg({ k, ok: false, t: authMessage((e as { code?: string }).code ?? String(e), lang) });
  const email = a.user?.email ?? '';
  const field = 'mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 font-normal';

  const saveInfo = async () => {
    if (DEMO || !a.user) return;
    if (name.trim().length < 2) { setMsg({ k: 'info', ok: false, t: pick({ en: 'Enter your full name.', fr: 'Saisissez votre nom complet.' }) }); return; }
    setBusy('info');
    try { await updateDoc(doc(db, 'users', a.user.uid), { name: name.trim(), organisation: org.trim() }); void saveDirectory(a.user.uid, { name: name.trim(), organisation: org.trim(), role: role === 'professor' ? 'professor' : 'participant' }); if (name.trim() !== (a.profile?.name ?? '') || org.trim() !== (a.profile?.organisation ?? '')) void notifyProf(a.user.uid, 'profile', { en: `updated their details (${name.trim()}${org.trim() ? `, ${org.trim()}` : ''})`, fr: `a mis à jour ses informations (${name.trim()}${org.trim() ? `, ${org.trim()}` : ''})` }, '/admin/participants'); setMsg({ k: 'info', ok: true, t: pick({ en: 'Saved.', fr: 'Enregistré.' }) }); } catch (e) { fail('info', e); }
    setBusy('');
  };
  const changePw = async () => {
    if (DEMO || !auth.currentUser) return;
    if (pw.length < 8) { setMsg({ k: 'pw', ok: false, t: pick({ en: 'The new password needs at least 8 characters.', fr: 'Le nouveau mot de passe doit compter au moins 8 caractères.' }) }); return; }
    if (pw !== pw2) { setMsg({ k: 'pw', ok: false, t: pick({ en: 'The two new passwords are different.', fr: 'Les deux nouveaux mots de passe sont différents.' }) }); return; }
    setBusy('pw');
    try {
      await reauthenticateWithCredential(auth.currentUser, EmailAuthProvider.credential(email, cur));
      await updatePassword(auth.currentUser, pw);
      setCur(''); setPw(''); setPw2('');
      setMsg({ k: 'pw', ok: true, t: pick({ en: 'Password changed. Use the new one next time you sign in.', fr: 'Mot de passe modifié. Utilisez le nouveau à la prochaine connexion.' }) });
    } catch (e) { fail('pw', e); }
    setBusy('');
  };
  const sendLink = async () => {
    if (DEMO) return;
    try { await sendPasswordResetEmail(auth, email); setMsg({ k: 'pw', ok: true, t: pick({ en: `A reset link is on its way to ${email}.`, fr: `Un lien de réinitialisation est envoyé à ${email}.` }) }); } catch (e) { fail('pw', e); }
  };
  const note = (k: 'info' | 'pw') => msg?.k === k && <p role="status" className={cx('mt-2 text-sm', msg.ok ? 'text-ok' : 'text-red-600')}>{msg.t}</p>;

  return (
    <>
      <PageHeader title={pick({ en: 'My account', fr: 'Mon compte' })} />
      <div className="grid max-w-read gap-4">
        <Card className="p-5">
          <div className="flex items-center gap-2 font-semibold"><UserRound size={17} /> {pick({ en: 'My details', fr: 'Mes informations' })}</div>
          <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <label className="font-medium">{pick({ en: 'Full name', fr: 'Nom complet' })}<input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} className={field} /></label>
            <label className="font-medium">{pick({ en: 'Organisation', fr: 'Organisation' })}<input value={org} onChange={(e) => setOrg(e.target.value)} maxLength={120} className={field} /></label>
          </div>
          <p className="mt-2 text-xs text-muted">{pick({ en: `Sign-in email: ${email || '—'}`, fr: `E-mail de connexion : ${email || '—'}` })}</p>
          {role === 'participant' && <p className="mt-1 text-xs text-muted">{pick({ en: 'Enrolled in: ', fr: 'Inscrit à : ' })}<b className="text-ink">{myCourses.map((c) => pick(c.title)).join(' · ')}</b></p>}
          <Button className="mt-3 py-1.5" disabled={busy === 'info'} onClick={() => void saveInfo()}>{busy === 'info' && <Loader2 size={15} className="animate-spin" />}{pick({ en: 'Save', fr: 'Enregistrer' })}</Button>
          {note('info')}
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2 font-semibold"><KeyRound size={17} /> {pick({ en: 'Change my password', fr: 'Changer mon mot de passe' })}</div>
          <form className="mt-3 grid gap-3 text-sm" onSubmit={(e) => { e.preventDefault(); void changePw(); }}>
            <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
            <label className="font-medium">{pick({ en: 'Current password', fr: 'Mot de passe actuel' })}<input type="password" autoComplete="current-password" required value={cur} onChange={(e) => setCur(e.target.value)} className={field} /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="font-medium">{pick({ en: 'New password (8 characters or more)', fr: 'Nouveau mot de passe (8 caractères ou plus)' })}<input type="password" autoComplete="new-password" required minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} className={field} /></label>
              <label className="font-medium">{pick({ en: 'New password again', fr: 'Nouveau mot de passe, à nouveau' })}<input type="password" autoComplete="new-password" required value={pw2} onChange={(e) => setPw2(e.target.value)} className={field} /></label>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" className="py-1.5" disabled={busy === 'pw'}>{busy === 'pw' && <Loader2 size={15} className="animate-spin" />}{pick({ en: 'Change my password', fr: 'Changer mon mot de passe' })}</Button>
              <button type="button" onClick={() => void sendLink()} className="text-sm font-semibold text-accent hover:underline">{pick({ en: 'Forgot it? Email me a reset link', fr: 'Oublié ? M’envoyer un lien par e-mail' })}</button>
            </div>
          </form>
          {note('pw')}
        </Card>
      </div>
    </>
  );
}
