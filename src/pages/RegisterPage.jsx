import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Check, Eye, EyeOff, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  PASSWORD_HINT,
  getRedirectPath,
  isAcceptablePassword,
  isValidEmail,
} from '../utils/format';

const BUYER_BENEFITS = [
  'Message sellers and negotiate offers',
  'Report items or users to moderators',
  'Leave reviews after completed exchanges',
  'Apply to become a seller at any time',
];

export default function RegisterPage() {
  const { currentUser, register } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  const redirectTo = getRedirectPath(location.state);

  if (currentUser) {
    const fallback = currentUser.role === 'ADMIN' ? '/admin' : '/';
    return <Navigate to={redirectTo || fallback} replace />;
  }

  const validate = () => {
    const next = {};
    if (!firstName.trim()) next.firstName = 'First name is required.';
    else if (firstName.trim().length < 2) next.firstName = 'First name must be at least 2 characters.';
    if (!email.trim()) next.email = 'Email address is required.';
    else if (!isValidEmail(email)) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Password is required.';
    else if (!isAcceptablePassword(password)) next.password = PASSWORD_HINT;
    if (!confirmPassword) next.confirmPassword = 'Please confirm your password.';
    else if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';
    return next;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFormError('');
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    // Public registration always creates a BUYER account — never an admin or seller.
    const result = register({ firstName, email, password });
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    navigate(redirectTo || '/', { replace: true });
  };

  const clearError = (field) => setErrors((prev) => ({ ...prev, [field]: undefined }));

  return (
    <div className="container page-section">
      <div className="auth-layout">
        <section className="card auth-card">
          <h1>Create your account</h1>
          <p className="auth-subtitle">
            Join EMFBAI to buy, sell and hire locally. Registration is free and only takes a
            minute.
          </p>

          <form className="form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="register-first-name">First name</label>
              <input
                id="register-first-name"
                className="input"
                type="text"
                autoComplete="given-name"
                placeholder="e.g. Sara"
                value={firstName}
                onChange={(event) => {
                  setFirstName(event.target.value);
                  clearError('firstName');
                }}
              />
              <p className="form-hint">This is the name shown on your public profile.</p>
              {errors.firstName && <p className="field-error">{errors.firstName}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="register-email">Email address</label>
              <input
                id="register-email"
                className="input"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  clearError('email');
                }}
              />
              {errors.email && <p className="field-error">{errors.email}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="register-password">Password</label>
              <div className="input-with-action">
                <input
                  id="register-password"
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    clearError('password');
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
              <p className="form-hint">{PASSWORD_HINT}</p>
              {errors.password && <p className="field-error">{errors.password}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="register-confirm">Confirm password</label>
              <input
                id="register-confirm"
                className="input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Repeat your password"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  clearError('confirmPassword');
                }}
              />
              {errors.confirmPassword && <p className="field-error">{errors.confirmPassword}</p>}
            </div>

            {formError && (
              <p className="form-error-banner" role="alert">
                {formError}
              </p>
            )}

            <button type="submit" className="btn btn-primary btn-block btn-lg">
              <UserPlus size={17} />
              Create buyer account
            </button>
          </form>

          <p className="auth-switch">
            Already have an account?{' '}
            <Link to="/login" state={{ from: location.state?.from }} className="text-link">
              Log in
            </Link>
          </p>
        </section>

        <aside className="card info-panel">
          <h2>What you get as a buyer</h2>
          <ul className="check-list">
            {BUYER_BENEFITS.map((benefit) => (
              <li key={benefit}>
                <Check size={16} aria-hidden="true" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>

          <div className="info-panel-divider" />

          <h3>Want to sell?</h3>
          <p>
            New accounts start as <strong>buyers</strong>. To publish items, complete a seller
            application with your last name, national identity document number, city and
            neighborhood. An administrator reviews every application manually. Your identity
            details are never shown on your public profile.
          </p>

          <div className="info-box info-box-inline">
            <span>
              For security, administrator accounts are never created through public registration.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
