// @ts-nocheck
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { peerskillslab } from '@/api/peerskillslabClient';
import { useAuth } from '@/lib/AuthContext';
import Logo from '@/components/Logo';
import { useTheme } from '@/lib/useTheme';
import { inputStyle, linkBtnStyle } from '@/lib/authFormStyles';

const MESSAGES = {
  invalid_code: 'Der Code stimmt nicht. Bitte prüfe ihn nochmals.',
  code_expired: 'Der Code ist abgelaufen. Fordere unten einen neuen an.',
  too_many_attempts: 'Zu viele falsche Versuche. Fordere unten einen neuen Code an.',
  no_code: 'Es gibt keinen gültigen Code. Fordere unten einen neuen an.',
  resend_too_soon: 'Bitte warte kurz, bevor du einen neuen Code anforderst.',
  mail_failed: 'Die Mail konnte nicht verschickt werden. Bitte versuche es später nochmals.',
};

const RESEND_WAIT_S = 60;

// Bestätigung der Mailadresse mit dem 6-stelligen Code aus der Mail.
// Unbestätigte Konten landen auf jeder Seite hier (App.jsx).
export default function VerifyEmail() {
  useTheme();
  const { user, loginSuccess, logout } = useAuth();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [wait, setWait] = useState(RESEND_WAIT_S);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const updated = await peerskillslab.auth.verifyEmail(code);
      loginSuccess(updated);
      const returnUrl = sessionStorage.getItem('returnUrl') || '/';
      sessionStorage.removeItem('returnUrl');
      navigate(returnUrl, { replace: true });
    } catch (err) {
      setError(MESSAGES[err.data?.error] || 'Etwas ist schiefgelaufen. Bitte versuche es nochmals.');
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    setError('');
    setInfo('');
    try {
      await peerskillslab.auth.resendVerification();
      setInfo('Neuer Code verschickt. Schau auch im Spam-Ordner nach.');
      setCode('');
      setWait(RESEND_WAIT_S);
    } catch (err) {
      if (err.data?.retryAfter) setWait(err.data.retryAfter);
      setError(err.status === 429 && !err.data?.retryAfter
        ? 'Zu viele Anfragen. Bitte versuche es später nochmals.'
        : MESSAGES[err.data?.error] || 'Etwas ist schiefgelaufen. Bitte versuche es nochmals.');
    }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--psl-wallpaper, linear-gradient(155deg,#d6d9df 0%,#c3c7d0 48%,#b6bccb 100%))',
      fontFamily: 'var(--psl-font, -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif)', padding: 24,
    }}>
      <div style={{
        width: '100%', maxWidth: 380, background: 'var(--psl-content-bg, #fff)', borderRadius: 18,
        border: '1px solid var(--psl-hairline, rgba(0,0,0,.09))', padding: 36, textAlign: 'center',
      }}>
        <div style={{ margin: '0 auto 18px' }}><Logo size={48} /></div>
        <h1 style={{ fontSize: 22, fontWeight: 800, fontFamily: "'Plus Jakarta Sans', sans-serif", letterSpacing: '-.4px', color: 'var(--psl-text, #1d1d1f)', margin: 0 }}>
          E-Mail bestätigen
        </h1>
        <p style={{ fontSize: 13, color: 'var(--psl-text-2, #5f5f63)', margin: '8px 0 22px', lineHeight: 1.5 }}>
          Wir haben dir einen 6-stelligen Code an <strong>{user?.email}</strong> geschickt. Er ist 15 Minuten gültig.
        </p>

        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 11, textAlign: 'left' }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--psl-text-2, #5f5f63)' }} htmlFor="verify-code">Code</label>
          <input
            id="verify-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            required
            maxLength={7}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^\d ]/g, ''))}
            placeholder="123456"
            style={{ ...inputStyle, fontSize: 20, letterSpacing: '6px', textAlign: 'center' }}
          />

          {error && (
            <div style={{ fontSize: 12.5, color: '#d1413a', background: 'rgba(209,65,58,.08)', borderRadius: 7, padding: '8px 11px' }}>{error}</div>
          )}
          {info && (
            <div style={{ fontSize: 12.5, color: 'var(--psl-brand, #466E0E)', background: 'rgba(70,110,14,.08)', borderRadius: 7, padding: '8px 11px' }}>{info}</div>
          )}

          <button
            type="submit"
            disabled={loading || code.replace(/\D/g, '').length !== 6}
            style={{
              height: 44, borderRadius: 11, border: 'none', cursor: loading ? 'default' : 'pointer',
              background: 'var(--psl-accent, #466E0E)', color: 'var(--psl-accent-text, #fff)',
              fontSize: 14, fontWeight: 600, marginTop: 4, fontFamily: "'Plus Jakarta Sans', sans-serif",
              opacity: loading || code.replace(/\D/g, '').length !== 6 ? 0.65 : 1,
            }}
          >
            {loading ? 'Bitte warten…' : 'Bestätigen'}
          </button>
        </form>

        <p style={{ marginTop: 18, fontSize: 12.5, color: 'var(--psl-text-3, #8a8a8e)', lineHeight: 1.7 }}>
          Keine Mail erhalten?{' '}
          {wait > 0
            ? <span>Neuer Code in {wait} s</span>
            : <button type="button" onClick={resend} style={linkBtnStyle}>Code erneut senden</button>}
          <br />
          <button type="button" onClick={() => logout()} style={linkBtnStyle}>Abmelden / andere Adresse verwenden</button>
        </p>
      </div>
    </div>
  );
}
