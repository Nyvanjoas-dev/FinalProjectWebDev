import { classNames } from '../utils/format';

// Central label + colour mapping for every status used in the app.
const STATUS = {
  // Items
  ACTIVE: ['For sale', 'green'],
  SOLD: ['Sold', 'neutral'],
  UNAVAILABLE: ['Unavailable', 'gray'],
  // Offers, seller applications, reset requests
  PENDING: ['Pending', 'amber'],
  ACCEPTED: ['Accepted', 'green'],
  REJECTED: ['Rejected', 'red'],
  COUNTERED: ['Countered', 'gray'],
  APPROVED: ['Approved', 'green'],
  // Transactions
  AGREED: ['Exchange in progress', 'neutral'],
  COMPLETED: ['Completed', 'green'],
  DISPUTED: ['Reported', 'red'],
  // Account statuses
  SUSPENDED: ['Suspended', 'amber'],
  BANNED: ['Banned', 'red'],
  // Roles
  BUYER: ['Buyer', 'gray'],
  SELLER: ['Seller', 'neutral'],
  ADMIN: ['Administrator', 'dark'],
  // Reports and support
  OPEN: ['Open', 'amber'],
  RESOLVED: ['Resolved', 'green'],
  DISMISSED: ['Dismissed', 'gray'],
  ANSWERED: ['Answered', 'neutral'],
  CLOSED: ['Closed', 'gray'],
  // Password reset requests
  LINK_SENT: ['Link sent', 'neutral'],
  // Object condition
  NEW: ['New', 'green'],
  USED: ['Used', 'gray'],
};

export default function StatusBadge({ value, label, tone, className }) {
  const [defaultLabel, defaultTone] = STATUS[value] || [value, 'gray'];
  return (
    <span className={classNames('badge', `badge-${tone || defaultTone}`, className)}>
      {label || defaultLabel}
    </span>
  );
}
