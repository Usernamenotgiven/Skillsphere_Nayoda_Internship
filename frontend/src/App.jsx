import React, { useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, Navigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import io from 'socket.io-client';
import { logoutUser } from './store/authSlice.js';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import VerifyEmail from './pages/VerifyEmail.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import ProfileSettings from './pages/ProfileSettings.jsx';
import GigMarketplace from './pages/GigMarketplace.jsx';
import CreateGig from './pages/CreateGig.jsx';
import GigDetails from './pages/GigDetails.jsx';
import Chat from './pages/Chat.jsx';
import ReviewsPage from './pages/ReviewsPage.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import NotificationDropdown from './components/NotificationDropdown.jsx';

import { 
  Briefcase, 
  Users, 
  User, 
  Settings, 
  Bell, 
  DollarSign, 
  MessageSquare, 
  CheckCircle,
  LogOut,
  LayoutDashboard,
  Star,
  ShieldCheck
} from 'lucide-react';

function DashboardLayout({ children, socket }) {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path) => {
    if (path === '/') {
      return location.pathname === '/' || location.pathname === '/dashboard';
    }
    return location.pathname.startsWith(path);
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout');
      dispatch(logoutUser());
      navigate('/login');
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  return (
    <div className="h-screen bg-slate-950 text-slate-100 flex flex-col font-sans relative overflow-hidden">
      {/* Background Ambient Glow Elements */}
      <div className="absolute top-[-100px] left-[10%] w-[300px] h-[300px] bg-violet-600/10 rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="absolute top-[20%] right-[10%] w-[350px] h-[350px] bg-blue-600/10 rounded-full blur-[140px] pointer-events-none z-0" />
      <div className="absolute bottom-[10%] left-[20%] w-[400px] h-[400px] bg-purple-600/5 rounded-full blur-[160px] pointer-events-none z-0" />
      <div className="absolute bottom-[-100px] right-[15%] w-[300px] h-[300px] bg-rose-600/5 rounded-full blur-[120px] pointer-events-none z-0" />

      {/* Top Header */}
      <header className="border-b border-slate-900 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/25 border border-violet-400/20">
              <span className="font-extrabold text-xl tracking-wider text-white">S</span>
            </div>
            <div>
              <h1 className="font-extrabold text-xl tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-pink-400 to-blue-400">
                SKILLSPHERE
              </h1>
              <p className="text-[10px] text-slate-500 tracking-widest uppercase font-bold">
                Hyperlocal Freelance Ecosystem
              </p>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-4">
            <NotificationDropdown socket={socket} />

            <div className="flex items-center gap-3 border-l border-slate-850 pl-4">
              <div className="h-9 w-9 rounded-full bg-gradient-to-br from-violet-500 via-pink-500 to-blue-500 p-0.5 relative">
                <div className="h-full w-full rounded-full bg-slate-900 flex items-center justify-center">
                  <User className="h-4 w-4 text-violet-400" />
                </div>
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-slate-950 animate-pulse" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-200">{user?.name || 'User Profile'}</p>
                <p className="text-[10px] text-slate-500 capitalize font-bold">{user?.role || 'Guest'}</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Workspace */}
      <div className="flex-1 flex flex-col md:flex-row relative z-10 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-full md:w-64 h-full overflow-y-auto border-r border-slate-900 bg-slate-950/20 p-6 flex flex-col gap-8 justify-between shrink-0">
          <div className="flex flex-col gap-2">
            <p className="text-[10px] text-slate-550 uppercase tracking-widest font-bold px-3">
              Navigation
            </p>
            <nav className="flex flex-col gap-1.5">
              <Link 
                to="/" 
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm transition-all border-l-2 ${
                  isActive('/') 
                    ? 'bg-violet-600/10 border-violet-500 text-violet-400 font-bold shadow-sm shadow-violet-500/5' 
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                }`}
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>
              <Link 
                to="/gigs" 
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm transition-all border-l-2 ${
                  isActive('/gigs') 
                    ? 'bg-violet-600/10 border-violet-500 text-violet-400 font-bold shadow-sm shadow-violet-500/5' 
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                }`}
              >
                <Briefcase className="h-4 w-4" />
                <span>Gig Marketplace</span>
              </Link>
              <Link 
                to="/profile/settings" 
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm transition-all border-l-2 ${
                  isActive('/profile/settings') 
                    ? 'bg-violet-600/10 border-violet-500 text-violet-400 font-bold shadow-sm shadow-violet-500/5' 
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                }`}
              >
                <Settings className="h-4 w-4" />
                <span>Profile Settings</span>
              </Link>
              <Link 
                to="/messages" 
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm transition-all border-l-2 ${
                  isActive('/messages') 
                    ? 'bg-violet-600/10 border-violet-500 text-violet-400 font-bold shadow-sm shadow-violet-500/5' 
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                }`}
              >
                <MessageSquare className="h-4 w-4" />
                <span>Messages</span>
              </Link>
              <Link 
                to="/reviews" 
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm transition-all border-l-2 ${
                  isActive('/reviews') 
                    ? 'bg-violet-600/10 border-violet-500 text-violet-400 font-bold shadow-sm shadow-violet-500/5' 
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                }`}
              >
                <Star className="h-4 w-4" />
                <span>Reputation Reviews</span>
              </Link>
              {user?.role === 'admin' && (
                <Link 
                  to="/admin" 
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm transition-all border-l-2 ${
                    isActive('/admin') 
                      ? 'bg-violet-600/10 border-violet-500 text-violet-400 font-bold shadow-sm shadow-violet-500/5' 
                      : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4 text-violet-400" />
                  <span>Admin Panel</span>
                </Link>
              )}
            </nav>
          </div>

          <div className="flex flex-col gap-2 mt-auto">
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/10 font-medium text-sm transition-all text-left w-full"
            >
              <LogOut className="h-4 w-4" />
              <span>Log Out</span>
            </button>
          </div>
        </aside>

        {/* Dashboard Feed */}
        <main className="flex-grow h-full overflow-y-auto flex flex-col min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}

function MainFeed() {
  const { user } = useSelector((state) => state.auth);

  const stats = {
    freelancer: [
      { label: 'Active Proposals', value: '12', icon: Briefcase, color: 'from-blue-500 to-indigo-500' },
      { label: 'Monthly Earnings', value: '$4,850', icon: DollarSign, color: 'from-emerald-500 to-teal-500' },
      { label: 'Job Success Rate', value: '98%', icon: CheckCircle, color: 'from-violet-500 to-purple-500' },
    ],
    client: [
      { label: 'Active Projects', value: '3', icon: Briefcase, color: 'from-violet-500 to-indigo-500' },
      { label: 'Total Budget Managed', value: '$12,400', icon: DollarSign, color: 'from-emerald-500 to-teal-500' },
      { label: 'Freelancers Hired', value: '8', icon: Users, color: 'from-amber-500 to-orange-500' },
    ],
  };

  const currentStats = stats[user?.role] || stats.freelancer;

  return (
    <div className="p-6 md:p-8 flex flex-col gap-8 max-w-7xl mx-auto w-full">
      {/* Alert */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-900/40 to-blue-900/20 border border-violet-800/30 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="absolute top-0 right-0 h-32 w-32 bg-violet-600/10 rounded-full blur-3xl" />
        
        <div className="flex flex-col gap-2 z-10">
          <h2 className="text-xl md:text-2xl font-bold text-white">
            Welcome back, {user?.name}!
          </h2>
          <p className="text-slate-300 text-sm max-w-xl">
            You are successfully authenticated under a verified <span className="text-violet-400 font-bold capitalize">{user?.role}</span> account. 
            All endpoints are functional and protected using role-based middlewares.
          </p>
        </div>

        <div className="flex gap-3 z-10 shrink-0">
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-semibold border border-emerald-500/20">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
            Live Session
          </span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {currentStats.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div key={idx} className="relative overflow-hidden rounded-xl bg-slate-900/60 border border-slate-800/80 p-6 flex items-center justify-between hover:border-slate-700/60 transition-all duration-300 group">
              <div className="flex flex-col gap-1">
                <p className="text-xs text-slate-400 font-medium tracking-wide uppercase">{item.label}</p>
                <p className="text-3xl font-extrabold tracking-tight text-white mt-1">{item.value}</p>
              </div>
              <div className={`h-12 w-12 rounded-xl bg-gradient-to-tr ${item.color} flex items-center justify-center text-white shadow-lg`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="rounded-2xl bg-slate-900/30 border border-slate-800/60 p-6 flex flex-col gap-4">
          <h3 className="font-bold text-lg text-white">Hyperlocal Freelance Platform Online</h3>
          <p className="text-slate-400 text-sm">
            Everything is set up with multi-role routing and JWT encryption. You can edit your details anytime inside the settings panel.
          </p>
          <div className="pt-2">
            <Link 
              to="/profile/settings"
              className="inline-flex items-center justify-center px-4 py-2 text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 rounded-lg transition-colors"
            >
              Configure Profile settings
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const { token, user } = useSelector((state) => state.auth);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!token || !user) return;
    socketRef.current = io('/', {
      path: '/socket.io',
      withCredentials: true,
    });
    socketRef.current.emit('join_chat', user._id);
    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [token, user]);

  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />

        {/* Protected Routes */}
        <Route 
          path="/" 
          element={
            <ProtectedRoute>
              <DashboardLayout socket={socketRef.current}>
                <MainFeed />
              </DashboardLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/profile/settings" 
          element={
            <ProtectedRoute>
              <DashboardLayout socket={socketRef.current}>
                <ProfileSettings />
              </DashboardLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/gigs" 
          element={
            <ProtectedRoute>
              <DashboardLayout socket={socketRef.current}>
                <GigMarketplace />
              </DashboardLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/gigs/create" 
          element={
            <ProtectedRoute allowedRoles={['client']}>
              <DashboardLayout socket={socketRef.current}>
                <CreateGig />
              </DashboardLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/gigs/:id" 
          element={
            <ProtectedRoute>
              <DashboardLayout socket={socketRef.current}>
                <GigDetails />
              </DashboardLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/messages" 
          element={
            <ProtectedRoute>
              <DashboardLayout socket={socketRef.current}>
                <Chat />
              </DashboardLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/reviews" 
          element={
            <ProtectedRoute>
              <DashboardLayout socket={socketRef.current}>
                <ReviewsPage />
              </DashboardLayout>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin" 
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout socket={socketRef.current}>
                <AdminDashboard />
              </DashboardLayout>
            </ProtectedRoute>
          } 
        />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
