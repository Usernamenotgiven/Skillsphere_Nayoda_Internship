import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Users, 
  DollarSign, 
  Percent, 
  ShieldAlert, 
  Loader2, 
  UserX, 
  UserCheck, 
  ShieldCheck, 
  ListOrdered,
  Layers,
  Search,
  CheckCircle,
  FileText
} from 'lucide-react';

export default function AdminDashboard() {
  const { token, user } = useSelector((state) => state.auth);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('users'); // 'users' or 'ledger'
  const [searchQuery, setSearchQuery] = useState('');

  // 1. Fetch Analytics
  const { data: analyticsData, isLoading: isAnalyticsLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: async () => {
      const response = await fetch('/api/admin/analytics', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch analytics');
      const result = await response.json();
      return result.analytics;
    },
    enabled: !!token,
  });

  // 2. Fetch Users
  const { data: usersData, isLoading: isUsersLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const response = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch users');
      const result = await response.json();
      return result.users;
    },
    enabled: !!token,
  });

  // 3. Toggle Suspension Mutation
  const suspendMutation = useMutation({
    mutationFn: async (userId) => {
      const response = await fetch(`/api/admin/users/${userId}/suspend`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Operation failed');
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
    },
    onError: (err) => {
      alert(err.message);
    },
  });

  // 4. Toggle Verification Mutation
  const verifyMutation = useMutation({
    mutationFn: async (userId) => {
      const response = await fetch(`/api/admin/users/${userId}/verify`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Operation failed');
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
    },
    onError: (err) => {
      alert(err.message);
    },
  });

  const filteredUsers = usersData?.filter((u) => {
    const query = searchQuery.toLowerCase();
    return (
      u.name.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query) ||
      u.role.toLowerCase().includes(query)
    );
  });

  if (isAnalyticsLoading) {
    return (
      <div className="flex-1 bg-slate-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-violet-500 animate-spin" />
      </div>
    );
  }

  const stats = analyticsData || {};

  return (
    <div className="p-6 md:p-8 flex flex-col gap-8 max-w-7xl mx-auto w-full text-slate-150 font-sans">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-extrabold text-white">Platform Administrator Control Center</h2>
        <p className="text-xs text-slate-400">
          Monitor escrow ledger balances, verify local freelancers, audit service contracts, and suspend problematic accounts.
        </p>
      </div>

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-slate-900/40 border border-slate-850 p-5 rounded-2xl flex items-center justify-between">
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Total In Escrow</p>
            <h3 className="text-xl font-extrabold text-white mt-1">${(stats.totalEscrowedFunds || 0).toLocaleString()}</h3>
          </div>
          <div className="p-3 bg-violet-500/10 border border-violet-500/20 text-violet-400 rounded-xl">
            <DollarSign className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-slate-900/40 border border-slate-850 p-5 rounded-2xl flex items-center justify-between">
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Commissions Revenue</p>
            <h3 className="text-xl font-extrabold text-white mt-1">${(stats.platformRevenue || 0).toLocaleString()}</h3>
          </div>
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
            <Percent className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-slate-900/40 border border-slate-850 p-5 rounded-2xl flex items-center justify-between">
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Registered Users</p>
            <h3 className="text-xl font-extrabold text-white mt-1">{stats.users?.total || 0}</h3>
          </div>
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-slate-900/40 border border-slate-850 p-5 rounded-2xl flex items-center justify-between">
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Job Success Rate</p>
            <h3 className="text-xl font-extrabold text-white mt-1">{stats.jobSuccessRate || 100}%</h3>
          </div>
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-xl">
            <CheckCircle className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-900 gap-6">
        <button
          onClick={() => setActiveTab('users')}
          className={`pb-3 font-bold text-xs uppercase tracking-widest transition-colors relative ${
            activeTab === 'users' ? 'text-violet-400' : 'text-slate-500 hover:text-slate-350'
          }`}
        >
          User Accounts Management
          {activeTab === 'users' && (
            <span className="absolute bottom-0 left-0 w-full h-[2px] bg-violet-500" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('ledger')}
          className={`pb-3 font-bold text-xs uppercase tracking-widest transition-colors relative ${
            activeTab === 'ledger' ? 'text-violet-400' : 'text-slate-500 hover:text-slate-350'
          }`}
        >
          Transaction Ledger logs
          {activeTab === 'ledger' && (
            <span className="absolute bottom-0 left-0 w-full h-[2px] bg-violet-500" />
          )}
        </button>
      </div>

      {/* Content */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center gap-4">
            <div className="relative max-w-sm flex-grow">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search user accounts by name, role or email..."
                className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none"
              />
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
            </div>
          </div>

          <div className="border border-slate-850 rounded-2xl overflow-hidden bg-slate-900/10">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-850 text-left text-xs">
                <thead className="bg-slate-950/40 text-slate-400 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3.5">Name</th>
                    <th className="px-6 py-3.5">Email</th>
                    <th className="px-6 py-3.5">Role</th>
                    <th className="px-6 py-3.5 text-center">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850 text-slate-200">
                  {isUsersLoading ? (
                    <tr>
                      <td colSpan="5" className="text-center py-10">
                        <Loader2 className="h-5 w-5 animate-spin text-violet-500 mx-auto" />
                      </td>
                    </tr>
                  ) : !filteredUsers || filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center py-8 text-slate-500">
                        No matching user accounts discovered.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => (
                      <tr key={u._id} className="hover:bg-slate-900/10">
                        <td className="px-6 py-4 font-semibold">{u.name}</td>
                        <td className="px-6 py-4 text-slate-400">{u.email}</td>
                        <td className="px-6 py-4 capitalize text-slate-350">{u.role}</td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {u.isSuspended ? (
                              <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-450 border border-rose-500/20 text-[9px] font-bold uppercase">
                                Suspended
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-450 border border-emerald-500/20 text-[9px] font-bold uppercase">
                                Active
                              </span>
                            )}
                            {u.role === 'freelancer' && (
                              u.isVerified ? (
                                <span className="px-2 py-0.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/20 text-[9px] font-bold uppercase flex items-center gap-0.5">
                                  <ShieldCheck className="h-3 w-3" />
                                  Verified
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded bg-slate-850 text-slate-550 border border-slate-800 text-[9px] font-bold uppercase">
                                  Unverified
                                </span>
                              )
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            {u.role === 'freelancer' && (
                              <button
                                onClick={() => verifyMutation.mutate(u._id)}
                                className={`p-1.5 rounded border transition-colors ${
                                  u.isVerified 
                                    ? 'bg-blue-650/10 border-blue-550/20 text-blue-400 hover:bg-slate-800' 
                                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-850 hover:text-white'
                                }`}
                                title={u.isVerified ? 'Remove verified badge' : 'Issue verification badge'}
                              >
                                <UserCheck className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {u._id !== user._id && (
                              <button
                                onClick={() => suspendMutation.mutate(u._id)}
                                className={`p-1.5 rounded border transition-colors ${
                                  u.isSuspended
                                    ? 'bg-rose-650/15 border-rose-550/20 text-rose-450 hover:bg-rose-600 hover:text-white'
                                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-rose-600/10 hover:text-rose-400 hover:border-rose-500/20'
                                }`}
                                title={u.isSuspended ? 'Reactivate Account' : 'Suspend Account'}
                              >
                                <UserX className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'ledger' && (
        <div className="space-y-4">
          <h3 className="text-[10px] font-bold text-slate-550 uppercase tracking-widest px-1">Audit Ledger logs</h3>
          
          <div className="border border-slate-850 rounded-2xl overflow-hidden bg-slate-900/10">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-850 text-left text-xs">
                <thead className="bg-slate-950/40 text-slate-400 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3.5">Gig Project</th>
                    <th className="px-6 py-3.5">Trans Type</th>
                    <th className="px-6 py-3.5">From Client</th>
                    <th className="px-6 py-3.5">To Freelancer</th>
                    <th className="px-6 py-3.5 text-right">Escrow Amount</th>
                    <th className="px-6 py-3.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850 text-slate-200">
                  {!stats.recentPayments || stats.recentPayments.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-8 text-slate-500">
                        No transactions registered on the platform ledger yet.
                      </td>
                    </tr>
                  ) : (
                    stats.recentPayments.map((p) => (
                      <tr key={p._id} className="hover:bg-slate-900/10">
                        <td className="px-6 py-4 font-semibold">{p.gig?.title || 'System Gig'}</td>
                        <td className="px-6 py-4 capitalize text-slate-450">{p.transactionType}</td>
                        <td className="px-6 py-4 text-slate-400">{p.client?.name}</td>
                        <td className="px-6 py-4 text-slate-400">{p.freelancer?.name}</td>
                        <td className="px-6 py-4 text-right font-extrabold text-emerald-450">${p.amount}</td>
                        <td className="px-6 py-4 text-center">
                          <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider ${
                            p.status === 'released'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : p.status === 'escrowed'
                              ? 'bg-amber-500/10 text-amber-450 border border-amber-500/20'
                              : 'bg-slate-900 text-slate-500 border border-slate-800'
                          }`}>
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
