import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Users, PlusCircle, Send, Calendar, CheckCircle, XCircle, Bell, Sparkles, Code, Shield, Mail, Crown, ArrowRight, Award, AlertCircle, Check, TrendingUp, X } from 'lucide-react';
import { registerTeamForEvent } from '../services/api';
import SkillSelect from './SkillSelect';
import { computeMatchScore, MatchBadge, MatchBar, Modal, AlertBanner, EventMetaGrid, TagList } from './ui';

const API = 'http://localhost:5000/api';
const EMPTY_FORM = { name: '', eventName: '', description: '', requiredSkills: [], requiredInterests: '' };

export default function Teams({ user }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('my-teams');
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

      {(myInvitations.length > 0 || incomingRequests.length > 0) && (
        <div className="grid md:grid-cols-2 gap-3">
          {myInvitations.length > 0 && (
            <div className="bg-emerald-950/30 border border-emerald-800/60 p-3.5 rounded-2xl space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs"><Mail size={15} /> Direct Invitations ({myInvitations.length})</div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {myInvitations.map(team => (
                  <button key={team._id} onClick={() => setSelectedInvite(team)} className="bg-slate-900 hover:bg-slate-800 border border-emerald-800/40 px-3 py-1.5 rounded-xl text-left shrink-0 cursor-pointer">
                    <div className="text-xs font-bold text-slate-200">{team.name}</div>
                    <div className="text-[11px] text-slate-400">By {team.creator?.name}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
          {incomingRequests.length > 0 && (
            <div className="bg-amber-950/30 border border-amber-800/60 p-3.5 rounded-2xl space-y-2">
              <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs"><Bell size={15} /> Pending Join Requests ({incomingRequests.length})</div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {incomingRequests.map(({ student, team }) => (
                  <button key={`${team._id}-${student._id}`} onClick={() => setSelectedRequest({ student, team })} className="bg-slate-900 hover:bg-slate-800 border border-amber-800/40 px-3 py-1.5 rounded-xl text-left shrink-0 cursor-pointer">
                    <div className="text-xs font-bold text-slate-200">{student.name}</div>
                    <div className="text-[11px] text-slate-400">For {team.name}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800">
        <div className="flex gap-1 sm:gap-2 overflow-x-auto max-w-full">
          {[
            ['my-teams', Shield, `My Teams (${myTeams.length})`],
            ['discover-teams', Users, `Discover (${discoverTeams.length})`],
            ['events', Award, `Events (${officialEvents.length})`]
          ].map(([key, Icon, label]) => (
            <button key={key} onClick={() => setActiveTab(key)} className={`pb-3 px-3 sm:px-4 text-xs sm:text-sm font-bold flex items-center gap-1.5 sm:gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === key ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}>
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>
        <button onClick={() => setShowCreateModal(true)} className="mb-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs py-2 px-4 rounded-xl flex items-center gap-1.5 cursor-pointer">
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
                <div key={team._id} onClick={() => navigate(`/teams/${team._id}`)} className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between cursor-pointer hover:border-slate-700 transition-all group">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-base font-bold text-slate-100 group-hover:text-blue-400 truncate">{team.name}</h4>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 ${isCreator ? 'bg-purple-950/60 text-purple-400 border-purple-900/50' : 'bg-emerald-950/60 text-emerald-400 border-emerald-900/50'}`}>
                        {isCreator ? 'Leader' : 'Member'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-2 flex-wrap">
                      <span className="bg-slate-800 px-2 py-0.5 rounded border border-slate-700 flex items-center gap-1"><Calendar size={11} /> {team.eventName || 'General Project'}</span>
                      <span>• {team.members?.length || 1} members</span>
                      <span className={team.isOpen ? 'text-emerald-400' : 'text-rose-400'}>• {team.isOpen ? 'Recruiting' : 'Closed'}</span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2">{team.description}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-800 flex justify-between items-center text-xs">
                    <span className="text-[11px] text-slate-500">Enter workspace</span>
                    <span className="text-blue-400 font-semibold flex items-center gap-1">Open <ArrowRight size={13} /></span>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {activeTab === 'discover-teams' && (
        <div className="space-y-3">
          {!user.skills?.length && (
            <div className="bg-amber-950/40 border border-amber-800/60 p-3.5 rounded-xl flex items-center gap-2.5 text-xs text-amber-300">
              <AlertCircle size={16} className="shrink-0" />
              <span>Add your skills in <a href="/profile" className="underline font-semibold">Profile</a> to see personalized skill match scores.</span>
            </div>
          )}
          {discoverTeams.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">No active teams available for joining right now.</div>
          ) : discoverTeams.map(team => {
            const isPending = team.requests?.some(r => (r._id || r) === user._id);
            const score = team.matchScore ?? computeMatchScore(user, team).score;
            return (
              <div key={team._id} onClick={() => setSelectedDiscoverTeam(team)} className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-3 cursor-pointer hover:border-slate-700 transition-all group">
                <div className="flex justify-between items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-base font-bold text-slate-100 group-hover:text-blue-400">{team.name}</h4>
                      <span className="text-[11px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded border border-slate-700 flex items-center gap-1"><Calendar size={11} /> {team.eventName || 'General Project'}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">{team.description}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0" onClick={e => e.stopPropagation()}>
                    <MatchBadge score={score} />
                    <button onClick={(e) => handleJoin(team._id, e)} disabled={isPending} className={`text-xs font-medium py-1.5 px-3 rounded-xl flex items-center gap-1.5 cursor-pointer ${
                      isPending ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700' : 'bg-blue-600/20 text-blue-400 border border-blue-600/30 hover:bg-blue-600 hover:text-white'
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
              <div key={ev._id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-950 text-blue-400 border border-blue-900/60">{ev.category || 'Hackathon'}</span>
                      <h3 className="text-lg font-bold text-white mt-1">{ev.title}</h3>
                      <p className="text-xs text-slate-400">Host: <b className="text-slate-200">{ev.organisation?.name || 'Organization'}</b></p>
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 shrink-0">{ev.registeredTeams?.length || 0} Team(s)</span>
                  </div>
                  <p className="text-xs text-slate-300 line-clamp-2">{ev.description}</p>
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
        const { score } = computeMatchScore(selectedRequest.student, selectedRequest.team);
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
            <div className="flex justify-between items-center">
              <div><div className="text-sm font-bold text-slate-200">{selectedRequest.student.name}</div><div className="text-xs text-slate-400">{selectedRequest.student.email}</div></div>
              <MatchBadge score={score} />
            </div>
            <MatchBar score={score} />
            <div className="space-y-1.5">
              <h5 className="text-xs font-semibold uppercase text-slate-500 flex items-center gap-1"><Code size={13} /> Skills</h5>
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
