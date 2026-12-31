import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPublicTeams, getPublicEvents } from '../services/api';
import { Users, Award, Calendar, ArrowRight, Crown, Code, Sparkles, LogIn, PlusCircle, Building2, Lock } from 'lucide-react';
import { Modal, EventMetaGrid, TagList } from './ui';

export default function PublicHome() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('teams');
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

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-6 py-4 border-b border-slate-800">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl md:text-4xl font-black tracking-tight text-white">
            Discover Student Teams &amp; <span className="text-blue-500">Live Events</span>
          </h1>
          <p className="text-sm text-slate-400">
            Browse open teams and official events. Sign in to view skill match scores, join teams, or publish events.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button onClick={() => goLogin('signup', 'student')} className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl flex items-center gap-2 cursor-pointer">
            <Users size={15} /> Join a Team
          </button>
          <button onClick={() => goLogin('signup', 'organisation')} className="px-4 py-2.5 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-600/40 text-xs font-semibold rounded-xl flex items-center gap-2 cursor-pointer">
            <PlusCircle size={15} /> Publish an Event
          </button>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800">
        <div className="flex gap-1 sm:gap-2 overflow-x-auto max-w-full">
          {[['teams', Users, `Teams (${teams.length})`], ['events', Award, `Events (${events.length})`]].map(([key, Icon, label]) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`pb-3 px-3 sm:px-4 text-xs sm:text-sm font-bold flex items-center gap-1.5 sm:gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === key ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>
        <button onClick={() => goLogin()} className="pb-3 text-xs text-slate-400 hover:text-blue-400 flex items-center gap-1.5 cursor-pointer">
          <Lock size={13} /> Sign in for skill matching &amp; actions
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-400">Loading teams and events...</div>
      ) : error ? (
        <div className="p-4 bg-red-950/40 border border-red-800/60 rounded-xl text-center text-sm text-red-300">{error}</div>
      ) : activeTab === 'teams' ? (
        teams.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-400">No teams available right now.</div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teams.map((team) => (
              <div key={team._id} onClick={() => setSelectedTeam(team)} className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between cursor-pointer hover:border-slate-700 transition-all group">
                <div className="space-y-2.5">
                  <h3 className="text-base font-bold text-slate-100 group-hover:text-blue-400 truncate">{team.name}</h3>
                  <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-400">
                    <span className="bg-slate-800 px-2 py-0.5 rounded border border-slate-700 flex items-center gap-1"><Calendar size={11} /> {team.eventName || 'General Project'}</span>
                    <span>{team.members?.length || 1} member{(team.members?.length || 1) !== 1 ? 's' : ''}</span>
                    <span className={team.isOpen ? 'text-emerald-400' : 'text-rose-400'}>• {team.isOpen ? 'Recruiting' : 'Closed'}</span>
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-2">{team.description}</p>
                  <TagList items={team.requiredSkills} tone="blue" />
                </div>
                <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-slate-500">Led by <b className="text-slate-300">{team.creator?.name || 'Student'}</b></span>
                  <span className="text-blue-400 font-semibold flex items-center gap-1">Details <ArrowRight size={13} /></span>
                </div>
              </div>
            ))}
          </div>
        )
      ) : events.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-400">No active events published at the moment.</div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {events.map((ev) => (
            <div key={ev._id} onClick={() => setSelectedEvent(ev)} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 flex flex-col justify-between cursor-pointer hover:border-slate-700 transition-all group">
              <div className="space-y-2.5">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-950 text-blue-400 border border-blue-900/60">{ev.category || 'Hackathon'}</span>
                    <h3 className="text-lg font-bold text-white mt-1 group-hover:text-blue-400">{ev.title}</h3>
                    <p className="text-xs text-slate-400 flex items-center gap-1"><Building2 size={12} className="text-emerald-400" /> {ev.organisation?.name || 'Organization'}</p>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 shrink-0">
                    {ev.registeredTeams?.length || 0} Team{(ev.registeredTeams?.length || 0) !== 1 ? 's' : ''}
                  </span>
                </div>
                <p className="text-xs text-slate-300 line-clamp-2">{ev.description}</p>
                <EventMetaGrid event={ev} />
              </div>
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                <span className="text-[11px] text-slate-500 truncate pr-2">{ev.eligibility}</span>
                <span className="text-blue-400 font-semibold flex items-center gap-1 shrink-0">Details <ArrowRight size={13} /></span>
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
                <button onClick={() => goLogin()} className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-xl flex items-center gap-1.5 cursor-pointer"><LogIn size={13} /> Log in to Join</button>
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
              <button onClick={() => goLogin()} className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-xl flex items-center gap-1.5 cursor-pointer"><LogIn size={13} /> Log in to Register</button>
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
