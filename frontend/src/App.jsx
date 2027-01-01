import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';
import Auth from './components/Auth.jsx';
import PublicHome from './components/PublicHome';
import Profile from './components/Profile';
import Teams from './components/Team';
import TeamDetails from './components/TeamDetails';
import AdminDashboard from './components/AdminDashboard';
import OrganisationDashboard from './components/OrganisationDashboard';
import { User, ShieldCheck, Users, Shield, Award, Building2, LogIn, Menu, LogOut } from 'lucide-react';
import { recordVisit } from './services/api';

export default function App() {
  const [user, setUser] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);       // desktop expanded/collapsed
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);  // mobile drawer
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const profile = localStorage.getItem('profile');
    if (profile) setUser(JSON.parse(profile));

    // Count unique site visit once per browser session
    if (!sessionStorage.getItem('collabai_visited')) {
      sessionStorage.setItem('collabai_visited', '1');
      recordVisit().catch(() => {});
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('profile');
    setUser(null);
    setMobileMenuOpen(false);
    navigate('/');
  };

  const toggleSidebar = () => {
    if (window.innerWidth < 1024) setMobileMenuOpen(prev => !prev);
    else setSidebarOpen(prev => !prev);
  };

  const searchTab = new URLSearchParams(location.search).get('tab');

  const navItems = !user
    ? [
        { to: '/?tab=teams', label: 'Teams', icon: Users, active: location.pathname === '/' && (searchTab || 'teams') === 'teams' },
        { to: '/?tab=events', label: 'Events', icon: Award, active: location.pathname === '/' && searchTab === 'events' },
        { to: '/login', label: 'Login', icon: LogIn, active: location.pathname === '/login' }
      ]
    : user.role === 'admin'
    ? [
        { to: '/?tab=overview', label: 'Dashboard', icon: ShieldCheck, active: location.pathname === '/' && (searchTab || 'overview') === 'overview' },
        { to: '/?tab=teams', label: 'Teams', icon: Users, active: location.pathname === '/' && searchTab === 'teams' },
        { to: '/?tab=organisations', label: 'Organisations', icon: Building2, active: location.pathname === '/' && searchTab === 'organisations' },
        { to: '/?tab=events', label: 'Events', icon: Award, active: location.pathname === '/' && searchTab === 'events' },
        { to: '/profile', label: user.name || 'Profile', icon: User, active: location.pathname === '/profile' }
      ]
    : user.role === 'organisation'
    ? [
        { to: '/', label: 'Events Portal', icon: Building2, active: location.pathname === '/' },
        { to: '/profile', label: user.name || 'Profile', icon: User, active: location.pathname === '/profile' }
      ]
    : [
        { to: '/?tab=my-teams', label: 'My Teams', icon: Shield, active: (location.pathname === '/' && (searchTab || 'my-teams') === 'my-teams') || location.pathname.startsWith('/teams/') },
        { to: '/?tab=discover-teams', label: 'Discover Teams', icon: Users, active: location.pathname === '/' && searchTab === 'discover-teams' },
        { to: '/?tab=events', label: 'Events', icon: Award, active: location.pathname === '/' && searchTab === 'events' },
        { to: '/profile', label: user.name || 'Profile', icon: User, active: location.pathname === '/profile' }
      ];

  const roleBadgeCls = !user ? '' : user.role === 'admin'
    ? 'bg-indigo-950 text-indigo-300 border-indigo-700/80'
    : user.role === 'organisation'
    ? 'bg-emerald-950 text-emerald-300 border-emerald-700/80'
    : 'bg-blue-950 text-blue-300 border-blue-700/80';

  const activeCls = !user
    ? 'bg-gradient-to-r from-blue-600/25 to-indigo-600/20 text-blue-300 border-blue-500/40'
    : user.role === 'admin'
    ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/40'
    : user.role === 'organisation'
    ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40'
    : 'bg-blue-600/20 text-blue-300 border-blue-500/40';

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-100 flex flex-col">
      {/* Top Bar */}
      <nav className="flex justify-between items-center bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 sm:px-6 h-16 sticky top-0 z-40 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={toggleSidebar}
            aria-label="Toggle navigation"
            title="Toggle navigation"
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <Menu size={20} />
          </button>
          <Link to="/" className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center shrink-0">
            <span>Collab</span><span className="text-blue-500">AI</span>
          </Link>
          {user && (
            <span className={`hidden sm:inline-flex text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider border ${roleBadgeCls}`}>
              {user.role || 'student'}
            </span>
          )}
        </div>

        {user ? (
          <button
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold py-2 px-3.5 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <LogOut size={14} /> Logout
          </button>
        ) : (
          location.pathname !== '/login' && (
            <Link
              to="/login"
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold py-2 px-4 rounded-xl transition-all flex items-center gap-1.5 shadow-lg shadow-blue-600/25"
            >
              <LogIn size={14} /> Login
            </Link>
          )
        )}
      </nav>

      <div className="flex flex-1 min-h-0 relative">
        {/* Mobile Overlay Backdrop */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 top-16 bg-slate-950/70 backdrop-blur-xs z-30 lg:hidden"
          />
        )}

        {/* Left Collapsible Navigation Pane */}
        <aside
          className={`bg-slate-900/95 border-r border-slate-800 shrink-0 flex flex-col justify-between transition-all duration-200 z-30
            fixed top-16 bottom-0 left-0 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)]
            ${mobileMenuOpen ? 'translate-x-0 w-60' : '-translate-x-full lg:translate-x-0'}
            ${sidebarOpen ? 'lg:w-60' : 'lg:w-16'}
          `}
        >
          <div className="p-3 space-y-1.5">
            {navItems.map(({ to, label, icon: Icon, active }) => (
              <Link
                key={to}
                to={to}
                title={label}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                  active
                    ? activeCls
                    : 'border-transparent text-slate-400 hover:text-slate-100 hover:bg-slate-800/70'
                } ${!sidebarOpen ? 'lg:justify-center lg:px-0' : ''}`}
              >
                <Icon size={18} className="shrink-0" />
                <span className={`truncate ${!sidebarOpen ? 'lg:hidden' : ''}`}>{label}</span>
              </Link>
            ))}
          </div>

          {sidebarOpen && (
            <div className="p-4 border-t border-slate-800/80 text-[11px] text-slate-500 hidden lg:block truncate">
              {user ? user.email : 'Sign in to join teams & events'}
            </div>
          )}
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 p-4 sm:p-6">
          <Routes>
            {!user ? (
              <>
                <Route path="/" element={<PublicHome />} />
                <Route path="/login" element={<Auth setUser={setUser} />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </>
            ) : user.role === 'admin' ? (
              <>
                <Route path="/" element={<AdminDashboard currentUser={user} />} />
                <Route path="/profile" element={<Profile user={user} setUser={setUser} />} />
                <Route path="*" element={<Navigate to="/" />} />
              </>
            ) : user.role === 'organisation' ? (
              <>
                <Route path="/" element={<OrganisationDashboard currentUser={user} />} />
                <Route path="/profile" element={<Profile user={user} setUser={setUser} />} />
                <Route path="*" element={<Navigate to="/" />} />
              </>
            ) : (
              <>
                <Route path="/" element={<Teams user={user} />} />
                <Route path="/teams/:id" element={<TeamDetails user={user} />} />
                <Route path="/profile" element={<Profile user={user} setUser={setUser} />} />
                <Route path="*" element={<Navigate to="/" />} />
              </>
            )}
          </Routes>
        </main>
      </div>
    </div>
  );
}
