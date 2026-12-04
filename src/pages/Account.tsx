import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Clock, GraduationCap, Loader2, MailCheck, ShieldX, TriangleAlert } from 'lucide-react';
import { useMine, type Certificate } from '../lib/exam';
import { useI18n } from '../lib/i18n';
import { authMessage, PARTICIPANT_EMAIL_VERIFICATION, useAuth } from '../lib/auth';
import { PROFESSOR_EMAIL } from '../lib/firebase';
import { Button, Card } from '../components/ui';
import Login from './Login';

// Screens shown to a signed-in user who cannot use the platform yet: pending approval, rejected,
// professor email not verified, missing profile, or a database error.

function Panel({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  const { pick } = useI18n();
  const a = useAuth();
  return (
    <Login>
      <span className="grid h-12 w-12 place-items-center rounded-xl bg-accent-soft text-accent">{icon}</span>
      <h1 className="mt-4 text-[28px] font-semibold leading-tight tracking-tight">{title}</h1>
      <div className="mt-3 space-y-3 text-muted">{children}</div>
      <div className="mt-6 text-sm text-muted">{pick({ en: 'Signed in as', fr: 'Connecté en tant que' })} <b className="text-ink">{a.user?.email}</b> · <button onClick={() => void a.signOut()} className="font-semibold text-accent hover:underline">{pick({ en: 'Sign out', fr: 'Se déconnecter' })}</button></div>
    </Login>
  );
}

function VerifyBox() {
  const { pick, lang } = useI18n();
  const a = useAuth();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (f: () => Promise<void>, ok: string) => { setBusy(true); setMsg(''); try { await f(); setMsg(ok); } catch (x) { setMsg(authMessage((x as { code?: string }).code ?? String(x), lang)); } setBusy(false); };
  return (
    <Card className="p-4 text-sm">
      <p>{pick({ en: 'We sent a verification link to your email. Open it, then come back here.', fr: 'Nous avons envoyé un lien de vérification à votre adresse. Ouvrez-le, puis revenez ici.' })}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button disabled={busy} onClick={() => run(a.refreshUser, pick({ en: 'Checked.', fr: 'Vérifié.' }))}>{busy && <Loader2 size={16} className="animate-spin" />}{pick({ en: 'I have verified my email', fr: 'J’ai vérifié mon e-mail' })}</Button>
        <Button variant="secondary" disabled={busy} onClick={() => run(a.resendVerification, pick({ en: 'A new link is on its way.', fr: 'Un nouveau lien est en route.' }))}>{pick({ en: 'Send the link again', fr: 'Renvoyer le lien' })}</Button>
      </div>
      {msg && <p className="mt-2" role="status">{msg}</p>}
    </Card>
  );
}

function CompleteProfile() {
  const { pick, lang } = useI18n();
  const a = useAuth();
  const [name, setName] = useState(a.user?.displayName ?? '');
  const [org, setOrg] = useState('');
  const [err, setErr] = useState('');
  return (
    <Panel icon={<TriangleAlert size={22} />} title={pick({ en: 'Finish your registration', fr: 'Terminez votre inscription' })}>
      <p>{pick({ en: 'Your account exists but your registration was not saved. Confirm your details to send it to the professor.', fr: 'Votre compte existe mais votre inscription n’a pas été enregistrée. Confirmez vos informations pour l’envoyer au professeur.' })}</p>
      <form className="space-y-3 text-ink" onSubmit={async (e) => { e.preventDefault(); setErr(''); try { await a.createProfile(name, org); } catch (x) { setErr(authMessage((x as { code?: string }).code ?? String(x), lang)); } }}>
        <label className="block text-sm font-medium">{pick({ en: 'Full name', fr: 'Nom complet' })}<input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2" /></label>
        <label className="block text-sm font-medium">{pick({ en: 'Organisation', fr: 'Organisation' })}<input value={org} onChange={(e) => setOrg(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2" /></label>
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        <Button type="submit">{pick({ en: 'Send my registration', fr: 'Envoyer mon inscription' })}</Button>
      </form>
    </Panel>
  );
}

/** Returns a blocking screen, or null when the user may use the platform. */
export function AccountGate(): JSX.Element | null {
  const { pick, lang } = useI18n();
  const a = useAuth();
  if (!a.ready || (a.user && !a.profileReady && !a.isProfessor)) {
    return <div className="grid min-h-screen place-items-center text-muted"><Loader2 className="animate-spin" aria-label="Loading" /></div>;
  }
  if (!a.user) return <Login />;
  if (a.isProfessor) return null;
  if (a.user.email?.toLowerCase() === PROFESSOR_EMAIL) {
    return <Panel icon={<MailCheck size={22} />} title={pick({ en: 'Verify your email to open the console', fr: 'Vérifiez votre e-mail pour ouvrir la console' })}><VerifyBox /></Panel>;
  }
  if (a.profileError) {
    return <Panel icon={<TriangleAlert size={22} />} title={pick({ en: 'The platform is not reachable', fr: 'La plateforme n’est pas accessible' })}><p>{authMessage(a.profileError, lang)}</p></Panel>;
  }
  if (!a.profile) return <CompleteProfile />;
  if (a.profile.status === 'rejected') {
    return <Panel icon={<ShieldX size={22} />} title={pick({ en: 'Registration not approved', fr: 'Inscription non approuvée' })}><p>{pick({ en: 'The professor did not approve this registration. If you think this is a mistake, contact the professor using the details below.', fr: 'Le professeur n’a pas approuvé cette inscription. Si vous pensez qu’il s’agit d’une erreur, contactez-le avec les coordonnées ci-dessous.' })}</p></Panel>;
  }
  if (a.profile.status === 'archived') {
    return (
      <Panel icon={<GraduationCap size={22} />} title={pick({ en: 'Your session has ended', fr: 'Votre session est terminée' })}>
        <p>{pick({ en: `Thank you for taking part, ${a.profile.name}. The professor has closed your group, so the course pages are no longer open to this account.`, fr: `Merci pour votre participation, ${a.profile.name}. Le professeur a clôturé votre groupe : les pages du cours ne sont plus ouvertes à ce compte.` })}</p>
        <MyCertificateLink uid={a.user.uid} />
      </Panel>
    );
  }
  if (a.profile.status !== 'approved') {
    return (
      <Panel icon={<Clock size={22} />} title={pick({ en: 'Your registration is waiting for approval', fr: 'Votre inscription attend une validation' })}>
        <p>{pick({ en: `Thank you, ${a.profile.name}. The professor checks every new registration. This page opens the platform as soon as your account is approved: there is nothing else to do.`, fr: `Merci, ${a.profile.name}. Le professeur vérifie chaque nouvelle inscription. Cette page ouvre la plateforme dès que votre compte est validé : vous n’avez rien d’autre à faire.` })}</p>
        {/* Email verification for participants is switched off (see PARTICIPANT_EMAIL_VERIFICATION in lib/auth). */}
        {PARTICIPANT_EMAIL_VERIFICATION && !a.user.emailVerified && <VerifyBox />}
      </Panel>
    );
  }
  return null;
}

/** For an archived account: a link to its certificate, if one was issued. */
function MyCertificateLink({ uid }: { uid: string }) {
  const { pick } = useI18n();
  const c = useMine<Certificate>('certificates', uid, false)[0];
  return c ? <p className="mt-3">{pick({ en: 'Your certificate:', fr: 'Votre certificat :' })} <Link to={`/verify/${c.id}`} className="font-mono font-semibold text-accent underline">{c.id}</Link></p> : null;
}
