import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TEST_ACCOUNTS, TEST_PASSWORD } from '../utils/constants';
import { getRedirectPath, isValidEmail } from '../utils/format';

export default function LoginPage() {
  const { currentUser, login } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [accountNotice, setAccountNotice] = useState('');

  const redirectTo = getRedirectPath(location.state);

  // Already signed in? Go straight to the intended page (or the role's default).
  if (currentUser) {
    const fallback = currentUser.role === 'ADMIN' ? '/admin' : '/';
    return <Navigate to={redirectTo || fallback} replace />;
  }

  const validate = () => {
    const next = {};
    if (!email.trim()) next.email = 'Email address is required.';
    else if (!isValidEmail(email)) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Password is required.';
    return next;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFormError('');
    setAccountNotice('');
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const result = login(email, password);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    const fallback = result.user.role === 'ADMIN' ? '/admin' : '/';
    navigate(redirectTo || fallback, { replace: true });
  };

  const fillTestAccount = (testEmail) => {
    setEmail(testEmail);
    setPassword(TEST_PASSWORD);
    setShowPassword(true);
    setErrors({});
    setFormError('');
    setAccountNotice('Account details filled in. Select “Log in” to continue.');
  };

  return (
    <div className="container page-section">
      <div className="auth-layout">
        <section className="card auth-card">
          <h1>Welcome back</h1>
          <p className="auth-subtitle">
            Log in to message sellers, negotiate offers and manage your items.
          </p>

          {redirectTo && (
            <div className="info-box info-box-inline">
              <span>Please log in to continue to the page you requested.</span>
            </div>
          )}

          <form className="form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="login-email">Email address</label>
              <input
                id="login-email"
                className="input"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setErrors((prev) => ({ ...prev, email: undefined }));
                }}
              />
              {errors.email && <p className="field-error">{errors.email}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="login-password">Password</label>
              <div className="input-with-action">
                <input
                  id="login-password"
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                />
                <button
                  type="button"
                  className="input-action"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {errors.password && <p className="field-error">{errors.password}</p>}
            </div>

            {formError && (
              <p className="form-error-banner" role="alert">
                {formError}
              </p>
            )}

            {accountNotice && (
              <p className="form-success" role="status">
                {accountNotice}
              </p>
            )}

            <button type="submit" className="btn btn-primary btn-block btn-lg">
              <LogIn size={17} />
              Log in
            </button>
          </form>

          <div className="auth-link-row">
            <Link to="/forgot-password" className="text-link">
              Forgot password?
            </Link>
            <span aria-hidden="true">·</span>
            <Link to="/register" state={{ from: location.state?.from }} className="text-link">
              Create account
            </Link>
          </div>
          <p className="auth-visitor">
            Just looking around?{' '}
            <Link to="/explore" className="text-link">
              Browse items as a visitor
            </Link>
          </p>
        </section>

        <aside className="card test-card">
          <h2>Test accounts</h2>
          <p className="test-card-subtitle">
            All test accounts use the password <code>{TEST_PASSWORD}</code>. Select <strong>Use</strong>{' '}
            to fill the form, then choose <strong>Log in</strong>.
          </p>

          <ul className="test-list">
            {TEST_ACCOUNTS.map((account) => (
              <li key={account.email} className="test-item">
                <div className="test-item-text">
                  <strong>{account.label}</strong>
                  <span className="test-item-name">{account.name}</span>
                  <span className="test-item-email">{account.email}</span>
                  <span className="test-item-desc">{account.description}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fillTestAccount(account.email)}
                >
                  Use
                </button>
              </li>
            ))}
          </ul>

          <p className="test-note">
            Other test accounts follow the same pattern, for example{' '}
            <code>layla@emfbai.test</code> (another seller) or <code>hiba@emfbai.test</code> (a
            suspended account) with the same password.
          </p>
        </aside>
      </div>
    </div>
  );
}
