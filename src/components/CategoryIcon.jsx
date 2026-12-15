import { BookOpen, Briefcase, Laptop, Layers, Package, Sofa } from 'lucide-react';

// Default icons for the five seeded categories. Administrators can create new
// categories, so unknown slugs fall back to a generic icon for their type.
const ICONS = {
  literature: BookOpen,
  technology: Laptop,
  services: Briefcase,
  furniture: Sofa,
  others: Layers,
};

export default function CategoryIcon({ slug, appliesTo, size = 20, className }) {
  const fallback = appliesTo === 'SERVICE' ? Briefcase : appliesTo === 'BOTH' ? Layers : Package;
  const Icon = ICONS[slug] || fallback;
  return <Icon size={size} strokeWidth={1.8} className={className} aria-hidden="true" />;
}
