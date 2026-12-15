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

export const ITEM_TYPES = {
  OBJECT: 'Object',
  SERVICE: 'Service',
};

export const ROLE_LABELS = {
  BUYER: 'Buyer',
  SELLER: 'Seller',
  ADMIN: 'Administrator',
};
