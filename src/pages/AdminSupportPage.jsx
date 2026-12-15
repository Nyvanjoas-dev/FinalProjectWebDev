import { useState } from 'react';
import { LifeBuoy, MessageSquare, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getUserById } from '../utils/marketplace';
import { classNames, formatDateTime } from '../utils/format';
import PageHeader from '../components/PageHeader';
import AdminTabs from '../components/AdminTabs';
import StatusBadge from '../components/StatusBadge';
import Avatar from '../components/Avatar';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';

const FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'OPEN', label: 'Open' },
  { id: 'ANSWERED', label: 'Answered' },
  { id: 'CLOSED', label: 'Closed' },
];

export default function AdminSupportPage() {
  const { data, replySupportMessage, closeSupportMessage, showToast } = useApp();
  const [filter, setFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyError, setReplyError] = useState('');

  const messages = data.supportMessages
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const counts = {
    ALL: messages.length,
    OPEN: messages.filter((item) => item.status === 'OPEN').length,
    ANSWERED: messages.filter((item) => item.status === 'ANSWERED').length,
    CLOSED: messages.filter((item) => item.status === 'CLOSED').length,
  };

  const visible = messages.filter((item) => filter === 'ALL' || item.status === filter);
  const selected = messages.find((item) => item.id === selectedId) || null;
  const sender = selected ? getUserById(data, selected.userId) : null;
  const replier = selected?.repliedBy ? getUserById(data, selected.repliedBy) : null;

  const openMessage = (item) => {
    setSelectedId(item.id);
    setReplyText(item.adminReply || '');
    setReplyError('');
  };

  const handleReplySubmit = (event) => {
    event.preventDefault();
    if (!selected) return;
    setReplyError('');
    const result = replySupportMessage(selected.id, replyText);
    if (!result.ok) {
      setReplyError(result.error);
      return;
    }
    showToast(`Reply sent to ${sender?.firstName || 'the user'}. The request is now answered.`);
    setSelectedId(null);
  };

  const handleCloseRequest = () => {
    if (!selected) return;
    const result = closeSupportMessage(selected.id);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    showToast('Support request marked as closed.');
    setSelectedId(null);
  };

  return (
    <div className="container page-section admin-page">
      <PageHeader
        title="Support messages"
        description="Read support requests from registered users and reply to them. Replies appear on the user's Contact support page. Support messages are separate from formal reports."
      />
      <AdminTabs />

      <div className="pill-row" role="group" aria-label="Filter support messages by status">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={classNames('pill-btn', filter === item.id && 'active')}
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
          >
            {item.label} <span className="pill-count">{counts[item.id]}</span>
          </button>
        ))}
      </div>

      {visible.length > 0 ? (
        <div className="report-list">
          {visible.map((item) => {
            const user = getUserById(data, item.userId);
            return (
              <article key={item.id} className="card report-row">
                <span className="report-row-icon report-row-icon-soft">
                  <LifeBuoy size={17} />
                </span>
                <div className="report-row-main">
                  <div className="report-row-head">
                    <h3>{item.subject}</h3>
                    <StatusBadge value={item.status} />
                  </div>
                  <p className="report-row-meta">
                    {user?.firstName || 'User'} ({user?.email || 'no email'}) · {item.category} ·
                    Sent {formatDateTime(item.createdAt)}
                  </p>
                  <p className="report-row-excerpt">{item.message}</p>
                </div>
                <div className="report-row-action">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => openMessage(item)}
                  >
                    {item.status === 'OPEN' ? 'Open request' : 'View request'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <EmptyState
            icon={LifeBuoy}
            title="No support messages in this view"
            description="Try another status filter to see the other requests."
            action={
              <button type="button" className="btn btn-secondary" onClick={() => setFilter('ALL')}>
                Show all messages
              </button>
            }
            compact
          />
        </div>
      )}

      {selected && (
        <Modal
          title={selected.subject}
          onClose={() => setSelectedId(null)}
          size="md"
          footer={
            selected.status === 'CLOSED' ? (
              <button type="button" className="btn btn-secondary" onClick={() => setSelectedId(null)}>
                Close
              </button>
            ) : (
              <>
                <button type="button" className="btn btn-secondary" onClick={() => setSelectedId(null)}>
                  Cancel
                </button>
                {selected.status === 'ANSWERED' && (
                  <button type="button" className="btn btn-secondary" onClick={handleCloseRequest}>
                    Mark as closed
                  </button>
                )}
                <button type="submit" form="support-reply-form" className="btn btn-primary">
                  <Send size={15} /> {selected.adminReply ? 'Update reply' : 'Send reply'}
                </button>
              </>
            )
          }
        >
          <div className="support-detail-meta">
            <div className="support-detail-user">
              <Avatar firstName={sender?.firstName} size="sm" />
              <div>
                <strong>
                  {sender?.firstName || 'User'}
                  {sender && sender.status !== 'ACTIVE' ? ` · ${sender.status.toLowerCase()}` : ''}
                </strong>
                <span>{sender?.email || 'No email on file'}</span>
              </div>
            </div>
            <div className="support-detail-tags">
              <StatusBadge value={selected.status} />
              <span className="badge badge-gray">{selected.category}</span>
            </div>
          </div>

          <p className="support-meta">Sent {formatDateTime(selected.createdAt)}</p>

          <div className="support-question">
            <p>{selected.message}</p>
          </div>

          {selected.adminReply && (
            <div className="support-reply">
              <div className="support-reply-head">
                <MessageSquare size={15} aria-hidden="true" />
                <strong>Reply from {replier?.firstName || 'EMFBAI administration'}</strong>
                <span>{selected.repliedAt ? formatDateTime(selected.repliedAt) : ''}</span>
              </div>
              <p>{selected.adminReply}</p>
            </div>
          )}

          {selected.status !== 'CLOSED' ? (
            <form id="support-reply-form" className="form" onSubmit={handleReplySubmit} noValidate>
              <div className="form-group">
                <label htmlFor="support-reply">
                  {selected.adminReply ? 'Update the reply' : `Reply to ${sender?.firstName || 'user'}`}
                </label>
                <textarea
                  id="support-reply"
                  className="textarea"
                  rows={4}
                  maxLength={1500}
                  placeholder="Write a helpful reply. It will appear under the user's “Your requests”."
                  value={replyText}
                  onChange={(event) => {
                    setReplyText(event.target.value);
                    setReplyError('');
                  }}
                />
                {replyError && (
                  <p className="field-error" role="alert">
                    {replyError}
                  </p>
                )}
              </div>
              <p className="form-hint">
                Sending a reply marks the request as Answered. Use “Mark as closed” afterwards when
                the issue is fully resolved. Closed requests cannot be edited.
              </p>
            </form>
          ) : (
            <p className="form-hint">
              This request is closed. The user can still read the reply on their Contact support
              page.
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}
