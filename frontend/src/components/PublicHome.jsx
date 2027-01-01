import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getPublicTeams, getPublicEvents } from '../services/api';
import { Users, Award, Calendar, ArrowRight, Crown, Code, Sparkles, LogIn, PlusCircle, Building2, Lock } from 'lucide-react';
import { Modal, EventMetaGrid, TagList } from './ui';

export default function PublicHome() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'events' ? 'events' : 'teams';
  const [teams, setTeams] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);

  useEffect(() => {
    Promise.all([getPublicTeams(), getPublicEvents()])
      .then(([t, e]) => { setTeams(t.data || []); setEvents(e.data || []); })
      .catch(() => setError('Could not load teams and events right now.'))
      .finally(() => setLoading(false));
  }, []);

  const goLogin = (mode = 'login', role = 'student') =>
    navigate(mode === 'signup' ? `/login?mode=signup&role=${role}` : '/login');

  const recruitingCount = teams.filter(t => t.isOpen).length;

  return (
    <div className="max-w-7xl mx-auto space-y-7 pb-12">
      {/* Vibrant Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-blue-500/25 bg-gradient-to-br from-blue-950/90 via-indigo-950/75 to-slate-900 p-6 sm:p-9 shadow-2xl shadow-blue-950/40">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-purple-600/20 blur-3xl" />
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-48 w-96 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3.5 max-w-2xl">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
              <span className="bg-gradient-to-r from-white via-blue-100 to-cyan-300 bg-clip-text text-transparent">
                Build Dream Teams &amp; Join Live Events
              </span>
            </h1>
            <p className="text-sm text-slate-300/90 leading-relaxed max-w-xl">
              Explore active student teams and hackathons hosted by organizations.
              Sign in to unlock smart skill matching, join teams, or publish your own event.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button onClick={() => goLogin('signup', 'student')} className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer shadow-lg shadow-blue-600/30 transition-all">
                <Users size={15} /> Join a Team
              </button>
              <button onClick={() => goLogin('signup', 'organisation')} className="px-5 py-2.5 bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-white border border-emerald-400/40 text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer transition-all">
                <PlusCircle size={15} /> Publish an Event
              </button>
            </div>
          </div>

          {/* Live Highlight Pills */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
            <div className="rounded-2xl border border-blue-400/20 bg-slate-950/50 backdrop-blur-xs px-4 py-3.5 text-center">
              <div className="text-2xl font-black text-blue-300">{teams.length}</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">Teams</div>
            </div>
            <div className="rounded-2xl border border-emerald-400/20 bg-slate-950/50 backdrop-blur-xs px-4 py-3.5 text-center">
              <div className="text-2xl font-black text-emerald-300">{recruitingCount}</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">Open</div>
            </div>
            <div className="rounded-2xl border border-purple-400/20 bg-slate-950/50 backdrop-blur-xs px-4 py-3.5 text-center">
              <div className="text-2xl font-black text-purple-300">{events.length}</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">Events</div>
            </div>
          </div>
        </div>
      </section>

      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <h2 className="text-lg sm:text-xl font-bold text-slate-100 flex items-center gap-2">
          {activeTab === 'teams' ? (
            <><Users size={19} className="text-blue-400" /> All Teams ({teams.length})</>
          ) : (
            <><Award size={19} className="text-purple-400" /> Live Events ({events.length})</>
          )}
        </h2>
        <button onClick={() => goLogin()} className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5 cursor-pointer font-medium transition-colors">
          <Lock size={13} /> Sign in for skill matching &amp; actions
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="py-14 text-center text-sm text-slate-400">Loading teams and events...</div>
      ) : error ? (
        <div className="p-4 bg-red-950/40 border border-red-800/60 rounded-xl text-center text-sm text-red-300">{error}</div>
      ) : activeTab === 'teams' ? (
        teams.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-400">No teams available right now.</div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teams.map((team) => (
              <div
                key={team._id}
                onClick={() => setSelectedTeam(team)}
                className="relative overflow-hidden bg-slate-900 border border-slate-800 hover:border-blue-500/50 p-5 rounded-2xl flex flex-col justify-between cursor-pointer transition-all hover:shadow-xl hover:shadow-blue-950/50 group"
              >
                <div className={`absolute top-0 left-0 right-0 h-1 ${team.isOpen ? 'bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400' : 'bg-gradient-to-r from-rose-500/80 to-slate-700'}`} />
                <div className="space-y-3 pt-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-100 group-hover:text-cyan-300 transition-colors truncate">{team.name}</h3>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                      team.isOpen
                        ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'
                        : 'bg-rose-950/70 text-rose-300 border-rose-800/60'
                    }`}>
                      {team.isOpen ? 'Recruiting' : 'Closed'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-400">
                    <span className="bg-indigo-950/60 text-indigo-300 px-2.5 py-0.5 rounded-md border border-indigo-800/50 flex items-center gap-1 font-medium">
                      <Calendar size={11} /> {team.eventName || 'General Project'}
                    </span>
                    <span className="text-slate-400">{team.members?.length || 1} member{(team.members?.length || 1) !== 1 ? 's' : ''}</span>
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{team.description}</p>
                  <TagList items={team.requiredSkills} tone="blue" />
                </div>
                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-slate-400 flex items-center gap-2 truncate">
                    <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-500/30 to-purple-500/30 border border-blue-400/30 text-blue-200 font-bold flex items-center justify-center text-[10px] shrink-0">
                      {(team.creator?.name || 'S').charAt(0).toUpperCase()}
                    </span>
                    <span className="truncate"><b className="text-slate-200">{team.creator?.name || 'Student'}</b></span>
                  </span>
                  <span className="text-cyan-400 font-semibold flex items-center gap-1 shrink-0 group-hover:translate-x-0.5 transition-transform">
                    Details <ArrowRight size={13} />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )
      ) : events.length === 0 ? (
        <div className="py-14 text-center text-sm text-slate-400">No active events published at the moment.</div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {events.map((ev) => (
            <div
              key={ev._id}
              onClick={() => setSelectedEvent(ev)}
              className="relative overflow-hidden bg-slate-900 border border-slate-800 hover:border-purple-500/50 rounded-2xl p-5 space-y-3 flex flex-col justify-between cursor-pointer transition-all hover:shadow-xl hover:shadow-purple-950/50 group"
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-400" />
              <div className="space-y-3 pt-1">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-950/80 text-purple-300 border border-purple-700/60">
                      {ev.category || 'Hackathon'}
                    </span>
                    <h3 className="text-lg font-bold text-white mt-1.5 group-hover:text-purple-300 transition-colors">{ev.title}</h3>
                    <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                      <Building2 size={12} className="text-emerald-400" /> {ev.organisation?.name || 'Organization'}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-950/70 border border-emerald-700/50 text-emerald-300 shrink-0">
                    {ev.registeredTeams?.length || 0} Team{(ev.registeredTeams?.length || 0) !== 1 ? 's' : ''}
                  </span>
                </div>
                <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">{ev.description}</p>
                <EventMetaGrid event={ev} />
              </div>
              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-[11px] text-slate-400 truncate pr-2">{ev.eligibility}</span>
                <span className="text-purple-400 font-semibold flex items-center gap-1 shrink-0 group-hover:translate-x-0.5 transition-transform">
                  Details <ArrowRight size={13} />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedTeam && (
        <Modal
          title={selectedTeam.name}
          subtitle={<span className="flex items-center gap-2"><span className="text-blue-400 font-semibold flex items-center gap-1"><Calendar size={12} /> {selectedTeam.eventName || 'General Project'}</span><span className={selectedTeam.isOpen ? 'text-emerald-400' : 'text-rose-400'}>• {selectedTeam.isOpen ? 'Recruiting' : 'Closed'}</span></span>}
          onClose={() => setSelectedTeam(null)}
          footer={
            <>
              <span className="text-[11px] text-slate-500 mr-auto flex items-center gap-1">
                {selectedTeam.isOpen ? <><Lock size={12} /> Login required to join</> : 'This team is currently closed'}
              </span>
              <button onClick={() => setSelectedTeam(null)} className="px-4 py-2 text-xs text-slate-400 hover:bg-slate-800 rounded-xl cursor-pointer">Close</button>
              {selectedTeam.isOpen && (
                <button onClick={() => goLogin()} className="px-4 py-2 text-xs font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl flex items-center gap-1.5 cursor-pointer"><LogIn size={13} /> Log in to Join</button>
              )}
            </>
          }
        >
          <p className="text-sm text-slate-300 leading-relaxed">{selectedTeam.description}</p>
          {selectedTeam.requiredSkills?.length > 0 && (
            <div className="space-y-1.5">
              <h5 className="text-xs font-semibold uppercase text-slate-500 flex items-center gap-1.5"><Code size={13} /> Required Skills</h5>
              <TagList items={selectedTeam.requiredSkills} tone="blue" />
            </div>
          )}
          {selectedTeam.requiredInterests?.length > 0 && (
            <div className="space-y-1.5">
              <h5 className="text-xs font-semibold uppercase text-slate-500 flex items-center gap-1.5"><Sparkles size={13} /> Interests</h5>
              <TagList items={selectedTeam.requiredInterests} tone="slate" />
            </div>
          )}
          <div className="space-y-2">
            <h5 className="text-xs font-semibold uppercase text-slate-500">Team Members ({selectedTeam.members?.length || 0})</h5>
            {selectedTeam.members?.map((m) => {
              const isLeader = m._id === (selectedTeam.creator?._id || selectedTeam.creator);
              return (
                <div key={m._id} className="flex items-center justify-between bg-slate-800/50 border border-slate-800 p-2.5 rounded-xl text-xs gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-blue-600/20 text-blue-300 font-bold flex items-center justify-center shrink-0">{m.name?.charAt(0).toUpperCase()}</div>
                    <span className="font-semibold text-slate-200 truncate">{m.name}</span>
                    {isLeader && <span className="text-[10px] bg-purple-950/80 text-purple-300 border border-purple-800/60 px-1.5 py-0.5 rounded font-bold flex items-center gap-1 shrink-0"><Crown size={9} /> Leader</span>}
                  </div>
                  {m.skills?.length > 0 && <span className="text-[10px] text-slate-400 truncate max-w-[140px]">{m.skills.slice(0, 2).join(', ')}{m.skills.length > 2 ? ` +${m.skills.length - 2}` : ''}</span>}
                </div>
              );
            })}
          </div>
        </Modal>
      )}

      {selectedEvent && (
        <Modal
          title={selectedEvent.title}
          subtitle={<span className="flex items-center gap-1"><Building2 size={12} className="text-emerald-400" /> {selectedEvent.category || 'Hackathon'} • Hosted by <b className="text-slate-200">{selectedEvent.organisation?.name || 'Organization'}</b></span>}
          onClose={() => setSelectedEvent(null)}
          footer={
            <>
              <span className="text-[11px] text-slate-500 mr-auto flex items-center gap-1"><Lock size={12} /> Login required to register</span>
              <button onClick={() => setSelectedEvent(null)} className="px-4 py-2 text-xs text-slate-400 hover:bg-slate-800 rounded-xl cursor-pointer">Close</button>
              <button onClick={() => goLogin()} className="px-4 py-2 text-xs font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl flex items-center gap-1.5 cursor-pointer"><LogIn size={13} /> Log in to Register</button>
            </>
          }
        >
          <p className="text-sm text-slate-300 leading-relaxed">{selectedEvent.description}</p>
          <EventMetaGrid event={selectedEvent} />
          <p className="text-xs text-slate-300"><b className="text-slate-200">Eligibility:</b> {selectedEvent.eligibility}</p>
          <p className="text-xs text-slate-400"><b className="text-slate-200">{selectedEvent.registeredTeams?.length || 0}</b> team(s) registered.</p>
        </Modal>
      )}
    </div>
  );
}
