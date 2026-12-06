// Sign-in page: factory photo background, a white card with Role (drop-down) → Username and Password fill themselves.
// Demo mode uses static passwords checked by the server (POST /login). Live mode asks for an access token instead.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, User } from 'lucide-react';
import { hubRequest } from './common.jsx';
import background from '../image/bg.jpg';

const ORDER = ['administrator', 'maintenance_supervisor', 'maintenance_engineer', 'operator', 'production_manager',
  'quality_manager', 'quality_engineer', 'management', 'logistics', 'procurement', 'sales'];

function Field({ label, icon: Icon, tag, children }) {
  return <label className="hub-login-field">
    <span className="hub-login-label">{label}{tag && <em>{tag}</em>}</span>
    <span className="hub-login-input"><Icon size={16} aria-hidden="true" />{children}</span>
  </label>;
}

export function LoginPage({ onLogin }) {
  const [info, setInfo] = useState(null);
  const [failure, setFailure] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false);
  const passwordBox = useRef(null);
  const submitButton = useRef(null);

  useEffect(() => {
    hubRequest('/login/roles').then(setInfo).catch(error => setFailure(error.status === 404
      ? 'The backend is an older version without sign-in. Restart the backend server, then refresh this page.'
      : `Cannot reach the hub: ${error.message}`));
  }, []);
  const users = useMemo(() => [...(info?.users || [])].sort((a, b) => ORDER.indexOf(a.role) - ORDER.indexOf(b.role)), [info]);
  const picked = users.find(u => u.username === username);

  const chooseRole = value => {
    setUsername(value);                       // the username comes from the role: nothing to type
    // Default demo passwords (<username>@123) are filled in too, so picking a role is enough. Custom passwords
    // set with HUB_STATIC_PASSWORDS are never sent to the browser, so then the person types it.
    const filled = info?.default_passwords && value ? `${value}@123` : '';
    setPassword(filled);
    setFailure('');
    setTimeout(() => (filled ? submitButton.current : passwordBox.current)?.focus(), 0);
  };

  const signIn = async event => {
    event.preventDefault();
    setBusy(true);
    setFailure('');
    try {
      if (info?.enabled) {
        const result = await hubRequest('/login', { method: 'POST', body: { username, password } });
        onLogin(result.token, remember);
      } else {
        onLogin(password.trim(), remember);          // live mode: the access token issued by an administrator
      }
    } catch (error) {
      setFailure(error.message);
    } finally {
      setBusy(false);
    }
  };

  return <div className="ag07 hub hub-login" style={{ backgroundImage: `url(${background})` }}>
    <div className="hub-login-shade" />
    <section className="hub-login-brand">
      <h1>Monitor. Detect.<br />Improve.</h1>
      <p>Manufacturing AI Hub — machines and quality in one place.</p>
      <ul>
        <li><b>Maintenance Agent</b> watches machines and drafts maintenance tickets</li>
        <li><b>Quality Agent</b> watches quality and drafts CAPA</li>
        <li>People make every decision · read-only to machines</li>
      </ul>
    </section>

    <form className="hub-login-card" onSubmit={signIn}>
      <div className="hub-login-head">
        <h2>Hello, <span>Welcome Back</span></h2>
        <p>{!info?.enabled ? 'Sign in with your access token.' : info.default_passwords ? 'Choose your role, then click Sign in.' : 'Choose your role and enter your password.'}</p>
      </div>

      {info?.enabled ? <>
        <Field label="Role" icon={ShieldCheck}>
          <select aria-label="Role" value={username} onChange={e => chooseRole(e.target.value)} required autoFocus>
            <option value="" disabled>Select your role</option>
            {users.map(u => <option key={u.username} value={u.username}>{u.role_name}</option>)}
          </select>
        </Field>
        {picked && <div className="hub-login-who">
          <b>{picked.full_name}</b><span>{picked.department}</span>
          <small>{picked.help}</small>
        </div>}
        <Field label="Username" icon={User} tag={picked ? 'Filled from role' : null}>
          <input aria-label="Username" value={username} readOnly placeholder="Select a role first" autoComplete="username" tabIndex={-1} />
        </Field>
        <Field label="Password" icon={Lock} tag={picked && info.default_passwords ? 'Filled from role' : null}>
          <input aria-label="Password" ref={passwordBox} type={showPassword ? 'text' : 'password'} value={password}
            autoComplete="current-password" placeholder={picked ? 'Enter your password' : 'Select a role first'}
            disabled={!picked} onChange={e => setPassword(e.target.value)} required />
          <button type="button" className="hub-login-eye" onClick={() => setShowPassword(v => !v)} disabled={!picked}
            aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>
        </Field>
      </> : info ? <Field label="Access token" icon={KeyRound}>
        <input aria-label="Access token" type="password" value={password} placeholder="Token from your administrator"
          onChange={e => setPassword(e.target.value)} required autoFocus />
      </Field> : null}

      {info && <div className="hub-login-row">
        <label className="hub-login-check"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} /> Keep me signed in</label>
        <span>Forgot it? Ask your administrator</span>
      </div>}
      {failure && <p className="hub-login-error" role="alert">{failure}</p>}
      {info ? <button ref={submitButton} className="hub-login-submit" type="submit" disabled={busy || (info.enabled && !picked) || !password}>
        {busy ? 'Signing in…' : 'Sign in'}</button> : !failure && <p className="hub-login-hint">Connecting…</p>}
    </form>
  </div>;
}
