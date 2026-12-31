import React, { useState, useEffect, useCallback } from 'react';
import { getAdminStats, getAdminTeams, deleteAdminTeam, getAdminOrganisations, deleteAdminOrganisation, getAdminEvents, toggleSuspendEvent, deleteAdminEvent } from '../services/api';
import { UsersRound, Building2, Calendar, ShieldCheck, Search, Trash2, RefreshCw, AlertTriangle } from 'lucide-react';
import { Modal, AlertBanner, StatCard } from './ui';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('teams');
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [rows, setRows] = useState({ teams: [], organisations: [], events: [] });
  const [search, setSearch] = useState({ teams: '', organisations: '', events: '' });
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);

  const showAlert = (type, message) => { setAlert({ type, message }); setTimeout(() => setAlert(null), 4000); };

  const fetchStats = useCallback(async () => {
    try {
      setLoadingStats(true);
      const res = await getAdminStats();
      setStats(res.data);
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Failed to fetch stats');
    } finally { setLoadingStats(false); }
  }, []);

  const fetchTab = useCallback(async (tab = activeTab, q = search[tab]) => {
    try {
      setLoading(true);
      const fn = tab === 'teams' ? getAdminTeams : tab === 'organisations' ? getAdminOrganisations : getAdminEvents;
      const res = await fn(q);
      setRows(prev => ({ ...prev, [tab]: res.data }));
    } catch (err) {
      showAlert('error', err.response?.data?.message || `Failed to fetch ${tab}`);
    } finally { setLoading(false); }
  }, [activeTab, search]);

  useEffect(() => { fetchStats(); }, [fetchStats]);
  useEffect(() => { fetchTab(activeTab, search[activeTab]); }, [activeTab, search[activeTab]]);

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

  const tabs = [
    ['teams', UsersRound, `Teams (${rows.teams.length})`],
    ['organisations', Building2, `Organisations (${rows.organisations.length})`],
    ['events', Calendar, `Events (${rows.events.length})`]
  ];
  const headers = activeTab === 'teams'
    ? ['Team Name', 'Event', 'Leader', 'Members', 'Action']
    : activeTab === 'organisations'
    ? ['Organisation', 'Email', 'Registered', 'Action']
    : ['Event Title', 'Host Organisation', 'Status', 'Actions'];
  const list = rows[activeTab];

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-5 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl md:text-3xl font-bold text-white">Admin Dashboard</h1>
            <span className="px-2.5 py-0.5 bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-semibold rounded-full flex items-center gap-1.5">
              <ShieldCheck size={13} /> System Administrator
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">Moderate teams, organizations, and published events.</p>
        </div>
        <button onClick={() => { fetchStats(); fetchTab(activeTab, search[activeTab]); }} className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold rounded-xl cursor-pointer">
          <RefreshCw size={13} className={loadingStats || loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      <AlertBanner alert={alert} onClose={() => setAlert(null)} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label="Total Teams" value={loadingStats ? '...' : stats?.totalTeams || 0} icon={UsersRound} tone="purple" />
        <StatCard label="Total Organisations" value={loadingStats ? '...' : stats?.totalOrganisations || 0} icon={Building2} tone="emerald" />
        <StatCard label="Total Events" value={loadingStats ? '...' : stats?.totalEvents || 0} icon={Calendar} tone="blue" />
      </div>

      <div className="flex border-b border-slate-800 gap-1 sm:gap-2 overflow-x-auto">
        {tabs.map(([key, Icon, label]) => (
          <button key={key} onClick={() => setActiveTab(key)} className={`pb-3 px-3 sm:px-4 text-xs sm:text-sm font-bold flex items-center gap-1.5 sm:gap-2 border-b-2 cursor-pointer transition-all whitespace-nowrap shrink-0 ${
            activeTab === key ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      <div className="relative max-w-md">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          placeholder={`Search ${activeTab}...`}
          value={search[activeTab]}
          onChange={e => setSearch(prev => ({ ...prev, [activeTab]: e.target.value }))}
          className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:border-indigo-500"
        />
      </div>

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
                      <td className="py-3.5 px-5 text-blue-400 font-medium">{item.eventName || 'General Project'}</td>
                      <td className="py-3.5 px-5"><div className="text-slate-200 font-medium">{item.creator?.name || 'Unknown'}</div><div className="text-[11px] text-slate-400">{item.creator?.email}</div></td>
                      <td className="py-3.5 px-5"><span className="bg-slate-800 text-slate-200 px-2.5 py-0.5 rounded-lg font-semibold">{item.members?.length || 0}</span></td>
                      <td className="py-3.5 px-5 text-right"><button onClick={() => setItemToDelete({ type: 'team', item })} className="px-3 py-1.5 bg-red-950/60 border border-red-800/80 hover:bg-red-900 text-red-300 rounded-xl font-semibold inline-flex items-center gap-1 cursor-pointer"><Trash2 size={13} /> Remove</button></td>
                    </>
                  )}
                  {activeTab === 'organisations' && (
                    <>
                      <td className="py-3.5 px-5 font-bold text-slate-100 flex items-center gap-2"><Building2 size={15} className="text-emerald-400" /> {item.name}</td>
                      <td className="py-3.5 px-5 text-slate-300">{item.email}</td>
                      <td className="py-3.5 px-5 text-slate-400">{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'N/A'}</td>
                      <td className="py-3.5 px-5 text-right"><button onClick={() => setItemToDelete({ type: 'org', item })} className="px-3 py-1.5 bg-red-950/60 border border-red-800/80 hover:bg-red-900 text-red-300 rounded-xl font-semibold inline-flex items-center gap-1 cursor-pointer"><Trash2 size={13} /> Remove</button></td>
                    </>
                  )}
                  {activeTab === 'events' && (
                    <>
                      <td className="py-3.5 px-5"><div className="font-bold text-slate-100">{item.title}</div><div className="text-[11px] text-slate-400">{item.category || 'Hackathon'}</div></td>
                      <td className="py-3.5 px-5 text-slate-300">{item.organisation?.name || 'Unknown'}</td>
                      <td className="py-3.5 px-5"><span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${item.status === 'suspended' ? 'bg-amber-950 text-amber-400 border-amber-800' : 'bg-emerald-950 text-emerald-400 border-emerald-800'}`}>{item.status === 'suspended' ? 'Suspended' : 'Active'}</span></td>
                      <td className="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
                        <button onClick={() => handleToggleSuspend(item)} className={`px-3 py-1.5 rounded-xl font-semibold border cursor-pointer ${item.status === 'suspended' ? 'bg-emerald-950/60 border-emerald-800 text-emerald-300' : 'bg-amber-950/60 border-amber-800 text-amber-300'}`}>{item.status === 'suspended' ? 'Activate' : 'Suspend'}</button>
                        <button onClick={() => setItemToDelete({ type: 'event', item })} className="px-3 py-1.5 bg-red-950/60 border border-red-800/80 hover:bg-red-900 text-red-300 rounded-xl font-semibold cursor-pointer">Delete</button>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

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
