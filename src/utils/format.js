// Small formatting helpers shared by components and pages.

export function classNames(...values) {
  return values.filter(Boolean).join(' ');
}

/** Price label for a item, taking the pricing mode into account. */
export function formatPrice(item) {
  if (!item) return '';
  if (item.priceType === 'QUOTE' || item.price == null) {
    return 'Quote on request';
  }
  const amount = formatMoney(item.price);
  return item.priceType === 'HOURLY' ? `${amount} / hour` : amount;
}

export function formatMoney(amount) {
  return `$${Number(amount).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

export function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Compact relative time for message lists. Falls back to a date after a week. */
export function timeAgo(iso) {
  if (!iso) return '—';
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} d ago`;
  return formatDate(iso);
}

export function getInitials(firstName = '', lastName = '') {
  const initials = `${firstName.charAt(0)}${lastName ? lastName.charAt(0) : ''}`.toUpperCase();
  return initials || '?';
}

export function toSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ---------------------------------------------------------------------------
// Form validation helpers
// ---------------------------------------------------------------------------
export const PASSWORD_HINT = 'At least 8 characters, including a letter and a number.';

export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((value || '').trim());
}

export function isAcceptablePassword(value) {
  return (
    typeof value === 'string' && value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value)
  );
}

/**
 * Reads `state.from` (set by ProtectedRoute or restricted-action redirects) and
 * returns a safe internal path to send the user back to after login/register.
 */
export function getRedirectPath(state) {
  const from = state?.from;
  const path = from ? `${from.pathname || ''}${from.search || ''}` : '';
  if (!path || !path.startsWith('/') || path.startsWith('/login') || path.startsWith('/register')) {
    return null;
  }
  return path;
}
