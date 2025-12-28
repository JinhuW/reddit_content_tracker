import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Bell, ListChecks, FlaskConical } from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/matches', icon: Bell, label: 'Matches' },
  { to: '/rules', icon: ListChecks, label: 'Rules' },
  { to: '/test', icon: FlaskConical, label: 'Test Prompt' },
];

export default function Sidebar() {
  return (
    <aside className="w-64 bg-gray-900 text-white flex flex-col">
      <div className="p-4 border-b border-gray-800">
        <h1 className="text-xl font-bold text-orange-500">Reddit Alert</h1>
        <p className="text-xs text-gray-400 mt-1">Monitor & Notify</p>
      </div>

      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navItems.map(({ to, icon: Icon, label }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-orange-500 text-white'
                      : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  }`
                }
              >
                <Icon size={20} />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="p-4 border-t border-gray-800 text-xs text-gray-500">
        <p>Reddit Alert Service v1.0</p>
      </div>
    </aside>
  );
}
