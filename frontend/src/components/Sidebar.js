import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, FolderKanban, Bug, FileCheck, Users, BookOpen, Network } from 'lucide-react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/projects', label: 'Projects', icon: FolderKanban },
  { path: '/mindmap', label: 'Mind Map', icon: Network },
  { path: '/team', label: 'Team', icon: Users },
  { path: '/guide', label: 'Guide', icon: BookOpen },
];

export const Sidebar = () => {
  const location = useLocation();

  return (
    <div className="w-64 bg-[#151921] border-r border-[#2A2F3A] flex flex-col" data-testid="sidebar">
      <div className="p-6 border-b border-[#2A2F3A]">
        <h1 className="text-2xl font-bold text-gradient" data-testid="app-logo">ProjectTrack</h1>
        <p className="text-xs text-[#94A3B8] mt-1">Project Management</p>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              data-testid={`nav-${item.label.toLowerCase()}`}
              className={`sidebar-nav flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium ${
                isActive ? 'active' : 'text-[#94A3B8]'
              }`}
            >
              <Icon size={18} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default Sidebar;