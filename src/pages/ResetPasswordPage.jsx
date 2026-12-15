import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  PASSWORD_HINT,
  formatDateTime,
  isAcceptablePassword,
} from '../utils/format';

export default function ResetPasswordPage() {
  const { data, completePasswordReset } = useApp();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [completed, setCompleted] = useState(false);

  const request = token
    ? data.passwordResetRequests.find((item) => item.token === token) || null
    : null;
  const expired =
    request?.status === 'LINK_SENT' &&
    (!request.expiresAt || new Date(request.expiresAt).getTime() < Date.now());

  const handleSubmit = (event) => {
    event.preventDefault();
    setFormError('');
    const next = {};
    if (!newPassword) next.newPassword = 'Enter a new password.';
    else if (!isAcceptablePassword(newPassword)) next.newPassword = PASSWORD_HINT;
    if (!confirmPassword) next.confirmPassword = 'Confirm your new password.';
    else if (confirmPassword !== newPassword) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const result = completePasswordReset(token, newPassword);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setCompleted(true);
  };

  // ------------------------------------------------------------------ Success
  if (completed) {
    return (
      <div className="container page-section">
        <div className="auth-single">
          <section className="card auth-card">
            <span className="auth-icon auth-icon-success">
              <CheckCircle2 size={24} />
            </span>
            <h1>Password updated</h1>
            <p className="auth-subtitle">
              Your password has been changed. You can now log in with your new password.
            </p>
            <div className="info-box">
              The reset link has been used and is no longer valid. In the final application the
              password will be hashed with bcrypt before it is stored.
            </div>
            <Link to="/login" className="btn btn-primary btn-block btn-lg">
              Go to login
            </Link>
          </section>
        </div>
      </div>
    );
  }

  // -------------------------------------------- Missing / invalid / expired
  const invalidState = !token
    ? {
        title: 'Reset link required',
        message:
          'Open the password reset page from the link sent after your request. If you do not have a link yet, start with “Forgot password?”.',
      }
    : !request
      ? {
          title: 'Invalid reset link',
          message:
            'This password reset link is invalid or has been replaced by a newer link. Please request a new one.',
        }
      : request.status === 'COMPLETED'
        ? {
            title: 'This link has already been used',
            message:
              'Each reset link can only be used once. If you still need to change your password, request a new link.',
          }
        : expired
          ? {
              title: 'This reset link has expired',
              message:
                'For your security, reset links are only valid for 30 minutes. Please request a new link.',
            }
          : null;

  if (invalidState) {
    return (
      <div className="container page-section">
        <div className="auth-single">
          <section className="card auth-card">
            <span className="auth-icon auth-icon-warning">
              <AlertCircle size={24} />
            </span>
            <h1>{invalidState.title}</h1>
            <p className="auth-subtitle">{invalidState.message}</p>
            <div className="auth-actions">
              <Link to="/forgot-password" className="btn btn-primary">
                Request a new link
              </Link>
              <Link to="/login" className="btn btn-secondary">
                Back to login
              </Link>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------- Reset form
  return (
    <div className="container page-section">
      <div className="auth-single">
        <section className="card auth-card">
          <span className="auth-icon">
            <ShieldCheck size={22} />
          </span>
          <h1>Choose a new password</h1>
          <p className="auth-subtitle">
            Resetting the password for <strong>{request.email}</strong>.
          </p>
          <p className="form-hint">
            This one-time link expires on {formatDateTime(request.expiresAt)}.
          </p>

          <form className="form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="reset-password">New password</label>
              <div className="input-with-action">
                <input
                  id="reset-password"
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a new password"
                  value={newPassword}
                  onChange={(event) => {
                    setNewPassword(event.target.value);
                    setErrors((prev) => ({ ...prev, newPassword: undefined }));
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
              {errors.newPassword && <p className="field-error">{errors.newPassword}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="reset-confirm">Confirm new password</label>
              <input
                id="reset-confirm"
                className="input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Repeat your new password"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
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
              Save new password
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
