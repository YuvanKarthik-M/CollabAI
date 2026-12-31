import React, { useState, useEffect, useCallback } from 'react';
import { createOrgEvent, getMyOrgEvents, updateOrgEvent, deleteOrgEvent } from '../services/api';
import { Building2, Calendar, Users, Plus, Trash2, Edit, CheckCircle, RefreshCw, AlertCircle, Award, Eye } from 'lucide-react';
import { Modal, AlertBanner, StatCard, EventMetaGrid } from './ui';

const EMPTY_EVENT = { title: '', description: '', category: 'Hackathon', eventDate: '', venue: '', mode: 'online', type: 'team', maxTeamSize: 4, eligibility: 'Open for all students' };
const INPUT_CLS = 'w-full p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-slate-100 text-xs focus:outline-none focus:border-emerald-500';
const LABEL_CLS = 'block font-semibold uppercase tracking-wider text-slate-400 mb-1 text-[11px]';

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

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-5 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl md:text-3xl font-bold text-white">{currentUser.name}</h1>
            <span className="px-2.5 py-0.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold rounded-full flex items-center gap-1.5">
              <Building2 size={13} /> Organization Portal
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">Host &amp; manage hackathons, competitions, and events for student teams.</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl cursor-pointer shrink-0">
          <Plus size={15} /> Create New Event
        </button>
      </div>

      <AlertBanner alert={alert} onClose={() => setAlert(null)} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label="Total Hosted Events" value={events.length} icon={Calendar} tone="emerald" />
        <StatCard label="Registered Teams" value={totalTeams} icon={Users} tone="blue" />
        <StatCard label="Active Events" value={events.filter(e => e.status === 'active').length} icon={CheckCircle} tone="purple" />
      </div>

      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2"><Award className="text-emerald-500" size={18} /> My Published Events ({events.length})</h2>
          <button onClick={fetchMyEvents} className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl cursor-pointer">
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-400 text-sm"><RefreshCw size={22} className="animate-spin mx-auto text-emerald-500 mb-2" />Loading events...</div>
        ) : events.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 p-10 rounded-2xl text-center space-y-3">
            <Calendar size={32} className="mx-auto text-slate-600" />
            <h3 className="text-sm font-bold text-slate-300">No Events Published Yet</h3>
            <button onClick={openCreate} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl cursor-pointer">+ Create Event Now</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {events.map((ev) => (
              <div key={ev._id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 flex flex-col justify-between relative overflow-hidden">
                <div className={`absolute top-0 left-0 right-0 h-1 ${ev.status === 'suspended' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                <div className="space-y-2.5">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800/60">{ev.category || 'Hackathon'}</span>
                      <h3 className="text-lg font-bold text-white mt-1">{ev.title}</h3>
                    </div>
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${ev.status === 'suspended' ? 'bg-amber-950 text-amber-400 border-amber-800' : 'bg-emerald-950 text-emerald-400 border-emerald-800'}`}>
                      {ev.status === 'suspended' ? 'Suspended' : 'Active'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 line-clamp-2">{ev.description}</p>
                  <EventMetaGrid event={ev} accent="emerald" />
                  <p className="text-[11px] text-slate-400"><b className="text-slate-300">Eligibility:</b> {ev.eligibility}</p>
                </div>
                <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2 flex-wrap">
                  <button onClick={() => setViewingEvent(ev)} className="px-3 py-1.5 bg-blue-950/60 border border-blue-800/80 text-blue-300 text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer hover:bg-blue-900/60">
                    <Eye size={13} /> Teams ({ev.registeredTeams?.length || 0})
                  </button>
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(ev)} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer"><Edit size={13} /> Edit</button>
                    <button onClick={() => setEventToDelete(ev)} className="px-3 py-1.5 bg-red-950/60 border border-red-800/80 hover:bg-red-900 text-red-300 text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer"><Trash2 size={13} /> Delete</button>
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
              <button type="submit" disabled={submitting} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl cursor-pointer disabled:opacity-60">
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
