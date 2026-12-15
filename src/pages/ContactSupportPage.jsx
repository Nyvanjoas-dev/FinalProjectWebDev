import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Flag, LifeBuoy, MessageSquare, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SUPPORT_CATEGORIES } from '../utils/constants';
import { formatDateTime } from '../utils/format';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';

export default function ContactSupportPage() {
  const { data, currentUser, submitSupportMessage } = useApp();

  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const myRequests = data.supportMessages
    .filter((item) => item.userId === currentUser.id)
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const handleSubmit = (event) => {
    event.preventDefault();
    setFormError('');
    setSubmitted(false);

    const nextErrors = {};
    if (subject.trim().length < 3) nextErrors.subject = 'Subject must be at least 3 characters.';
    if (!category) nextErrors.category = 'Choose a category.';
    if (message.trim().length < 10) {
      nextErrors.message = 'Describe your request in at least 10 characters.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const result = submitSupportMessage({ subject, category, message });
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setSubject('');
    setCategory('');
    setMessage('');
    setSubmitted(true);
    // The new request appears immediately under "Your requests" below.
  };

  return (
    <div className="container page-section">
      <PageHeader
        title="Contact support"
        description="Questions about your account, an exchange or how EMFBAI works? Send a message to the EMFBAI administration."
      />

      <div className="support-layout">
        <section className="card form-card">
          <h2 className="form-card-title">Send a message</h2>
          <p className="form-card-subtitle">
            Support messages are requests for assistance. They are answered by administrators.
          </p>

          {submitted && (
            <p className="form-success" role="status">
              Your message has been sent to the EMFBAI administration. It is saved locally and
              appears under “Your requests” below.
            </p>
          )}

          <form className="form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="support-subject">Subject</label>
              <input
                id="support-subject"
                className="input"
                type="text"
                maxLength={120}
                placeholder="Briefly summarise your request"
                value={subject}
                onChange={(event) => {
                  setSubject(event.target.value);
                  setErrors((prev) => ({ ...prev, subject: undefined }));
                }}
              />
              {errors.subject && <p className="field-error">{errors.subject}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="support-category">Category</label>
              <select
                id="support-category"
                className="select"
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setErrors((prev) => ({ ...prev, category: undefined }));
                }}
              >
                <option value="">Choose a category</option>
                {SUPPORT_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              {errors.category && <p className="field-error">{errors.category}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="support-message">Message</label>
              <textarea
                id="support-message"
                className="textarea"
                rows={6}
                maxLength={2000}
                placeholder="Explain your question or problem in detail"
                value={message}
                onChange={(event) => {
                  setMessage(event.target.value);
                  setErrors((prev) => ({ ...prev, message: undefined }));
                }}
              />
              {errors.message && <p className="field-error">{errors.message}</p>}
            </div>

            {formError && (
              <p className="form-error-banner" role="alert">
                {formError}
              </p>
            )}

            <div className="form-actions form-actions-start">
              <button type="submit" className="btn btn-primary">
                <Send size={16} />
                Send message
              </button>
            </div>
          </form>
        </section>

        <aside className="support-side">
          <section className="card info-panel">
            <h2 className="card-section-title">Support or report?</h2>
            <p>
              <strong>Support messages</strong> are requests for help from the administration, such
              as an account problem, a seller question or a technical issue.
            </p>
            <p>
              <strong>Reports</strong> are formal complaints about an item, a buyer, a seller or
              suspicious behavior. Moderators review them and can remove content or restrict
              accounts.
            </p>
            <Link to="/report" className="btn btn-secondary btn-block">
              <Flag size={15} />
              Go to the report form
            </Link>
          </section>

          <section className="card info-panel">
            <h2 className="card-section-title">What happens next?</h2>
            <ol className="numbered-list">
              <li>Your message enters the admin support queue.</li>
              <li>An administrator reads it and replies from Support management.</li>
              <li>The reply appears under “Your requests” on this page.</li>
            </ol>
            <p className="form-hint">
              Requests and replies are stored locally and reset when the page is refreshed.
            </p>
          </section>
        </aside>
      </div>

      <section className="support-requests">
        <div className="section-head section-head-sm">
          <div>
            <h2>Your requests</h2>
            <p>Messages you have sent to the EMFBAI administration and their replies.</p>
          </div>
        </div>

        {myRequests.length > 0 ? (
          <div className="support-list">
            {myRequests.map((item) => (
              <article key={item.id} className="card support-card">
                <div className="support-card-head">
                  <div>
                    <h3>{item.subject}</h3>
                    <p className="support-meta">
                      {item.category} · Sent {formatDateTime(item.createdAt)}
                    </p>
                  </div>
                  <StatusBadge value={item.status} />
                </div>
                <p className="support-message">{item.message}</p>

                {item.adminReply && (
                  <div className="support-reply">
                    <div className="support-reply-head">
                      <MessageSquare size={15} aria-hidden="true" />
                      <strong>Reply from EMFBAI administration</strong>
                      <span>{item.repliedAt ? formatDateTime(item.repliedAt) : ''}</span>
                    </div>
                    <p>{item.adminReply}</p>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="card">
            <EmptyState
              icon={LifeBuoy}
              title="No support requests yet"
              description="Messages you send to the administration will appear here together with their replies."
              compact
            />
          </div>
        )}
      </section>
    </div>
  );
}
