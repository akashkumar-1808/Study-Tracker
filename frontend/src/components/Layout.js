import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Database, LogOut, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';

const Layout = ({ children, onOpenAI }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/habits', label: 'Habits', icon: Database },
  ];

  return (
    <div className="min-h-screen bg-white flex">
      <aside className="w-64 border-r border-zinc-200 flex flex-col">
        <div className="p-6 border-b border-zinc-200">
          <h1 className="font-mono text-2xl font-bold text-zinc-900">StudyTracker</h1>
          <p className="font-sans text-xs text-zinc-500 mt-1">Progress made simple</p>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                data-testid={`nav-${item.label.toLowerCase()}`}
                className={`flex items-center gap-3 px-4 py-2 rounded-md transition-colors ${
                  isActive
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={1.5} />
                <span className="font-sans text-sm font-medium">{item.label}</span>
              </Link>
            );
          })}
          <button
            onClick={onOpenAI}
            data-testid="nav-ai-assistant"
            className="w-full flex items-center gap-3 px-4 py-2 rounded-md transition-colors text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <Sparkles className="w-5 h-5" strokeWidth={1.5} />
            <span className="font-sans text-sm font-medium">AI Assistant</span>
          </button>
        </nav>

        <div className="p-4 border-t border-zinc-200">
          <Button
            onClick={handleLogout}
            data-testid="logout-button"
            variant="ghost"
            className="w-full justify-start text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <LogOut className="w-5 h-5 mr-3" strokeWidth={1.5} />
            Logout
          </Button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
};

export default Layout;