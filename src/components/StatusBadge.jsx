import { classNames } from '../utils/format';

// Central label and colour mapping for the statuses still used by the app.
const STATUS = {
  ACTIVE: ['For sale', 'green'],
  SOLD: ['Sold', 'neutral'],
  UNAVAILABLE: ['Unavailable', 'gray'],
  PENDING: ['Pending', 'amber'],
  ACCEPTED: ['Accepted', 'green'],
  REJECTED: ['Rejected', 'red'],
  APPROVED: ['Approved', 'green'],
  BUYER: ['Buyer', 'gray'],
  SELLER: ['Seller', 'neutral'],
  ADMIN: ['Administrator', 'dark'],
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
