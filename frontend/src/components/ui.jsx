import React from 'react';
import { X, Calendar, MapPin, Globe, Users, Zap, TrendingUp, CheckCircle2, AlertCircle } from 'lucide-react';

export function computeMatchScore(user, team) {
  const userSkills = (user?.skills || []).map(s => s.trim().toLowerCase());
  const teamSkills = (team?.requiredSkills || []).map(s => s.trim().toLowerCase());
  const matchedSkills = teamSkills.filter(s => userSkills.includes(s));
  const score = teamSkills.length > 0 ? Math.round((matchedSkills.length / teamSkills.length) * 100) : 0;
  return { score, matchedSkills };
}

export function MatchBadge({ score, compact = false }) {
  const cls = score >= 80
    ? 'bg-emerald-950/80 text-emerald-400 border-emerald-800/70'
    : score >= 50
      ? 'bg-blue-950/80 text-blue-400 border-blue-800/70'
      : score > 0
        ? 'bg-slate-800 text-slate-400 border-slate-700'
        : 'bg-slate-900 text-slate-500 border-slate-800';
  const Icon = score >= 80 ? Zap : score >= 50 ? TrendingUp : null;
  if (compact && score === 0) return null;
  return (
    <span className={`inline-flex items-center gap-1 font-bold border rounded-full ${compact ? 'text-[10px] px-1.5 py-0.5' : 'text-[11px] px-2 py-0.5'} ${cls}`}>
      {Icon && <Icon size={compact ? 9 : 10} />}
      {score === 0 ? 'No match' : compact ? `${score}%` : `${score}% Match`}
    </span>
  );
}

export function MatchBar({ score }) {
  const color = score >= 80 ? 'bg-emerald-500' : score >= 50 ? 'bg-blue-500' : score > 0 ? 'bg-amber-500' : 'bg-slate-700';
  return (
    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
      <div className={`${color} h-1.5 rounded-full transition-all`} style={{ width: `${score}%` }} />
    </div>
  );
}

export function Modal({ title, subtitle, icon: Icon, iconColor = 'text-blue-500', onClose, footer, maxWidth = 'max-w-lg', children }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className={`bg-slate-900 border border-slate-800 rounded-2xl ${maxWidth} w-full p-6 shadow-2xl space-y-4 max-h-[90vh] flex flex-col`}>
        <div className="flex justify-between items-start border-b border-slate-800 pb-3 shrink-0">
          <div>
            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              {Icon && <Icon size={18} className={iconColor} />} {title}
            </h3>
            {subtitle && <div className="text-xs text-slate-400 mt-0.5">{subtitle}</div>}
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer"><X size={20} /></button>
        </div>
        <div className="space-y-4 overflow-y-auto pr-1 flex-1">{children}</div>
        {footer && <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2 shrink-0">{footer}</div>}
      </div>
    </div>
  );
}

export function AlertBanner({ alert, onClose }) {
  if (!alert) return null;
  const ok = alert.type === 'success';
  const msg = alert.message || alert.text;
  return (
    <div className={`p-3.5 rounded-2xl border text-xs sm:text-sm font-medium flex items-center justify-between ${ok ? 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300' : 'bg-red-950/60 border-red-800/80 text-red-300'
      }`}>
      <span className="flex items-center gap-2">{ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />} {msg}</span>
      <button onClick={onClose} className="text-slate-400 hover:text-white font-bold px-2 cursor-pointer">✕</button>
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, tone = 'blue', sub }) {
  const tones = {
    blue: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
    emerald: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
    purple: 'bg-purple-500/10 border-purple-500/20 text-purple-400',
  };
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-xs uppercase tracking-wider font-semibold text-slate-400">{label}</p>
          <h3 className="text-3xl font-black text-white mt-1">{value}</h3>
        </div>
        <div className={`p-3 border rounded-2xl ${tones[tone] || tones.blue}`}><Icon size={22} /></div>
      </div>
      {sub && <p className="mt-2.5 text-xs text-slate-400">{sub}</p>}
    </div>
  );
}

export function EventMetaGrid({ event, accent = 'blue' }) {
  const items = [
    { icon: Calendar, text: event.eventDate, color: accent === 'emerald' ? 'text-emerald-400' : 'text-blue-400' },
    { icon: MapPin, text: event.venue, color: accent === 'emerald' ? 'text-blue-400' : 'text-purple-400' },
    { icon: Globe, text: event.mode, color: accent === 'emerald' ? 'text-purple-400' : 'text-emerald-400', cap: true },
    { icon: Users, text: event.type === 'team' ? `Max ${event.maxTeamSize} Members` : 'Individual', color: 'text-amber-400' },
  ];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
      {items.map(({ icon: Icon, text, color, cap }, i) => (
        <div key={i} className="flex items-center gap-1.5 text-slate-300 bg-slate-800/60 p-2 rounded-xl border border-slate-800">
          <Icon size={14} className={`${color} shrink-0`} />
          <span className={`truncate ${cap ? 'capitalize' : ''}`}>{text}</span>
        </div>
      ))}
    </div>
  );
}

export function TagList({ items = [], tone = 'blue', emptyText = null }) {
  if (!items.length) return emptyText ? <span className="text-xs text-slate-500">{emptyText}</span> : null;
  const tones = {
    blue: 'bg-blue-950/60 text-blue-400 border-blue-900/50',
    amber: 'bg-amber-950/60 text-amber-400 border-amber-900/50',
    slate: 'bg-slate-800 text-slate-300 border-slate-700',
  };
  return (
    <div className="flex gap-1.5 flex-wrap">
      {items.map((item, i) => (
        <span key={i} className={`border text-xs px-2.5 py-0.5 rounded-lg font-medium ${tones[tone] || tones.blue}`}>{item}</span>
      ))}
    </div>
  );
}
