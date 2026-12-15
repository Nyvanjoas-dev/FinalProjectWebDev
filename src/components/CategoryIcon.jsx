import { BookOpen, Briefcase, Laptop, Layers, Package, Sofa } from 'lucide-react';

// Icons for the five static categories.
const ICONS = {
  'cat-literature': BookOpen,
  'cat-technology': Laptop,
  'cat-services': Briefcase,
  'cat-furniture': Sofa,
  'cat-others': Layers,
};

export default function CategoryIcon({ categoryId, appliesTo, size = 20, className }) {
  const fallback = appliesTo === 'SERVICE' ? Briefcase : appliesTo === 'BOTH' ? Layers : Package;
  const Icon = ICONS[categoryId] || fallback;
  return <Icon size={size} strokeWidth={1.8} className={className} aria-hidden="true" />;
}
