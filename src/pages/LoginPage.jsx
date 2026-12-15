import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useApp } from '../context/AppContext';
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

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const result = await login(email, password);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    const fallback = result.user.role === 'ADMIN' ? '/admin' : '/';
    navigate(redirectTo || fallback, { replace: true });
  };

  return (
    <div className="container page-section">
      <div className="auth-layout auth-layout-login">
        <section className="card auth-card">
          <h1>Welcome back</h1>
          <p className="auth-subtitle">
            Log in to message sellers, send offers and manage your items.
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

            <button type="submit" className="btn btn-primary btn-block btn-lg">
              <LogIn size={17} />
              Log in
            </button>
          </form>

          <div className="auth-link-row">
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

      </div>
    </div>
  );
}
