import { NavLink } from 'react-router-dom';
import { ClipboardList, Package, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';

const TABS = [
  {
    to: '/admin/seller-applications',
    label: 'Seller applications',
    icon: ClipboardList,
    countKey: 'pendingApplications',
  },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/items', label: 'Items', icon: Package },
];

export default function AdminTabs() {
  const { data } = useApp();
  const pendingApplications = data.sellerApplications.filter(
    (item) => item.status === 'PENDING',
  ).length;

  return (
    <nav className="admin-tabs" aria-label="Administration sections">
      {TABS.map(({ to, label, icon: Icon, countKey }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) => `admin-tab${isActive ? ' active' : ''}`}
        >
          <Icon size={16} />
          <span>{label}</span>
          {countKey && pendingApplications > 0 && (
            <span className="admin-tab-count">{pendingApplications}</span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
