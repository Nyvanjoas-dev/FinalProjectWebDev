// Shared, non-visual constants used across the application.

export const CITIES = [
  'Beirut',
  'Tripoli',
  'Jounieh',
  'Byblos',
  'Batroun',
  'Zahle',
  'Saida',
  'Tyre',
];

export const SUPPORT_CATEGORIES = [
  'Account problem',
  'Buyer complaint',
  'Seller complaint',
  'Fraud or suspicious behavior',
  'Technical problem',
  'Other',
];

export const ITEM_REPORT_REASONS = [
  'Prohibited item or service',
  'Misleading description',
  'Fraud or scam',
  'Offensive content',
  'Spam',
  'Other',
];

export const USER_REPORT_REASONS = [
  'Fraud or scam',
  'Harassment or abusive behavior',
  'Fake profile',
  'Suspicious behavior',
  'No-show after agreement',
  'Spam',
  'Other',
];

// Shared password for the test accounts.
export const TEST_PASSWORD = 'emfbai123';

export const TEST_ACCOUNTS = [
  {
    label: 'Buyer',
    name: 'Sara Aoun',
    email: 'sara@emfbai.test',
    description: 'Browse, message sellers, negotiate offers and leave reviews.',
  },
  {
    label: 'Buyer · seller application pending',
    name: 'Maya Chidiac',
    email: 'maya@emfbai.test',
    description: 'See how a pending seller application looks.',
  },
  {
    label: 'Seller',
    name: 'Karim Mansour',
    email: 'karim@emfbai.test',
    description: 'Manage items, offers, exchanges and reviews.',
  },
  {
    label: 'Administrator',
    name: 'Nadia Haddad',
    email: 'admin@emfbai.test',
    description: 'Review applications, users, items, reports and support.',
  },
];

export const ITEM_TYPES = {
  OBJECT: 'Object',
  SERVICE: 'Service',
};

export const ROLE_LABELS = {
  BUYER: 'Buyer',
  SELLER: 'Seller',
  ADMIN: 'Administrator',
};
