import { NavLink } from 'react-router-dom';
import {
  ClipboardList,
  Flag,
  LayoutDashboard,
  LifeBuoy,
  Package,
  Tag,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const TABS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/seller-applications', label: 'Seller applications', icon: ClipboardList, countKey: 'pendingApplications' },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/items', label: 'Items', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: Tag },
  { to: '/admin/reports', label: 'Reports', icon: Flag, countKey: 'openReports' },
  { to: '/admin/support', label: 'Support', icon: LifeBuoy, countKey: 'openSupport' },
];

export default function AdminTabs() {
  const { data } = useApp();

  const counts = {
    pendingApplications: data.sellerApplications.filter((item) => item.status === 'PENDING').length,
    openReports: data.reports.filter((item) => item.status === 'OPEN').length,
    openSupport: data.supportMessages.filter((item) => item.status === 'OPEN').length,
  };

  return (
    <nav className="admin-tabs" aria-label="Administration sections">
      {TABS.map(({ to, label, icon: Icon, end, countKey }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `admin-tab${isActive ? ' active' : ''}`}
        >
          <Icon size={16} />
          <span>{label}</span>
          {countKey && counts[countKey] > 0 && (
            <span className="admin-tab-count">{counts[countKey]}</span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
