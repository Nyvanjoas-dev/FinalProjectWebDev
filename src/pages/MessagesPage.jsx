import { Link } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getUserConversations } from '../utils/marketplace';
import ConversationList from '../components/ConversationList';
import EmptyState from '../components/EmptyState';

export default function MessagesPage() {
  const { data, currentUser } = useApp();
  const conversations = getUserConversations(data, currentUser.id);

  return (
    <div className="container page-section">
      <div className="messages-layout messages-layout-list">
        <aside className="card conversations-panel">
          <div className="conversations-head">
            <h1>Messages</h1>
            <p>
              {conversations.length} {conversations.length === 1 ? 'conversation' : 'conversations'}
            </p>
          </div>
          {conversations.length > 0 ? (
            <ConversationList />
          ) : (
            <EmptyState
              icon={MessageSquare}
              title="No conversations yet"
              description="Contact a seller from any item to start a conversation."
              action={
                <Link to="/explore" className="btn btn-primary btn-sm">
                  Explore items
                </Link>
              }
              compact
            />
          )}
        </aside>

        <section className="card conversation-placeholder">
          <span className="conversation-placeholder-icon">
            <MessageSquare size={26} />
          </span>
          <h2>Select a conversation</h2>
          <p>
            Choose a conversation from the list to read messages, respond to offers and manage your
            exchanges. Conversations are linked to the item they are about.
          </p>
        </section>
      </div>
    </div>
  );
}
