import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  getCategory,
  getConversationPartner,
  getConversationPreview,
  getUserConversations,
} from '../utils/marketplace';
import { classNames, timeAgo } from '../utils/format';
import ItemImagePlaceholder from './ItemImagePlaceholder';

/** Reusable list of the current user's conversations, newest activity first. */
export default function ConversationList({ activeId = null, limit = null }) {
  const { data, currentUser } = useApp();
  if (!currentUser) return null;

  let conversations = getUserConversations(data, currentUser.id);
  if (limit) conversations = conversations.slice(0, limit);

  if (conversations.length === 0) {
    return <p className="conversation-list-empty">No conversations yet.</p>;
  }

  return (
    <ul className="conversation-list">
      {conversations.map((conversation) => {
        const item = data.items.find((item) => item.id === conversation.itemId);
        const category = item ? getCategory(data, item.categoryId) : null;
        const partner = getConversationPartner(data, conversation, currentUser.id);
        const preview = getConversationPreview(data, conversation, currentUser.id);
        const unread = data.messages.filter(
          (message) =>
            message.conversationId === conversation.id &&
            message.senderId !== currentUser.id &&
            !message.readBy.includes(currentUser.id),
        ).length;

        return (
          <li key={conversation.id}>
            <Link
              to={`/messages/${conversation.id}`}
              className={classNames('conversation-item', activeId === conversation.id && 'active')}
            >
              <span className="conversation-thumb">
                {item ? (
                  <ItemImagePlaceholder
                    slug={category?.slug}
                    appliesTo={item.type}
                    variant="thumb"
                  />
                ) : (
                  <span className="img-placeholder img-placeholder-thumb" />
                )}
              </span>
              <span className="conversation-item-body">
                <span className="conversation-item-top">
                  <span className="conversation-item-name">{partner?.firstName || 'User'}</span>
                  <span className="conversation-item-time">{timeAgo(preview.at)}</span>
                </span>
                <span className="conversation-item-item">
                  {item ? item.title : 'Item removed'}
                </span>
                <span className="conversation-item-bottom">
                  <span className="conversation-item-preview">{preview.text}</span>
                  {unread > 0 && (
                    <span className="unread-dot" aria-label={`${unread} unread messages`}>
                      {unread}
                    </span>
                  )}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
