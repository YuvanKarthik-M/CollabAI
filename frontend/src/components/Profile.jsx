import React, { useState } from 'react';
import { updateProfile } from '../services/api';
import { User, Mail, Sparkles, Save, Lock, Zap } from 'lucide-react';
import SkillSelect from './SkillSelect';
import { AlertBanner, TagList } from './ui';

export default function Profile({ user, setUser }) {
  const role = user?.role || 'student';
  const isStudent = role === 'student';

  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    skills: Array.isArray(user?.skills) ? user.skills : [],
    interests: Array.isArray(user?.interests) ? user.interests.join(', ') : (user?.interests || '')
  });
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);

  const parsedInterests = formData.interests.split(',').map(i => i.trim()).filter(Boolean);
  const roleStyle = role === 'admin'
    ? 'bg-indigo-950/80 text-indigo-300 border-indigo-700/80'
    : role === 'organisation'
    ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/80'
    : 'bg-blue-950/80 text-blue-300 border-blue-700/80';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setAlert(null);
    try {
      const payload = isStudent
        ? { name: formData.name.trim(), skills: formData.skills, interests: parsedInterests }
        : { name: formData.name.trim() };
      const res = await updateProfile(payload);
      const updated = { ...res.data, role: res.data.role || role, token: user.token };
      localStorage.setItem('profile', JSON.stringify(updated));
      setUser(updated);
      setAlert({ type: 'success', message: 'Profile updated successfully!' });
      setTimeout(() => setAlert(null), 4000);
    } catch (err) {
      setAlert({ type: 'error', message: err.response?.data?.message || 'Failed to update profile.' });
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 text-white font-black text-xl flex items-center justify-center shrink-0">
            {formData.name ? formData.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-100">{formData.name || 'User Profile'}</h1>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase border ${roleStyle}`}>{role}</span>
            </div>
            <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5"><Mail size={12} /> {formData.email}</p>
          </div>
        </div>
        {isStudent && (
          <div className="flex gap-3 text-center text-xs shrink-0">
            <div className="px-4 py-2 bg-slate-900 border border-slate-800 rounded-xl"><div className="text-lg font-black text-blue-400">{formData.skills.length}</div><div className="text-[10px] uppercase text-slate-400">Skills</div></div>
            <div className="px-4 py-2 bg-slate-900 border border-slate-800 rounded-xl"><div className="text-lg font-black text-amber-400">{parsedInterests.length}</div><div className="text-[10px] uppercase text-slate-400">Interests</div></div>
          </div>
        )}
      </div>

      <AlertBanner alert={alert} onClose={() => setAlert(null)} />

      <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-xl">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5"><User size={13} /> {role === 'organisation' ? 'Organisation Name *' : 'Full Name *'}</label>
            <input type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-slate-100 text-sm focus:outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center justify-between"><span className="flex items-center gap-1.5"><Mail size={13} /> Email Address</span><span className="text-[10px] text-slate-500 flex items-center gap-1"><Lock size={10} /> Locked</span></label>
            <input type="email" value={formData.email} disabled className="w-full px-3.5 py-2.5 bg-slate-800/50 border border-slate-800 rounded-xl text-slate-400 cursor-not-allowed text-sm" />
          </div>
        </div>

        {isStudent && (
          <div className="pt-4 border-t border-slate-800 space-y-4">
            <p className="text-xs text-slate-400 flex items-center gap-1.5"><Zap size={14} className="text-blue-400" /> Skills directly calculate your match score with recruiting teams.</p>
            <SkillSelect selectedSkills={formData.skills} onChange={skills => setFormData({ ...formData, skills })} theme="dark" label="Technical Skills" placeholder="Search or select skills..." />
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5"><Sparkles size={13} className="text-amber-400" /> Interests (Comma Separated)</label>
              <input type="text" value={formData.interests} onChange={e => setFormData({ ...formData, interests: e.target.value })} placeholder="e.g. AI, Web3, FinTech" className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-slate-100 text-sm focus:outline-none focus:border-blue-500" />
              <TagList items={parsedInterests} tone="amber" />
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={loading} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-semibold text-xs rounded-xl flex items-center gap-2 cursor-pointer">
            <Save size={15} /> {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
