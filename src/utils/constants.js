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

export const CATEGORIES = [
  { id: 'cat-literature', name: 'Literature', appliesTo: 'OBJECT' },
  { id: 'cat-technology', name: 'Technology', appliesTo: 'OBJECT' },
  { id: 'cat-services', name: 'Services', appliesTo: 'SERVICE' },
  { id: 'cat-furniture', name: 'Furniture', appliesTo: 'OBJECT' },
  { id: 'cat-others', name: 'Others', appliesTo: 'BOTH' },
];

// Shared password for the test accounts.
export const TEST_PASSWORD = 'emfbai123';

export const TEST_ACCOUNTS = [
  {
    label: 'Buyer',
    name: 'Sara Aoun',
    email: 'sara@emfbai.test',
    description: 'Browse items, message sellers and send simple offers.',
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
    description: 'Manage items, conversations and buyer offers.',
  },
  {
    label: 'Administrator',
    name: 'Nadia Haddad',
    email: 'admin@emfbai.test',
    description: 'Review seller applications, users and items.',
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
