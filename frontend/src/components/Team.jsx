import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Users, PlusCircle, Send, Calendar, CheckCircle, XCircle, Bell, Sparkles, Code, Shield, Mail, Crown, ArrowRight, Award, AlertCircle, Check, TrendingUp, X } from 'lucide-react';
import { registerTeamForEvent, API_URL as API } from '../services/api';
import SkillSelect from './SkillSelect';
import { computeMatchScore, MatchBadge, MatchBar, Modal, AlertBanner, EventMetaGrid, TagList } from './ui';

const EMPTY_FORM = { name: '', eventName: '', description: '', requiredSkills: [], requiredInterests: '' };

export default function Teams({ user }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab = ['my-teams', 'discover-teams', 'events'].includes(tabParam) ? tabParam : 'my-teams';
  const [myTeams, setMyTeams] = useState([]);
  const [discoverTeams, setDiscoverTeams] = useState([]);
  const [myInvitations, setMyInvitations] = useState([]);
  const [officialEvents, setOfficialEvents] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedDiscoverTeam, setSelectedDiscoverTeam] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [selectedInvite, setSelectedInvite] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [registerTeamId, setRegisterTeamId] = useState('');
  const [registering, setRegistering] = useState(false);
  const [alert, setAlert] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const headers = { Authorization: `Bearer ${user.token}` };
  const showAlert = (type, message) => { setAlert({ type, message }); setTimeout(() => setAlert(null), 4000); };

  const fetchData = async () => {
    try {
      const [teamsRes, invitesRes, eventsRes] = await Promise.all([
        axios.get(`${API}/teams`, { headers }),
        axios.get(`${API}/teams/invitations/me`, { headers }),
        axios.get(`${API}/events`, { headers })
      ]);
      setMyTeams(teamsRes.data.myTeams || []);
      setDiscoverTeams(teamsRes.data.discoverTeams || []);
      setMyInvitations(invitesRes.data || []);
      setOfficialEvents(eventsRes.data || []);
    } catch (err) {
      console.error('Failed to fetch dashboard data', err);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/teams`, {
        ...form,
        eventName: form.eventName.trim() || 'General Project',
        requiredInterests: form.requiredInterests.split(',').map(i => i.trim()).filter(Boolean)
      }, { headers });
      setForm(EMPTY_FORM);
      setShowCreateModal(false);
      fetchData();
      showAlert('success', 'Team published successfully!');
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Error creating team');
    }
  };

  const handleJoin = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      await axios.post(`${API}/teams/${id}/join`, {}, { headers });
      showAlert('success', 'Join request sent!');
      fetchData();
      setSelectedDiscoverTeam(null);
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Failed to send request');
    }
  };

  const handleRequestAction = async (teamId, applicantId, action) => {
    try {
      await axios.post(`${API}/teams/requests/action`, { teamId, applicantId, action }, { headers });
      setSelectedRequest(null);
      fetchData();
    } catch { showAlert('error', 'Error updating request'); }
  };

  const handleInviteAction = async (teamId, action) => {
    try {
      await axios.post(`${API}/teams/invitations/action`, { teamId, action }, { headers });
      setSelectedInvite(null);
      fetchData();
    } catch { showAlert('error', 'Error responding to invitation'); }
  };

  const handleRegisterEvent = async () => {
    if (!registerTeamId || !selectedEvent) return;
    try {
      setRegistering(true);
      const res = await registerTeamForEvent(selectedEvent._id, registerTeamId);
      showAlert('success', res.data.message);
      setSelectedEvent(null);
      fetchData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Failed to register team');
    } finally { setRegistering(false); }
  };

  const myLedTeams = myTeams.filter(t => (t.creator?._id || t.creator) === user._id);
  const incomingRequests = myLedTeams.flatMap(t => (t.requests || []).map(student => ({ student, team: t })));
  const userSkillsLower = (user.skills || []).map(s => s.trim().toLowerCase());
  const userInterestsLower = (user.interests || []).map(i => i.trim().toLowerCase());

  const skillChips = (skills = [], compareSet = userSkillsLower, showMiss = true) => (
    <div className="flex gap-1.5 flex-wrap">
      {skills.map((s, idx) => {
        const has = compareSet.includes(s.trim().toLowerCase());
        return (
          <span key={idx} className={`text-xs px-2.5 py-0.5 rounded-lg font-medium border flex items-center gap-1 ${
            has ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/60'
              : showMiss ? 'bg-red-950/50 text-red-400 border-red-900/50'
              : 'bg-slate-800 text-slate-400 border-slate-700'
          }`}>
            {has ? <Check size={10} /> : showMiss ? <X size={10} /> : null} {s}
          </span>
        );
      })}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      <AlertBanner alert={alert} onClose={() => setAlert(null)} />

      {!user.skills?.length && (
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="w-full text-left relative overflow-hidden rounded-3xl border border-blue-500/30 hover:border-cyan-400/50 bg-gradient-to-br from-blue-950/90 via-indigo-950/75 to-slate-900 p-5 sm:p-6 shadow-2xl shadow-blue-950/40 transition-all cursor-pointer group"
        >
          <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-cyan-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-16 h-44 w-44 rounded-full bg-purple-600/20 blur-3xl" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                <Sparkles size={11} /> Action Needed
              </span>
              <h3 className="text-lg sm:text-xl font-black bg-gradient-to-r from-white via-blue-100 to-cyan-200 bg-clip-text text-transparent">
                Add your skills to unlock smart team matching
              </h3>
              <p className="text-xs text-slate-300/90">
                Click here to update your profile so teams can see your match score and invite you.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-transparent group-hover:bg-white/10 text-cyan-200 border border-cyan-400/40 group-hover:border-cyan-300 text-xs font-bold shrink-0 transition-all">
              Go to Profile <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
        </button>
      )}

      {(myInvitations.length > 0 || incomingRequests.length > 0) && (
        <div className={`grid gap-4 ${myInvitations.length > 0 && incomingRequests.length > 0 ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
          {myInvitations.length > 0 && (
            <div className="relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/90 via-teal-950/70 to-slate-900 p-5 sm:p-6 shadow-2xl shadow-emerald-950/40 space-y-4">
              <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-emerald-400/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-16 -left-16 h-44 w-44 rounded-full bg-cyan-500/15 blur-3xl" />
              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    <Mail size={11} /> Direct Invitations
                  </span>
                  <h3 className="text-base sm:text-lg font-black bg-gradient-to-r from-white via-emerald-100 to-cyan-200 bg-clip-text text-transparent">
                    You&apos;ve been invited to join {myInvitations.length} team{myInvitations.length !== 1 ? 's' : ''}
                  </h3>
                </div>
                <div className="rounded-2xl border border-emerald-400/25 bg-slate-950/50 backdrop-blur-xs px-3.5 py-2 text-center shrink-0">
                  <div className="text-lg font-black text-emerald-300 leading-none">{myInvitations.length}</div>
                  <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mt-1">New</div>
                </div>
              </div>
              <div className="relative z-10 grid sm:grid-cols-2 gap-2.5">
                {myInvitations.map(team => (
                  <button
                    key={team._id}
                    onClick={() => setSelectedInvite(team)}
                    className="bg-slate-950/50 hover:bg-slate-900/80 backdrop-blur-xs border border-emerald-400/20 hover:border-emerald-400/50 p-3 rounded-xl text-left transition-all flex items-center justify-between gap-3 cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500/30 to-cyan-500/30 border border-emerald-400/30 text-emerald-200 font-bold flex items-center justify-center text-xs shrink-0">
                        {team.name?.charAt(0).toUpperCase() || 'T'}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate group-hover:text-emerald-300 transition-colors">{team.name}</div>
                        <div className="text-[11px] text-slate-300/80 truncate">By {team.creator?.name || 'Leader'}</div>
                      </div>
                    </div>
                    <ArrowRight size={14} className="text-emerald-400/70 group-hover:text-emerald-300 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))}
              </div>
            </div>
          )}
          {incomingRequests.length > 0 && (
            <div className="relative overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-br from-amber-950/90 via-orange-950/65 to-slate-900 p-5 sm:p-6 shadow-2xl shadow-amber-950/40 space-y-4">
              <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-amber-400/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-16 -left-16 h-44 w-44 rounded-full bg-rose-500/15 blur-3xl" />
              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    <Bell size={11} /> Pending Join Requests
                  </span>
                  <h3 className="text-base sm:text-lg font-black bg-gradient-to-r from-white via-amber-100 to-orange-200 bg-clip-text text-transparent">
                    {incomingRequests.length} student{incomingRequests.length !== 1 ? 's' : ''} requested to join
                  </h3>
                </div>
                <div className="rounded-2xl border border-amber-400/25 bg-slate-950/50 backdrop-blur-xs px-3.5 py-2 text-center shrink-0">
                  <div className="text-lg font-black text-amber-300 leading-none">{incomingRequests.length}</div>
                  <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mt-1">Pending</div>
                </div>
              </div>
              <div className="relative z-10 grid sm:grid-cols-2 gap-2.5">
                {incomingRequests.map(({ student, team }) => {
                  const reqScore = student.matchScore ?? computeMatchScore(student, team).score;
                  return (
                    <button
                      key={`${team._id}-${student._id}`}
                      onClick={() => setSelectedRequest({ student, team })}
                      className="bg-slate-950/50 hover:bg-slate-900/80 backdrop-blur-xs border border-amber-400/20 hover:border-amber-400/50 p-3 rounded-xl text-left transition-all flex items-center justify-between gap-2.5 cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500/30 to-orange-500/30 border border-amber-400/30 text-amber-200 font-bold flex items-center justify-center text-xs shrink-0">
                          {student.name?.charAt(0).toUpperCase() || 'S'}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate group-hover:text-amber-300 transition-colors">{student.name}</div>
                          <div className="text-[11px] text-slate-300/80 truncate">For <span className="text-slate-100">{team.name}</span></div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <MatchBadge score={reqScore} compact />
                        <ArrowRight size={14} className="text-amber-400/70 group-hover:text-amber-300 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <h2 className="text-lg sm:text-xl font-bold text-slate-100 flex items-center gap-2">
          {activeTab === 'my-teams' && <><Shield size={19} className="text-blue-400" /> My Teams ({myTeams.length})</>}
          {activeTab === 'discover-teams' && <><Users size={19} className="text-blue-400" /> Discover Teams ({discoverTeams.length})</>}
          {activeTab === 'events' && <><Award size={19} className="text-blue-400" /> Explore Events ({officialEvents.length})</>}
        </h2>
        <button onClick={() => setShowCreateModal(true)} className="bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs py-2 px-4 rounded-xl flex items-center gap-1.5 cursor-pointer">
          <PlusCircle size={15} /> Create Team
        </button>
      </div>

      {activeTab === 'my-teams' && (
        myTeams.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-400 space-y-3">
            <Users size={32} className="mx-auto text-slate-600" />
            <p>You are not part of any teams yet.</p>
            <button onClick={() => setShowCreateModal(true)} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl cursor-pointer">+ Create Your First Team</button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {myTeams.map(team => {
              const isCreator = (team.creator?._id || team.creator) === user._id;
              return (
                <div key={team._id} onClick={() => navigate(`/teams/${team._id}`)} className="relative overflow-hidden bg-slate-900 border border-slate-800 hover:border-blue-500/50 p-5 rounded-2xl flex flex-col justify-between cursor-pointer transition-all hover:shadow-xl hover:shadow-blue-950/50 group">
                  <div className={`absolute top-0 left-0 right-0 h-1 ${team.isOpen ? 'bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400' : 'bg-gradient-to-r from-rose-500/80 to-slate-700'}`} />
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-base font-bold text-slate-100 group-hover:text-cyan-300 transition-colors truncate">{team.name}</h4>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${isCreator ? 'bg-purple-950/80 text-purple-300 border-purple-700/60' : 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'}`}>
                        {isCreator ? 'Leader' : 'Member'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-2 flex-wrap">
                      <span className="bg-indigo-950/60 text-indigo-300 px-2.5 py-0.5 rounded-md border border-indigo-800/50 flex items-center gap-1 font-medium"><Calendar size={11} /> {team.eventName || 'General Project'}</span>
                      <span>{team.members?.length || 1} member{(team.members?.length || 1) !== 1 ? 's' : ''}</span>
                      <span className={team.isOpen ? 'text-emerald-400' : 'text-rose-400'}>• {team.isOpen ? 'Recruiting' : 'Closed'}</span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{team.description}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-800/80 flex justify-between items-center text-xs">
                    <span className="text-[11px] text-slate-500">Enter workspace</span>
                    <span className="text-cyan-400 font-semibold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">Open <ArrowRight size={13} /></span>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {activeTab === 'discover-teams' && (
        <div className="space-y-3">
          {discoverTeams.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">No active teams available for joining right now.</div>
          ) : discoverTeams.map(team => {
            const isPending = team.requests?.some(r => (r._id || r) === user._id);
            const score = team.matchScore ?? computeMatchScore(user, team).score;
            return (
              <div key={team._id} onClick={() => setSelectedDiscoverTeam(team)} className="relative overflow-hidden bg-slate-900 border border-slate-800 hover:border-blue-500/50 p-5 rounded-2xl space-y-3 cursor-pointer transition-all hover:shadow-xl hover:shadow-blue-950/50 group">
                <div className={`absolute top-0 left-0 right-0 h-1 ${score >= 80 ? 'bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-500' : score >= 50 ? 'bg-gradient-to-r from-blue-500 via-indigo-400 to-cyan-400' : 'bg-gradient-to-r from-slate-600 to-slate-800'}`} />
                <div className="flex justify-between items-start gap-3 pt-1">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-base font-bold text-slate-100 group-hover:text-cyan-300 transition-colors">{team.name}</h4>
                      <span className="text-[11px] bg-indigo-950/60 text-indigo-300 px-2.5 py-0.5 rounded-md border border-indigo-800/50 flex items-center gap-1 font-medium"><Calendar size={11} /> {team.eventName || 'General Project'}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">{team.description}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0" onClick={e => e.stopPropagation()}>
                    <MatchBadge score={score} />
                    <button onClick={(e) => handleJoin(team._id, e)} disabled={isPending} className={`text-xs font-semibold py-1.5 px-3 rounded-xl flex items-center gap-1.5 cursor-pointer transition-all ${
                      isPending ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700' : 'bg-gradient-to-r from-blue-600/30 to-indigo-600/30 text-blue-200 border border-blue-500/40 hover:from-blue-600 hover:to-indigo-600 hover:text-white'
                    }`}>
                      <Send size={12} /> {isPending ? 'Requested' : 'Join'}
                    </button>
                  </div>
                </div>
                <MatchBar score={score} />
                {team.requiredSkills?.length > 0 && skillChips(team.requiredSkills)}
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'events' && (
        officialEvents.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-400">No active organization events published yet.</div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {officialEvents.map(ev => (
              <div key={ev._id} className="relative overflow-hidden bg-slate-900 border border-slate-800 hover:border-purple-500/50 rounded-2xl p-5 space-y-3 flex flex-col justify-between transition-all hover:shadow-xl hover:shadow-purple-950/50 group">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-400" />
                <div className="space-y-2.5 pt-1">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-950/80 text-purple-300 border border-purple-700/60">{ev.category || 'Hackathon'}</span>
                      <h3 className="text-lg font-bold text-white mt-1.5 group-hover:text-purple-300 transition-colors">{ev.title}</h3>
                      <p className="text-xs text-slate-400">Host: <b className="text-slate-200">{ev.organisation?.name || 'Organization'}</b></p>
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-950/70 border border-emerald-700/50 text-emerald-300 shrink-0">{ev.registeredTeams?.length || 0} Team(s)</span>
                  </div>
                  <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">{ev.description}</p>
                  <EventMetaGrid event={ev} />
                  <p className="text-[11px] text-slate-400"><b className="text-slate-300">Eligibility:</b> {ev.eligibility}</p>
                </div>
                <div className="pt-3 border-t border-slate-800 flex justify-end">
                  <button onClick={() => { setSelectedEvent(ev); setRegisterTeamId(myLedTeams[0]?._id || ''); }} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer">
                    <Award size={14} /> Register Team
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {selectedEvent && (
        <Modal title="Register Team" subtitle={<>Event: <b className="text-white">{selectedEvent.title}</b></>} icon={Award} onClose={() => setSelectedEvent(null)} maxWidth="max-w-md"
          footer={myLedTeams.length > 0 && (
            <>
              <button onClick={() => setSelectedEvent(null)} className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-semibold rounded-xl cursor-pointer">Cancel</button>
              <button onClick={handleRegisterEvent} disabled={registering || !registerTeamId} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-60">
                {registering ? 'Registering...' : 'Confirm Registration'}
              </button>
            </>
          )}
        >
          {myLedTeams.length === 0 ? (
            <div className="p-3.5 bg-amber-950/50 border border-amber-800/60 rounded-xl text-amber-300 text-xs space-y-1">
              <div className="font-bold flex items-center gap-1.5"><AlertCircle size={15} /> Team Leader Role Required</div>
              <p>Create a team first or ask your team leader to register.</p>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <select value={registerTeamId} onChange={(e) => setRegisterTeamId(e.target.value)} className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:border-blue-500">
                {myLedTeams.map(t => <option key={t._id} value={t._id}>{t.name} ({t.members?.length || 1} members)</option>)}
              </select>
              <p className="text-slate-400">Max Team Size: <b className="text-slate-200">{selectedEvent.maxTeamSize}</b> · {selectedEvent.mode} ({selectedEvent.venue})</p>
            </div>
          )}
        </Modal>
      )}

      {showCreateModal && (
        <Modal title="Create a New Team" icon={PlusCircle} onClose={() => setShowCreateModal(false)}>
          <form onSubmit={handleCreateTeam} className="space-y-3">
            <input type="text" placeholder="Team Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-blue-500" />
            <input type="text" placeholder="Event / Hackathon Name (default: General Project)" value={form.eventName} onChange={e => setForm({ ...form, eventName: e.target.value })} className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-blue-500" />
            <SkillSelect selectedSkills={form.requiredSkills} onChange={(skills) => setForm({ ...form, requiredSkills: skills })} theme="dark" label="Required Skills" placeholder="Search or type skills..." />
            <input type="text" placeholder="Required Interests (comma separated)" value={form.requiredInterests} onChange={e => setForm({ ...form, requiredInterests: e.target.value })} className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-blue-500" />
            <textarea placeholder="Project Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required rows={3} className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-blue-500" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 text-xs text-slate-400 hover:bg-slate-800 rounded-xl cursor-pointer">Cancel</button>
              <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold py-2 px-4 rounded-xl cursor-pointer">Publish Team</button>
            </div>
          </form>
        </Modal>
      )}

      {selectedDiscoverTeam && (() => {
        const score = selectedDiscoverTeam.matchScore ?? computeMatchScore(user, selectedDiscoverTeam).score;
        return (
          <Modal title={selectedDiscoverTeam.name} subtitle={<span className="text-blue-400 font-semibold flex items-center gap-1"><Calendar size={12} /> {selectedDiscoverTeam.eventName || 'General Project'}</span>} onClose={() => setSelectedDiscoverTeam(null)}
            footer={
              <>
                <button onClick={() => setSelectedDiscoverTeam(null)} className="px-4 py-2 text-xs text-slate-400 hover:bg-slate-800 rounded-xl cursor-pointer">Close</button>
                <button onClick={() => handleJoin(selectedDiscoverTeam._id)} className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-xl flex items-center gap-1.5 cursor-pointer"><Send size={13} /> Request to Join</button>
              </>
            }
          >
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs"><span className="text-slate-400 flex items-center gap-1"><TrendingUp size={13} className="text-blue-400" /> Skill Match</span><MatchBadge score={score} /></div>
              <MatchBar score={score} />
            </div>
            <p className="text-sm text-slate-300">{selectedDiscoverTeam.description}</p>
            {selectedDiscoverTeam.requiredSkills?.length > 0 && (
              <div className="space-y-1.5">
                <h5 className="text-xs font-semibold uppercase text-slate-500">Required Skills</h5>
                {skillChips(selectedDiscoverTeam.requiredSkills)}
              </div>
            )}
            {selectedDiscoverTeam.requiredInterests?.length > 0 && (
              <div className="space-y-1.5">
                <h5 className="text-xs font-semibold uppercase text-slate-500">Interests</h5>
                {skillChips(selectedDiscoverTeam.requiredInterests, userInterestsLower, false)}
              </div>
            )}
            <div className="space-y-1.5">
              <h5 className="text-xs font-semibold uppercase text-slate-500">Members ({selectedDiscoverTeam.members?.length || 0})</h5>
              {selectedDiscoverTeam.members?.map(m => {
                const leader = m._id === (selectedDiscoverTeam.creator?._id || selectedDiscoverTeam.creator);
                return (
                  <div key={m._id} className="flex items-center justify-between bg-slate-800/50 border border-slate-800 p-2.5 rounded-xl text-xs">
                    <span className="font-semibold text-slate-200 flex items-center gap-1.5">{m.name}{leader && <span className="text-[10px] bg-purple-950/80 text-purple-300 border border-purple-800/60 px-1.5 py-0.5 rounded font-bold flex items-center gap-1"><Crown size={9} /> Leader</span>}</span>
                    <span className="text-slate-400 text-[11px]">{m.email}</span>
                  </div>
                );
              })}
            </div>
          </Modal>
        );
      })()}

      {selectedInvite && (
        <Modal title="Team Invitation" subtitle={<span className="text-emerald-400">Invited to join {selectedInvite.name}</span>} onClose={() => setSelectedInvite(null)} maxWidth="max-w-md"
          footer={
            <>
              <button onClick={() => handleInviteAction(selectedInvite._id, 'reject')} className="flex-1 py-2 text-xs font-medium bg-red-950/60 text-red-400 border border-red-900/50 rounded-xl flex items-center justify-center gap-1 cursor-pointer"><XCircle size={14} /> Decline</button>
              <button onClick={() => handleInviteAction(selectedInvite._id, 'accept')} className="flex-1 py-2 text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl flex items-center justify-center gap-1 cursor-pointer"><CheckCircle size={14} /> Accept</button>
            </>
          }
        >
          <p className="text-xs text-slate-300"><b>Leader:</b> {selectedInvite.creator?.name} ({selectedInvite.creator?.email})</p>
          <p className="text-xs text-slate-300"><b>Event:</b> {selectedInvite.eventName || 'General Project'}</p>
          <p className="text-xs text-slate-300">{selectedInvite.description}</p>
        </Modal>
      )}

      {selectedRequest && (() => {
        const score = selectedRequest.student.matchScore ?? computeMatchScore(selectedRequest.student, selectedRequest.team).score;
        const skillMatches = selectedRequest.student.skillMatches || [];
        const teamSkills = (selectedRequest.team.requiredSkills || []).map(s => s.trim().toLowerCase());
        return (
          <Modal title="Member Request" subtitle={<>Applying for: <b className="text-white">{selectedRequest.team.name}</b></>} onClose={() => setSelectedRequest(null)} maxWidth="max-w-md"
            footer={
              <>
                <button onClick={() => handleRequestAction(selectedRequest.team._id, selectedRequest.student._id, 'reject')} className="flex-1 py-2 text-xs font-medium bg-red-950/60 text-red-400 border border-red-900/50 rounded-xl flex items-center justify-center gap-1 cursor-pointer"><XCircle size={14} /> Reject</button>
                <button onClick={() => handleRequestAction(selectedRequest.team._id, selectedRequest.student._id, 'accept')} className="flex-1 py-2 text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl flex items-center justify-center gap-1 cursor-pointer"><CheckCircle size={14} /> Accept</button>
              </>
            }
          >
            <div className="flex justify-between items-center gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold flex items-center justify-center text-xs shrink-0">
                  {selectedRequest.student.name?.charAt(0).toUpperCase() || 'S'}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-200 truncate">{selectedRequest.student.name}</div>
                  <div className="text-xs text-slate-400 truncate">{selectedRequest.student.email}</div>
                </div>
              </div>
              <MatchBadge score={score} />
            </div>
            <MatchBar score={score} />
            {skillMatches.length > 0 && (
              <div className="space-y-1.5">
                <h5 className="text-xs font-semibold uppercase text-slate-500 flex items-center gap-1"><TrendingUp size={13} className="text-blue-400" /> Skill Match Breakdown</h5>
                <div className="space-y-1">
                  {skillMatches.map((m, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs bg-slate-800/50 border border-slate-800 px-2.5 py-1.5 rounded-lg gap-2">
                      <span className="text-slate-300 truncate">
                        <b className="text-slate-100 capitalize">{m.requiredSkill}</b>
                        {m.matchedSkill && !m.exact && <span className="text-blue-400"> ← {m.matchedSkill}</span>}
                      </span>
                      <span className={`font-bold shrink-0 ${m.exact ? 'text-emerald-400' : m.score > 0 ? 'text-blue-400' : 'text-slate-500'}`}>
                        {m.exact ? 'Exact' : `${m.score}%`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="space-y-1.5">
              <h5 className="text-xs font-semibold uppercase text-slate-500 flex items-center gap-1"><Code size={13} /> Applicant Skills</h5>
              {selectedRequest.student.skills?.length > 0 ? skillChips(selectedRequest.student.skills, teamSkills, false) : <span className="text-xs text-slate-500">No skills listed</span>}
            </div>
            <div className="space-y-1.5">
              <h5 className="text-xs font-semibold uppercase text-slate-500 flex items-center gap-1"><Sparkles size={13} /> Interests</h5>
              <TagList items={selectedRequest.student.interests} tone="amber" emptyText="No interests listed" />
            </div>
          </Modal>
        );
      })()}
    </div>
  );
}
