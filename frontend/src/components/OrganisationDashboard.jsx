import React, { useState, useEffect, useCallback } from 'react';
import { createOrgEvent, getMyOrgEvents, updateOrgEvent, deleteOrgEvent } from '../services/api';
import { Building2, Calendar, Users, Plus, Trash2, Edit, CheckCircle, RefreshCw, AlertCircle, Award, Eye } from 'lucide-react';
import { Modal, AlertBanner, EventMetaGrid } from './ui';

const EMPTY_EVENT = { title: '', description: '', category: 'Hackathon', eventDate: '', venue: '', mode: 'online', type: 'team', maxTeamSize: 4, eligibility: 'Open for all students' };
const INPUT_CLS = 'w-full p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-slate-100 text-xs focus:outline-none focus:border-emerald-500';
const LABEL_CLS = 'block font-semibold uppercase tracking-wider text-slate-400 mb-1 text-[11px]';

function OrgStatCard({ label, value, icon: Icon, glow, iconCls }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg transition-all hover:border-slate-700">
      <div className={`pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full blur-2xl opacity-25 ${glow}`} />
      <div className="relative z-10 flex justify-between items-start gap-2">
        <div>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">{label}</p>
          <h3 className="text-3xl font-black text-white mt-1 tabular-nums">{value}</h3>
        </div>
        <div className={`p-3 border rounded-2xl shrink-0 ${iconCls}`}><Icon size={20} /></div>
      </div>
    </div>
  );
}

export default function OrganisationDashboard({ currentUser }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [viewingEvent, setViewingEvent] = useState(null);
  const [eventToDelete, setEventToDelete] = useState(null);
  const [formData, setFormData] = useState(EMPTY_EVENT);
  const [submitting, setSubmitting] = useState(false);

  const showAlert = (type, message) => { setAlert({ type, message }); setTimeout(() => setAlert(null), 4000); };

  const fetchMyEvents = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getMyOrgEvents();
      setEvents(res.data);
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Failed to fetch events');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchMyEvents(); }, [fetchMyEvents]);

  const openCreate = () => { setEditingEvent(null); setFormData(EMPTY_EVENT); setShowModal(true); };
  const openEdit = (ev) => {
    setEditingEvent(ev);
    setFormData({
      title: ev.title || '', description: ev.description || '', category: ev.category || 'Hackathon',
      eventDate: ev.eventDate || '', venue: ev.venue || '', mode: ev.mode || 'online',
      type: ev.type || 'team', maxTeamSize: ev.maxTeamSize || 4, eligibility: ev.eligibility || 'Open for all students'
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingEvent) {
        await updateOrgEvent(editingEvent._id, formData);
        showAlert('success', `Event "${formData.title}" updated`);
      } else {
        await createOrgEvent(formData);
        showAlert('success', `Event "${formData.title}" published`);
      }
      setShowModal(false);
      setEditingEvent(null);
      setFormData(EMPTY_EVENT);
      fetchMyEvents();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Failed to save event');
    } finally { setSubmitting(false); }
  };

  const confirmDelete = async () => {
    if (!eventToDelete) return;
    try {
      await deleteOrgEvent(eventToDelete._id);
      showAlert('success', `Event "${eventToDelete.title}" deleted`);
      setEventToDelete(null);
      fetchMyEvents();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Failed to delete event');
    }
  };

  const totalTeams = events.reduce((acc, ev) => acc + (ev.registeredTeams?.length || 0), 0);
  const activeCount = events.filter(e => e.status === 'active').length;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Vibrant Organisation Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-emerald-950/90 via-teal-950/70 to-slate-900 p-6 sm:p-8 shadow-2xl shadow-emerald-950/40">
        <div className="pointer-events-none absolute -top-20 -right-20 h-60 w-60 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-20 h-56 w-56 rounded-full bg-cyan-500/20 blur-3xl" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <Building2 size={12} /> Organization Portal
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight bg-gradient-to-r from-white via-emerald-100 to-cyan-200 bg-clip-text text-transparent">
              {currentUser.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300/85">
              Host &amp; manage hackathons, competitions, and events for student collaboration teams.
            </p>
          </div>

          <button
            onClick={openCreate}
            className="self-start lg:self-auto flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl cursor-pointer shadow-lg shadow-emerald-600/25 transition-all shrink-0"
          >
            <Plus size={16} /> Create New Event
          </button>
        </div>
      </section>

      <AlertBanner alert={alert} onClose={() => setAlert(null)} />

      {/* Vibrant KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <OrgStatCard label="Total Hosted Events" value={events.length} icon={Calendar} glow="bg-emerald-500" iconCls="bg-emerald-500/10 border-emerald-500/25 text-emerald-300" />
        <OrgStatCard label="Registered Teams" value={totalTeams} icon={Users} glow="bg-cyan-500" iconCls="bg-cyan-500/10 border-cyan-500/25 text-cyan-300" />
        <OrgStatCard label="Active Events" value={activeCount} icon={CheckCircle} glow="bg-purple-500" iconCls="bg-purple-500/10 border-purple-500/25 text-purple-300" />
      </div>

      {/* Events List */}
      <div className="space-y-4">
        <div className="flex justify-between items-center border-b border-slate-800 pb-3">
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <Award className="text-emerald-400" size={19} /> My Published Events ({events.length})
          </h2>
          <button onClick={fetchMyEvents} className="text-xs text-slate-300 hover:text-white flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 px-3 py-1.5 rounded-xl cursor-pointer transition-colors">
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-400 text-sm"><RefreshCw size={22} className="animate-spin mx-auto text-emerald-500 mb-2" />Loading events...</div>
        ) : events.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 p-10 rounded-2xl text-center space-y-3">
            <Calendar size={32} className="mx-auto text-slate-600" />
            <h3 className="text-sm font-bold text-slate-300">No Events Published Yet</h3>
            <button onClick={openCreate} className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-semibold rounded-xl cursor-pointer">+ Create Event Now</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {events.map((ev) => (
              <div key={ev._id} className="relative overflow-hidden bg-slate-900 border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-5 space-y-3 flex flex-col justify-between transition-all hover:shadow-xl hover:shadow-emerald-950/40 group">
                <div className={`absolute top-0 left-0 right-0 h-1 ${ev.status === 'suspended' ? 'bg-gradient-to-r from-amber-500 to-orange-500' : 'bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400'}`} />
                <div className="space-y-2.5 pt-1">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-950/80 text-purple-300 border border-purple-700/60">{ev.category || 'Hackathon'}</span>
                      <h3 className="text-lg font-bold text-white mt-1.5 group-hover:text-emerald-300 transition-colors">{ev.title}</h3>
                    </div>
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${ev.status === 'suspended' ? 'bg-amber-950/80 text-amber-300 border-amber-700/60' : 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'}`}>
                      {ev.status === 'suspended' ? 'Suspended' : 'Active'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">{ev.description}</p>
                  <EventMetaGrid event={ev} accent="emerald" />
                  <p className="text-[11px] text-slate-400"><b className="text-slate-300">Eligibility:</b> {ev.eligibility}</p>
                </div>
                <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2 flex-wrap">
                  <button onClick={() => setViewingEvent(ev)} className="px-3 py-1.5 bg-blue-950/60 border border-blue-700/60 text-blue-300 text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer hover:bg-blue-900/60 transition-colors">
                    <Eye size={13} /> Teams ({ev.registeredTeams?.length || 0})
                  </button>
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(ev)} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer transition-colors"><Edit size={13} /> Edit</button>
                    <button onClick={() => setEventToDelete(ev)} className="px-3 py-1.5 bg-red-950/60 border border-red-800/80 hover:bg-red-900 text-red-300 text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer transition-colors"><Trash2 size={13} /> Delete</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {viewingEvent && (
        <Modal title="Registered Teams" subtitle={<>Event: <b className="text-white">{viewingEvent.title}</b></>} icon={Users} maxWidth="max-w-2xl" onClose={() => setViewingEvent(null)}
          footer={<button onClick={() => setViewingEvent(null)} className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-semibold rounded-xl cursor-pointer">Close</button>}
        >
          {!viewingEvent.registeredTeams?.length ? (
            <div className="text-center py-8 text-xs text-slate-400">No student teams have registered yet.</div>
          ) : viewingEvent.registeredTeams.map(t => (
            <div key={t._id} className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-2.5">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <h4 className="text-sm font-bold text-white">{t.name}</h4>
                  <p className="text-xs text-slate-400">Leader: <b className="text-slate-200">{t.creator?.name || 'Leader'}</b> ({t.creator?.email})</p>
                </div>
                <span className="bg-slate-800 text-slate-300 text-[11px] font-semibold px-2.5 py-0.5 rounded-lg">{t.members?.length || 1} Member(s)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                {t.members?.map(m => (
                  <div key={m._id || m} className="bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-800 flex justify-between gap-2">
                    <span className="font-semibold text-slate-200 truncate">{m.name}</span>
                    <span className="text-slate-500 truncate">{m.email}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </Modal>
      )}

      {showModal && (
        <Modal title={editingEvent ? 'Edit Event' : 'Create New Event'} icon={Calendar} iconColor="text-emerald-500" maxWidth="max-w-xl" onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div><label className={LABEL_CLS}>Event Title *</label><input type="text" placeholder="e.g. National AI Hackathon 2026" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} required className={INPUT_CLS} /></div>
            <div><label className={LABEL_CLS}>Description *</label><textarea placeholder="Problem statements, timeline, guidelines..." value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} required rows={3} className={INPUT_CLS} /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className={LABEL_CLS}>Category</label>
                <select value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} className={INPUT_CLS}>
                  {['Hackathon', 'Coding Contest', 'Workshop', 'Paper Presentation', 'Project Expo'].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div><label className={LABEL_CLS}>Event Date *</label><input type="text" placeholder="e.g. Oct 25, 2026" value={formData.eventDate} onChange={e => setFormData({ ...formData, eventDate: e.target.value })} required className={INPUT_CLS} /></div>
              <div><label className={LABEL_CLS}>Venue / Link *</label><input type="text" placeholder="Auditorium / Zoom Link" value={formData.venue} onChange={e => setFormData({ ...formData, venue: e.target.value })} required className={INPUT_CLS} /></div>
              <div><label className={LABEL_CLS}>Mode</label>
                <select value={formData.mode} onChange={e => setFormData({ ...formData, mode: e.target.value })} className={INPUT_CLS}>
                  <option value="online">Online</option><option value="offline">Offline</option><option value="hybrid">Hybrid</option>
                </select>
              </div>
              <div><label className={LABEL_CLS}>Format</label>
                <select value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })} className={INPUT_CLS}>
                  <option value="team">Team Participation</option><option value="individual">Individual</option>
                </select>
              </div>
              {formData.type === 'team' && (
                <div><label className={LABEL_CLS}>Max Team Size</label><input type="number" min={2} max={10} value={formData.maxTeamSize} onChange={e => setFormData({ ...formData, maxTeamSize: parseInt(e.target.value) || 4 })} className={INPUT_CLS} /></div>
              )}
            </div>
            <div><label className={LABEL_CLS}>Eligibility</label><textarea value={formData.eligibility} onChange={e => setFormData({ ...formData, eligibility: e.target.value })} rows={2} className={INPUT_CLS} /></div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 bg-slate-800 text-slate-300 font-semibold rounded-xl cursor-pointer">Cancel</button>
              <button type="submit" disabled={submitting} className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold rounded-xl cursor-pointer disabled:opacity-60">
                {submitting ? 'Saving...' : editingEvent ? 'Update Event' : 'Publish Event'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {eventToDelete && (
        <Modal title="Confirm Deletion" icon={AlertCircle} iconColor="text-red-400" maxWidth="max-w-md" onClose={() => setEventToDelete(null)}
          footer={
            <>
              <button onClick={() => setEventToDelete(null)} className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-semibold rounded-xl cursor-pointer">Cancel</button>
              <button onClick={confirmDelete} className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-xl cursor-pointer">Delete Event</button>
            </>
          }
        >
          <p className="text-xs text-slate-300">Are you sure you want to delete <b className="text-white">{eventToDelete.title}</b>?</p>
        </Modal>
      )}
    </div>
  );
}
