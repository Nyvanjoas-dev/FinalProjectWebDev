import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, KeyRound, Mail } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDateTime, isValidEmail } from '../utils/format';

export default function ForgotPasswordPage() {
  const { requestPasswordReset, issueResetToken } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [formError, setFormError] = useState('');
  const [request, setRequest] = useState(null);
  const [resetError, setResetError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    setEmailError('');
    setFormError('');
    if (!email.trim()) {
      setEmailError('Email address is required.');
      return;
    }
    if (!isValidEmail(email)) {
      setEmailError('Enter a valid email address.');
      return;
    }
    const result = requestPasswordReset(email);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setRequest(result.request);
  };

  // Generate the one-time reset link.
  const handleOpenResetPage = () => {
    setResetError('');
    const result = issueResetToken(request.id);
    if (!result.ok) {
      setResetError(result.error);
      return;
    }
    navigate(`/reset-password?token=${encodeURIComponent(result.token)}`);
  };

  return (
    <div className="container page-section">
      <div className="auth-single">
        {!request ? (
          <section className="card auth-card">
            <span className="auth-icon">
              <KeyRound size={22} />
            </span>
            <h1>Forgot your password?</h1>
            <p className="auth-subtitle">
              Enter the email address registered to your EMFBAI account. We will forward your
              request to the administration so they can start a secure password reset.
            </p>

            <form className="form" onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="forgot-email">Registered email address</label>
                <div className="input-icon">
                  <Mail size={16} aria-hidden="true" />
                  <input
                    id="forgot-email"
                    className="input"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setEmailError('');
                      setFormError('');
                    }}
                  />
                </div>
                {emailError && <p className="field-error">{emailError}</p>}
              </div>

              {formError && (
                <p className="form-error-banner" role="alert">
                  {formError}
                </p>
              )}

              <button type="submit" className="btn btn-primary btn-block btn-lg">
                Submit reset request
              </button>
            </form>

            <p className="auth-switch">
              <Link to="/login" className="text-link text-link-inline">
                <ArrowLeft size={14} /> Back to login
              </Link>
            </p>
          </section>
        ) : (
          <section className="card auth-card">
            <span className="auth-icon auth-icon-success">
              <CheckCircle2 size={24} />
            </span>
            <h1>Reset request submitted</h1>
            <p className="auth-subtitle">
              We received a password reset request for <strong>{request.email}</strong>.
            </p>

            <ol className="process-list">
              <li>
                <strong>The administration has been notified.</strong>
                <span>Your request is waiting in the administrator's reset queue.</span>
              </li>
              <li>
                <strong>An administrator starts the secure reset procedure.</strong>
                <span>A one-time link is generated for your account.</span>
              </li>
              <li>
                <strong>You receive a secure, time-limited link by email.</strong>
                <span>The link expires 30 minutes after it is created and can only be used once.</span>
              </li>
            </ol>

            <div className="info-box">
              For your security, EMFBAI staff will never email you your existing password.
              Passwords are stored as secure hashes and cannot be read by anyone.
            </div>

            <div className="test-box">
              <p className="test-box-title">Password reset</p>
              <p>
                Email delivery is not connected yet. In the final version, the
                administrator triggers the link from the admin dashboard and the user receives it
                by email. Here you can continue straight to the password reset interface.
              </p>
              {resetError && (
                <p className="form-error" role="alert">
                  {resetError}
                </p>
              )}
              <button type="button" className="btn btn-primary btn-block" onClick={handleOpenResetPage}>
                Open the password reset link
              </button>
            </div>

            <p className="form-hint">
              Request submitted {formatDateTime(request.createdAt)}.
            </p>

            <div className="auth-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setRequest(null);
                  setResetError('');
                }}
              >
                Use a different email
              </button>
              <Link to="/login" className="btn btn-ghost">
                Back to login
              </Link>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
