import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getAdminStats, getBackendHealth, getAdminTeams, deleteAdminTeam, getAdminOrganisations, deleteAdminOrganisation, getAdminEvents, toggleSuspendEvent, deleteAdminEvent } from '../services/api';
import { UsersRound, Building2, Calendar, ShieldCheck, Search, Trash2, RefreshCw, AlertTriangle, Activity, Eye, Server, Database, GraduationCap, Clock } from 'lucide-react';
import { Modal, AlertBanner } from './ui';

function formatUptime(sec = 0) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function AdminStatCard({ label, value, icon: Icon, gradient, iconCls, sub }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg transition-all hover:border-slate-700">
      <div className={`pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full blur-2xl opacity-25 ${gradient}`} />
      <div className="relative z-10 flex justify-between items-start gap-2">
        <div>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">{label}</p>
          <h3 className="text-3xl font-black text-white mt-1 tabular-nums">{value}</h3>
        </div>
        <div className={`p-3 border rounded-2xl shrink-0 ${iconCls}`}><Icon size={20} /></div>
      </div>
      {sub && <p className="relative z-10 mt-2 text-[11px] text-slate-400">{sub}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab = ['overview', 'teams', 'organisations', 'events'].includes(tabParam) ? tabParam : 'overview';

  const [stats, setStats] = useState(null);
  const [health, setHealth] = useState({ connected: null, dbConnected: false, uptimeSeconds: 0 });
  const [loadingStats, setLoadingStats] = useState(true);
  const [rows, setRows] = useState({ teams: [], organisations: [], events: [] });
  const [search, setSearch] = useState({ teams: '', organisations: '', events: '' });
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);

  const showAlert = (type, message) => { setAlert({ type, message }); setTimeout(() => setAlert(null), 4000); };

  const fetchStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const healthRes = await getBackendHealth();
      setHealth({
        connected: true,
        dbConnected: Boolean(healthRes.data?.dbConnected),
        uptimeSeconds: healthRes.data?.uptimeSeconds || 0
      });
    } catch {
      setHealth({ connected: false, dbConnected: false, uptimeSeconds: 0 });
    }

    try {
      const res = await getAdminStats();
      setStats(res.data);
      setHealth({
        connected: true,
        dbConnected: Boolean(res.data?.dbConnected),
        uptimeSeconds: res.data?.uptimeSeconds || 0
      });
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Failed to fetch admin stats');
    } finally { setLoadingStats(false); }
  }, []);

  const fetchTab = useCallback(async (tab, q) => {
    if (tab === 'overview') return;
    try {
      setLoading(true);
      const fn = tab === 'teams' ? getAdminTeams : tab === 'organisations' ? getAdminOrganisations : getAdminEvents;
      const res = await fn(q);
      setRows(prev => ({ ...prev, [tab]: res.data }));
    } catch (err) {
      showAlert('error', err.response?.data?.message || `Failed to fetch ${tab}`);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);
  useEffect(() => {
    if (activeTab !== 'overview') fetchTab(activeTab, search[activeTab]);
  }, [activeTab, search[activeTab], fetchTab]);

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    const { type, item } = itemToDelete;
    try {
      if (type === 'team') await deleteAdminTeam(item._id);
      else if (type === 'org') await deleteAdminOrganisation(item._id);
      else await deleteAdminEvent(item._id);
      showAlert('success', `"${item.name || item.title}" removed`);
      fetchTab(activeTab, search[activeTab]);
      fetchStats();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Delete failed');
    } finally { setItemToDelete(null); }
  };

  const handleToggleSuspend = async (ev) => {
    try {
      await toggleSuspendEvent(ev._id);
      showAlert('success', `"${ev.title}" is now ${ev.status === 'suspended' ? 'active' : 'suspended'}`);
      fetchTab('events', search.events);
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Failed to update status');
    }
  };

  const headers = activeTab === 'teams'
    ? ['Team Name', 'Event', 'Leader', 'Members', 'Action']
    : activeTab === 'organisations'
    ? ['Organisation', 'Email', 'Registered', 'Action']
    : ['Event Title', 'Host Organisation', 'Status', 'Actions'];
  const list = activeTab === 'overview' ? [] : rows[activeTab];
  const fmt = (v) => (loadingStats && v === undefined ? '...' : Number(v || 0).toLocaleString());

  const tabMeta = {
    teams: { icon: UsersRound, title: 'Manage Teams', sub: 'Review and remove student teams across the platform.', color: 'text-purple-400' },
    organisations: { icon: Building2, title: 'Manage Organisations', sub: 'Review registered event hosts and remove accounts if needed.', color: 'text-emerald-400' },
    events: { icon: Calendar, title: 'Manage Events', sub: 'Suspend, activate, or delete published hackathons and events.', color: 'text-blue-400' }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      <AlertBanner alert={alert} onClose={() => setAlert(null)} />

      {activeTab === 'overview' ? (
        <>
          {/* Vibrant Hero Banner */}
          <section className="relative overflow-hidden rounded-3xl border border-indigo-500/25 bg-gradient-to-br from-indigo-950/90 via-purple-950/70 to-slate-900 p-6 sm:p-8 shadow-2xl shadow-indigo-950/40">
            <div className="pointer-events-none absolute -top-20 -right-20 h-60 w-60 rounded-full bg-indigo-500/25 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-20 h-56 w-56 rounded-full bg-purple-600/20 blur-3xl" />

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                  <ShieldCheck size={12} /> System Administrator
                </span>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight bg-gradient-to-r from-white via-indigo-100 to-purple-200 bg-clip-text text-transparent">
                  Admin Control Center
                </h1>
                <p className="text-xs sm:text-sm text-slate-300/85">
                  Monitor backend health, platform traffic, and use the sidebar tabs to manage teams, organisations, and events.
                </p>
              </div>

              <button
                onClick={fetchStats}
                className="self-start lg:self-auto flex items-center gap-2 px-4 py-2.5 bg-slate-950/60 hover:bg-slate-900 border border-indigo-400/30 text-indigo-200 text-xs font-semibold rounded-xl cursor-pointer transition-all backdrop-blur-xs"
              >
                <RefreshCw size={14} className={loadingStats ? 'animate-spin' : ''} /> Refresh Stats
              </button>
            </div>

            {/* Live System Status Strip */}
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
              <div className={`flex items-center gap-3 rounded-2xl border p-3.5 backdrop-blur-xs ${
                health.connected === true
                  ? 'bg-emerald-950/40 border-emerald-500/30'
                  : health.connected === false
                  ? 'bg-rose-950/40 border-rose-500/30'
                  : 'bg-slate-950/40 border-slate-700/60'
              }`}>
                <div className={`p-2 rounded-xl border ${
                  health.connected === true
                    ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                    : health.connected === false
                    ? 'bg-rose-500/15 border-rose-400/30 text-rose-300'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}><Server size={17} /></div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Backend Server</div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                    <span className={`w-2 h-2 rounded-full ${health.connected === true ? 'bg-emerald-400 animate-pulse' : health.connected === false ? 'bg-rose-400' : 'bg-slate-500'}`} />
                    {health.connected === true ? 'Connected' : health.connected === false ? 'Disconnected' : 'Checking...'}
                  </div>
                </div>
              </div>

              <div className={`flex items-center gap-3 rounded-2xl border p-3.5 backdrop-blur-xs ${
                health.dbConnected
                  ? 'bg-cyan-950/40 border-cyan-500/30'
                  : 'bg-amber-950/40 border-amber-500/30'
              }`}>
                <div className={`p-2 rounded-xl border ${
                  health.dbConnected
                    ? 'bg-cyan-500/15 border-cyan-400/30 text-cyan-300'
                    : 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                }`}><Database size={17} /></div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">MongoDB Database</div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                    <span className={`w-2 h-2 rounded-full ${health.dbConnected ? 'bg-cyan-400 animate-pulse' : 'bg-amber-400'}`} />
                    {health.connected === null ? 'Checking...' : health.dbConnected ? 'Connected' : 'Disconnected'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-indigo-400/20 bg-slate-950/40 p-3.5 backdrop-blur-xs">
                <div className="p-2 rounded-xl border bg-indigo-500/15 border-indigo-400/30 text-indigo-300"><Clock size={17} /></div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Server Uptime</div>
                  <div className="text-sm font-bold text-white tabular-nums">{health.connected ? formatUptime(health.uptimeSeconds) : '—'}</div>
                </div>
              </div>
            </div>
          </section>

          {/* Traffic & Platform Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <AdminStatCard label="API Requests" value={fmt(stats?.totalRequests)} icon={Activity} gradient="bg-cyan-500" iconCls="bg-cyan-500/10 border-cyan-500/25 text-cyan-300" sub="Total requests received by backend" />
            <AdminStatCard label="Website Views" value={fmt(stats?.totalViews)} icon={Eye} gradient="bg-pink-500" iconCls="bg-pink-500/10 border-pink-500/25 text-pink-300" sub="Unique browser session visits" />
            <AdminStatCard label="Total Students" value={fmt(stats?.totalStudents)} icon={GraduationCap} gradient="bg-blue-500" iconCls="bg-blue-500/10 border-blue-500/25 text-blue-300" sub="Registered student accounts" />
            <AdminStatCard label="Total Teams" value={fmt(stats?.totalTeams)} icon={UsersRound} gradient="bg-purple-500" iconCls="bg-purple-500/10 border-purple-500/25 text-purple-300" sub="Student collaboration teams" />
            <AdminStatCard label="Organisations" value={fmt(stats?.totalOrganisations)} icon={Building2} gradient="bg-emerald-500" iconCls="bg-emerald-500/10 border-emerald-500/25 text-emerald-300" sub="Registered event hosts" />
            <AdminStatCard label="Total Events" value={fmt(stats?.totalEvents)} icon={Calendar} gradient="bg-amber-500" iconCls="bg-amber-500/10 border-amber-500/25 text-amber-300" sub="Hackathons & competitions" />
          </div>
        </>
      ) : (
        <>
          {/* Management View Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div>
              {(() => {
                const { icon: Icon, title, sub, color } = tabMeta[activeTab];
                return (
                  <>
                    <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
                      <Icon size={22} className={color} /> {title} ({list.length})
                    </h1>
                    <p className="text-xs text-slate-400 mt-1">{sub}</p>
                  </>
                );
              })()}
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  placeholder={`Search ${activeTab}...`}
                  value={search[activeTab]}
                  onChange={e => setSearch(prev => ({ ...prev, [activeTab]: e.target.value }))}
                  className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                onClick={() => fetchTab(activeTab, search[activeTab])}
                className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl cursor-pointer shrink-0"
                title="Refresh"
              >
                <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>

          {/* Data Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                    {headers.map((h, i) => <th key={h} className={`py-3.5 px-5 ${i === headers.length - 1 ? 'text-right' : ''}`}>{h}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {loading ? (
                    <tr><td colSpan={headers.length} className="py-10 text-center text-slate-400"><RefreshCw size={20} className="animate-spin mx-auto text-indigo-500 mb-2" />Loading...</td></tr>
                  ) : list.length === 0 ? (
                    <tr><td colSpan={headers.length} className="py-10 text-center text-slate-400">No {activeTab} found.</td></tr>
                  ) : list.map((item) => (
                    <tr key={item._id} className="hover:bg-slate-800/40 transition-colors">
                      {activeTab === 'teams' && (
                        <>
                          <td className="py-3.5 px-5 font-bold text-slate-100">{item.name}</td>
                          <td className="py-3.5 px-5"><span className="bg-indigo-950/60 text-indigo-300 border border-indigo-800/50 px-2 py-0.5 rounded-md font-medium">{item.eventName || 'General Project'}</span></td>
                          <td className="py-3.5 px-5"><div className="text-slate-200 font-medium">{item.creator?.name || 'Unknown'}</div><div className="text-[11px] text-slate-400">{item.creator?.email}</div></td>
                          <td className="py-3.5 px-5"><span className="bg-slate-800 text-slate-200 px-2.5 py-0.5 rounded-lg font-semibold">{item.members?.length || 0}</span></td>
                          <td className="py-3.5 px-5 text-right"><button onClick={() => setItemToDelete({ type: 'team', item })} className="px-3 py-1.5 bg-red-950/60 border border-red-800/80 hover:bg-red-900 text-red-300 rounded-xl font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"><Trash2 size={13} /> Remove</button></td>
                        </>
                      )}
                      {activeTab === 'organisations' && (
                        <>
                          <td className="py-3.5 px-5 font-bold text-slate-100 flex items-center gap-2"><Building2 size={15} className="text-emerald-400" /> {item.name}</td>
                          <td className="py-3.5 px-5 text-slate-300">{item.email}</td>
                          <td className="py-3.5 px-5 text-slate-400">{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'N/A'}</td>
                          <td className="py-3.5 px-5 text-right"><button onClick={() => setItemToDelete({ type: 'org', item })} className="px-3 py-1.5 bg-red-950/60 border border-red-800/80 hover:bg-red-900 text-red-300 rounded-xl font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"><Trash2 size={13} /> Remove</button></td>
                        </>
                      )}
                      {activeTab === 'events' && (
                        <>
                          <td className="py-3.5 px-5"><div className="font-bold text-slate-100">{item.title}</div><div className="text-[11px] text-slate-400">{item.category || 'Hackathon'}</div></td>
                          <td className="py-3.5 px-5 text-slate-300">{item.organisation?.name || 'Unknown'}</td>
                          <td className="py-3.5 px-5"><span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${item.status === 'suspended' ? 'bg-amber-950 text-amber-400 border-amber-800' : 'bg-emerald-950 text-emerald-400 border-emerald-800'}`}>{item.status === 'suspended' ? 'Suspended' : 'Active'}</span></td>
                          <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                            <button onClick={() => handleToggleSuspend(item)} className={`px-3 py-1.5 rounded-xl font-semibold border cursor-pointer transition-colors ${item.status === 'suspended' ? 'bg-emerald-950/60 border-emerald-800 text-emerald-300 hover:bg-emerald-900' : 'bg-amber-950/60 border-amber-800 text-amber-300 hover:bg-amber-900'}`}>{item.status === 'suspended' ? 'Activate' : 'Suspend'}</button>
                            <button onClick={() => setItemToDelete({ type: 'event', item })} className="px-3 py-1.5 bg-red-950/60 border border-red-800/80 hover:bg-red-900 text-red-300 rounded-xl font-semibold cursor-pointer transition-colors">Delete</button>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {itemToDelete && (
        <Modal title="Confirm Removal" icon={AlertTriangle} iconColor="text-red-400" maxWidth="max-w-md" onClose={() => setItemToDelete(null)}
          footer={
            <>
              <button onClick={() => setItemToDelete(null)} className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-semibold rounded-xl cursor-pointer">Cancel</button>
              <button onClick={handleConfirmDelete} className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-xl cursor-pointer">Delete / Remove</button>
            </>
          }
        >
          <p className="text-xs text-slate-300">Remove {itemToDelete.type} <b className="text-white">{itemToDelete.item.name || itemToDelete.item.title}</b>? This cannot be undone.</p>
        </Modal>
      )}
    </div>
  );
}
