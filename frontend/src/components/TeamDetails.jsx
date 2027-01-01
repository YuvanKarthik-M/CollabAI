import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Calendar, Users, Code, Sparkles, ToggleLeft, ToggleRight, Mail, Crown, Settings, UserPlus, Search, Send, Clock, Award, CheckCircle, AlertCircle, TrendingUp, Check, LogOut, UserMinus } from 'lucide-react';
import TeamChat from './TeamChat';
import SkillSelect from './SkillSelect';
import { getActiveEvents, registerTeamForEvent, unregisterTeamFromEvent, leaveTeam as leaveTeamApi, removeTeamMember as removeTeamMemberApi, API_URL as API } from '../services/api';
import { Modal, AlertBanner, MatchBadge, TagList } from './ui';

export default function TeamDetails({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEventModal, setShowEventModal] = useState(false);
  const [activeEvents, setActiveEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [registeringEventId, setRegisteringEventId] = useState(null);
  const [alertMsg, setAlertMsg] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', eventName: '', description: '', requiredSkills: [], requiredInterests: '', isOpen: true });
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [candidates, setCandidates] = useState([]);
  const [candidateSearch, setCandidateSearch] = useState('');
  const [loadingCandidates, setLoadingCandidates] = useState(false);

  const headers = { Authorization: `Bearer ${user.token}` };
  const syncEditForm = (t) => setEditForm({
    name: t.name,
    eventName: t.eventName || '',
    description: t.description,
    requiredSkills: Array.isArray(t.requiredSkills) ? t.requiredSkills : [],
    requiredInterests: Array.isArray(t.requiredInterests) ? t.requiredInterests.join(', ') : (t.requiredInterests || ''),
    isOpen: t.isOpen
  });

  const fetchTeam = async () => {
    try {
      const res = await axios.get(`${API}/teams`, { headers });
      const myTeam = (res.data.myTeams || []).find(t => t._id === id);
      if (!myTeam) { alert('Access Denied: You are not an active member of this team.'); navigate('/', { replace: true }); return; }
      setTeam(myTeam);
      syncEditForm(myTeam);
    } catch {
      navigate('/', { replace: true });
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchTeam(); }, [id, user._id]);

  const openEventModal = async () => {
    setShowEventModal(true);
    setLoadingEvents(true);
    try { setActiveEvents((await getActiveEvents()).data || []); }
    catch (err) { console.error('Failed to fetch events', err); }
    finally { setLoadingEvents(false); }
  };

  const handleRegisterEvent = async (eventId) => {
    try {
      setRegisteringEventId(eventId);
      const res = await registerTeamForEvent(eventId, team._id);
      setAlertMsg({ type: 'success', text: res.data.message });
      setShowEventModal(false);
      fetchTeam();
    } catch (err) {
      setAlertMsg({ type: 'error', text: err.response?.data?.message || 'Failed to register team' });
    } finally { setRegisteringEventId(null); }
  };

  const handleUnregisterEvent = async (eventId) => {
    if (!window.confirm('Unregister your team from this event?')) return;
    try {
      const res = await unregisterTeamFromEvent(eventId, team._id);
      setAlertMsg({ type: 'success', text: res.data.message });
      fetchTeam();
    } catch (err) {
      setAlertMsg({ type: 'error', text: err.response?.data?.message || 'Failed to unregister team' });
    }
  };

  const handleToggleRecruitment = async () => {
    try {
      await axios.put(`${API}/teams/${team._id}`, { isOpen: !team.isOpen }, { headers });
      setTeam(prev => ({ ...prev, isOpen: !prev.isOpen }));
      setEditForm(prev => ({ ...prev, isOpen: !prev.isOpen }));
    } catch { alert('Error updating recruitment status'); }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.put(`${API}/teams/${team._id}`, {
        ...editForm,
        requiredInterests: editForm.requiredInterests.split(',').map(i => i.trim()).filter(Boolean)
      }, { headers });
      setTeam(res.data);
      syncEditForm(res.data);
      setShowEditModal(false);
    } catch { alert('Error saving team updates'); }
  };

  const fetchCandidates = async (query = '') => {
    const res = await axios.get(`${API}/teams/${team._id}/candidates${query ? `?search=${encodeURIComponent(query)}` : ''}`, { headers });
    setCandidates((res.data || []).filter(c => !c.role || c.role === 'student'));
  };

  const openInviteModal = async () => {
    setShowInviteModal(true);
    setCandidateSearch('');
    setLoadingCandidates(true);
    try { await fetchCandidates(); }
    catch { alert('Error fetching candidate students'); }
    finally { setLoadingCandidates(false); }
  };

  const handleSearchCandidates = async (q) => {
    setCandidateSearch(q);
    try { await fetchCandidates(q); } catch (err) { console.error(err); }
  };

  const handleSendInvite = async (studentId) => {
    try {
      await axios.post(`${API}/teams/${team._id}/invite`, { studentId }, { headers });
      setCandidates(prev => prev.filter(c => c._id !== studentId));
      fetchTeam();
      alert('Invitation sent successfully!');
    } catch (err) { alert(err.response?.data?.message || 'Failed to send invitation'); }
  };

  const handleLeaveTeam = async () => {
    if (!window.confirm(`Are you sure you want to leave "${team.name}"?`)) return;
    try {
      await leaveTeamApi(team._id);
      alert('You have left the team.');
      navigate('/', { replace: true });
    } catch (err) { alert(err.response?.data?.message || 'Failed to leave team'); }
  };

  const handleRemoveMember = async (memberId, memberName) => {
    if (!window.confirm(`Remove ${memberName || 'this student'} from the team?`)) return;
    try {
      await removeTeamMemberApi(team._id, memberId);
      setAlertMsg({ type: 'success', text: `${memberName || 'Member'} removed from the team.` });
      fetchTeam();
    } catch (err) { alert(err.response?.data?.message || 'Failed to remove member'); }
  };

  if (loading) return <div className="text-center py-12 text-slate-400 text-sm">Validating workspace access...</div>;
  if (!team) return null;

  const isLeader = (team.creator?._id || team.creator) === user._id;
  const teamSkillsLower = (team.requiredSkills || []).map(s => s.trim().toLowerCase());

  return (
    <div className="max-w-7xl mx-auto space-y-4 pb-12">
      <div className="flex justify-between items-center gap-4">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-slate-200 cursor-pointer">
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
        <div className="flex-1 max-w-md"><AlertBanner alert={alertMsg} onClose={() => setAlertMsg(null)} /></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* Vibrant Team Hero Card */}
          <div className="relative overflow-hidden rounded-3xl border border-blue-500/25 bg-gradient-to-br from-blue-950/90 via-indigo-950/75 to-slate-900 p-6 shadow-2xl shadow-blue-950/40 space-y-4">
            <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-cyan-500/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-20 h-52 w-52 rounded-full bg-purple-600/20 blur-3xl" />

            <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight bg-gradient-to-r from-white via-blue-100 to-cyan-200 bg-clip-text text-transparent">{team.name}</h1>
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${isLeader ? 'bg-purple-950/80 text-purple-300 border-purple-700/60' : 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'}`}>
                    {isLeader ? 'Team Leader' : 'Team Member'}
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <span className="bg-indigo-950/70 text-indigo-300 px-2.5 py-0.5 rounded-md border border-indigo-700/50 flex items-center gap-1 font-medium">
                    <Calendar size={12} /> {team.eventName || 'General Project'}
                  </span>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${team.isOpen ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60' : 'bg-rose-950/70 text-rose-300 border-rose-800/60'}`}>
                    {team.isOpen ? 'Recruiting' : 'Closed'}
                  </span>
                  {team.registeredEvent && (
                    <span className="text-[10px] font-bold bg-cyan-950/80 text-cyan-300 border border-cyan-700/60 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                      <CheckCircle size={10} /> Registered
                    </span>
                  )}
                </div>
              </div>

              {isLeader ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <button onClick={openInviteModal} className="bg-gradient-to-r from-purple-600/30 to-indigo-600/30 hover:from-purple-600 hover:to-indigo-600 text-purple-200 hover:text-white border border-purple-500/40 text-xs font-semibold py-2 px-3 rounded-xl flex items-center gap-1.5 cursor-pointer transition-all"><UserPlus size={14} /> Invite</button>
                  <button onClick={() => setShowEditModal(true)} className="bg-slate-900/70 hover:bg-slate-800 text-slate-200 text-xs font-semibold py-2 px-3 rounded-xl border border-slate-700/80 flex items-center gap-1.5 cursor-pointer transition-all"><Settings size={14} /> Edit</button>
                  <button onClick={handleToggleRecruitment} className="flex items-center gap-1.5 bg-slate-900/70 px-3 py-1.5 rounded-xl border border-slate-700/80 text-xs text-slate-200 cursor-pointer">
                    Recruiting {team.isOpen ? <ToggleRight size={22} className="text-emerald-400" /> : <ToggleLeft size={22} className="text-slate-500" />}
                  </button>
                </div>
              ) : (
                <button onClick={handleLeaveTeam} className="bg-red-950/50 text-red-300 border border-red-700/60 hover:bg-red-900/70 text-xs font-semibold py-2 px-3.5 rounded-xl flex items-center gap-1.5 cursor-pointer transition-all">
                  <LogOut size={14} /> Leave Team
                </button>
              )}
            </div>

            <div className={`relative z-10 border p-3.5 rounded-2xl flex items-center justify-between gap-3 flex-wrap backdrop-blur-xs ${
              team.registeredEvent
                ? 'bg-emerald-950/40 border-emerald-500/30'
                : 'bg-slate-950/50 border-blue-400/20'
            }`}>
              <div className="flex items-center gap-2.5 text-xs">
                <div className={`p-2 rounded-xl border ${team.registeredEvent ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300' : 'bg-blue-500/15 border-blue-400/30 text-blue-300'}`}>
                  <Award size={17} />
                </div>
                <div>
                  <div className="font-bold text-slate-100">{team.registeredEvent ? `Event: ${team.eventName}` : 'Official Event Registration'}</div>
                  <div className="text-[11px] text-slate-300/80">{team.registeredEvent ? 'Registered for this competition.' : 'Register for a published event or hackathon.'}</div>
                </div>
              </div>
              {isLeader && (team.registeredEvent ? (
                <button onClick={() => handleUnregisterEvent(team.registeredEvent._id || team.registeredEvent)} className="px-3 py-1.5 bg-red-950/60 hover:bg-red-900/70 border border-red-700/60 text-red-200 text-xs font-semibold rounded-xl cursor-pointer transition-all">Unregister</button>
              ) : (
                <button onClick={openEventModal} className="px-3.5 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl cursor-pointer shadow-md shadow-blue-600/25 transition-all">Register Event</button>
              ))}
            </div>

            <p className="relative z-10 text-sm text-slate-200/90 leading-relaxed">{team.description}</p>

            <div className="relative z-10 grid md:grid-cols-2 gap-4 pt-3 border-t border-white/10">
              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5"><Code size={13} className="text-cyan-400" /> Required Skills</h4>
                <TagList items={team.requiredSkills} tone="blue" emptyText="None specified" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5"><Sparkles size={13} className="text-amber-400" /> Required Interests</h4>
                <TagList items={team.requiredInterests} tone="amber" emptyText="None specified" />
              </div>
            </div>
          </div>

          {/* Vibrant Members Roster Card */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-3 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2"><Users size={18} className="text-cyan-400" /> Members ({(team.members?.length || 0) + (team.invitations?.length || 0)})</h3>
              <span className="text-[11px] font-semibold bg-slate-800/80 border border-slate-700/70 text-slate-300 px-2.5 py-0.5 rounded-full">{team.members?.length || 0} active • {team.invitations?.length || 0} invited</span>
            </div>

            {team.members?.map(m => {
              const memberIsLeader = (m._id || m) === (team.creator?._id || team.creator);
              return (
                <div key={m._id} className="bg-slate-800/50 hover:bg-slate-800/80 border border-slate-800 hover:border-blue-500/30 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-all">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-9 h-9 rounded-xl font-bold flex items-center justify-center text-xs shrink-0 border ${
                      memberIsLeader
                        ? 'bg-gradient-to-br from-purple-500/30 to-indigo-500/30 border-purple-400/30 text-purple-200'
                        : 'bg-gradient-to-br from-blue-500/30 to-cyan-500/30 border-blue-400/30 text-blue-200'
                    }`}>{m.name?.charAt(0).toUpperCase()}</div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                        <span className="truncate">{m.name}</span>
                        {memberIsLeader && <span className="text-[10px] bg-purple-950/80 text-purple-300 border border-purple-700/60 px-1.5 py-0.5 rounded-full font-bold flex items-center gap-1"><Crown size={9} /> Leader</span>}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1 truncate"><Mail size={10} /> {m.email}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap sm:justify-end">
                    <TagList items={m.skills} tone="slate" />
                    {isLeader && !memberIsLeader && (
                      <button onClick={() => handleRemoveMember(m._id, m.name)} className="bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-800/60 text-xs font-semibold py-1 px-2.5 rounded-xl flex items-center gap-1 cursor-pointer transition-all">
                        <UserMinus size={12} /> Remove
                      </button>
                    )}
                    {!isLeader && m._id === user._id && (
                      <button onClick={handleLeaveTeam} className="bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-800/60 text-xs font-semibold py-1 px-2.5 rounded-xl flex items-center gap-1 cursor-pointer transition-all">
                        <LogOut size={12} /> Leave
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {team.invitations?.map(inv => (
              <div key={inv._id || inv} className="bg-slate-800/25 border border-dashed border-amber-700/40 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-400/30 text-amber-300 font-bold flex items-center justify-center text-xs shrink-0">{inv.name ? inv.name.charAt(0).toUpperCase() : '?'}</div>
                  <div>
                    <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                      {inv.name || 'Invited Student'}
                      <span className="text-[10px] bg-amber-950/70 text-amber-300 border border-amber-700/50 px-1.5 py-0.5 rounded-full flex items-center gap-1"><Clock size={9} /> Invited</span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-1"><Mail size={10} /> {inv.email}</div>
                  </div>
                </div>
                <TagList items={inv.skills} tone="slate" />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <TeamChat teamId={team._id} user={user} />
        </div>
      </div>

      {showEventModal && (
        <Modal title="Register Team for Event" subtitle={<>Choose an event for <b className="text-white">{team.name}</b></>} icon={Award} onClose={() => setShowEventModal(false)}
          footer={<button onClick={() => setShowEventModal(false)} className="px-4 py-2 text-xs text-slate-400 hover:bg-slate-800 rounded-xl cursor-pointer">Close</button>}
        >
          {loadingEvents ? (
            <div className="text-center py-8 text-xs text-slate-400">Loading active events...</div>
          ) : activeEvents.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">No active events available.</div>
          ) : activeEvents.map(ev => {
            const registered = (ev.registeredTeams || []).some(t => (t._id || t) === team._id);
            const overLimit = ev.type === 'team' && team.members.length > ev.maxTeamSize;
            return (
              <div key={ev._id} className="bg-slate-800/60 border border-slate-800 p-4 rounded-xl space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-blue-400">{ev.category}</span>
                    <h4 className="text-sm font-bold text-white">{ev.title}</h4>
                    <p className="text-[11px] text-slate-400">Host: {ev.organisation?.name || 'Organisation'}</p>
                  </div>
                  {registered ? (
                    <span className="text-xs bg-emerald-950 text-emerald-400 border border-emerald-800 px-2.5 py-1 rounded-xl font-semibold flex items-center gap-1"><CheckCircle size={12} /> Registered</span>
                  ) : (
                    <button onClick={() => handleRegisterEvent(ev._id)} disabled={registeringEventId === ev._id || overLimit} className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${overLimit ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500 text-white'}`}>
                      {registeringEventId === ev._id ? 'Registering...' : 'Register'}
                    </button>
                  )}
                </div>
                <div className="text-[11px] text-slate-300">{ev.eventDate} ({ev.mode}) · {ev.venue} · {ev.type === 'team' ? `Max ${ev.maxTeamSize}` : 'Individual'}</div>
                {overLimit && <div className="text-[11px] text-red-400 flex items-center gap-1"><AlertCircle size={12} /> Team exceeds max size ({ev.maxTeamSize}).</div>}
              </div>
            );
          })}
        </Modal>
      )}

      {showEditModal && (
        <Modal title="Edit Team" icon={Settings} onClose={() => setShowEditModal(false)}>
          <form onSubmit={handleEditSubmit} className="space-y-3">
            <input type="text" placeholder="Team Name" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} required className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-blue-500" />
            <input type="text" placeholder="Event / Hackathon Name" value={editForm.eventName} onChange={e => setEditForm({ ...editForm, eventName: e.target.value })} className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-blue-500" />
            <SkillSelect selectedSkills={editForm.requiredSkills} onChange={skills => setEditForm({ ...editForm, requiredSkills: skills })} theme="dark" label="Required Skills" placeholder="Search or type skills..." />
            <input type="text" placeholder="Required Interests (comma separated)" value={editForm.requiredInterests} onChange={e => setEditForm({ ...editForm, requiredInterests: e.target.value })} className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-blue-500" />
            <textarea placeholder="Description" value={editForm.description} onChange={e => setEditForm({ ...editForm, description: e.target.value })} required rows={3} className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-blue-500" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2 text-xs text-slate-400 hover:bg-slate-800 rounded-xl cursor-pointer">Cancel</button>
              <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold py-2 px-4 rounded-xl cursor-pointer">Save Changes</button>
            </div>
          </form>
        </Modal>
      )}

      {showInviteModal && (
        <Modal title="Invite Teammates" subtitle={<span className="flex items-center gap-1"><TrendingUp size={11} className="text-blue-400" /> Sorted by skill match</span>} icon={UserPlus} iconColor="text-purple-400" onClose={() => setShowInviteModal(false)}>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-slate-500" size={15} />
            <input type="text" placeholder="Search students by name, email, or skill..." value={candidateSearch} onChange={e => handleSearchCandidates(e.target.value)} className="w-full pl-9 pr-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-purple-500" />
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {loadingCandidates ? (
              <div className="text-center py-8 text-xs text-slate-500">Finding candidates...</div>
            ) : candidates.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500">No students available to invite.</div>
            ) : candidates.map(c => {
              const matched = teamSkillsLower.filter(s => (c.skills || []).map(x => x.trim().toLowerCase()).includes(s));
              return (
                <div key={c._id} className="bg-slate-800/50 border border-slate-800 p-3 rounded-xl flex justify-between items-start gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5 flex-wrap">
                      {c.name}
                      <span className="text-[9px] bg-blue-950/80 text-blue-400 border border-blue-800 px-1.5 py-0.5 rounded">Student</span>
                      {c.matchScore !== undefined && <MatchBadge score={c.matchScore} compact />}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">{c.email}</div>
                    {c.skills?.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {c.skills.map((s, idx) => {
                          const ok = teamSkillsLower.includes(s.trim().toLowerCase());
                          return <span key={idx} className={`text-[9px] px-1.5 py-0.5 rounded border flex items-center gap-0.5 ${ok ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/60' : 'bg-slate-800 text-slate-400 border-slate-700'}`}>{ok && <Check size={8} />}{s}</span>;
                        })}
                      </div>
                    )}
                    {teamSkillsLower.length > 0 && matched.length > 0 && <div className="text-[10px] text-emerald-400">✓ Matches {matched.length}/{teamSkillsLower.length} skills</div>}
                  </div>
                  <button onClick={() => handleSendInvite(c._id)} className="bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold py-1.5 px-3 rounded-xl flex items-center gap-1 cursor-pointer shrink-0"><Send size={12} /> Invite</button>
                </div>
              );
            })}
          </div>
        </Modal>
      )}
    </div>
  );
}
