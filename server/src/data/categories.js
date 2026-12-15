export const categories = [
  { id: 'cat-literature', name: 'Literature', slug: 'literature', appliesTo: 'OBJECT' },
  { id: 'cat-technology', name: 'Technology', slug: 'technology', appliesTo: 'OBJECT' },
  { id: 'cat-services', name: 'Services', slug: 'services', appliesTo: 'SERVICE' },
  { id: 'cat-furniture', name: 'Furniture', slug: 'furniture', appliesTo: 'OBJECT' },
  { id: 'cat-others', name: 'Others', slug: 'others', appliesTo: 'BOTH' },
];

export const CATEGORY_IDS = categories.map((category) => category.id);
