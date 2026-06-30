import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Briefcase, 
  MapPin, 
  DollarSign, 
  Tag, 
  Plus, 
  Trash2, 
  Save, 
  Loader2 
} from 'lucide-react';

export default function CreateGig() {
  const { token } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [skillsRequired, setSkillsRequired] = useState('');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');

  // Milestones list
  const [milestones, setMilestones] = useState([]);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneAmount, setNewMilestoneAmount] = useState('');
  
  const [localError, setLocalError] = useState('');

  const createGigMutation = useMutation({
    mutationFn: async (gigData) => {
      const response = await fetch('/api/gigs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(gigData),
      });

      let result;
      try {
        result = await response.json();
      } catch (err) {
        throw new Error('Connection failed');
      }

      if (!response.ok) throw new Error(result.message || 'Failed to create gig');
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gigs'] });
      navigate('/gigs');
    },
    onError: (err) => {
      setLocalError(err.message);
    },
  });

  const handleAddMilestone = () => {
    if (!newMilestoneTitle.trim() || !newMilestoneAmount) return;
    setMilestones([
      ...milestones,
      { title: newMilestoneTitle.trim(), amount: Number(newMilestoneAmount) },
    ]);
    setNewMilestoneTitle('');
    setNewMilestoneAmount('');
  };

  const handleRemoveMilestone = (index) => {
    setMilestones(milestones.filter((_, i) => i !== index));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');

    if (Number(budgetMin) > Number(budgetMax)) {
      setLocalError('Minimum budget cannot exceed maximum budget');
      return;
    }

    createGigMutation.mutate({
      title,
      description,
      location,
      skillsRequired,
      budgetMin: Number(budgetMin),
      budgetMax: Number(budgetMax),
      milestones,
    });
  };

  return (
    <div className="flex-1 bg-slate-950 p-6 md:p-8 max-w-4xl mx-auto w-full text-slate-150 flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Link 
          to="/gigs" 
          className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h2 className="text-2xl font-extrabold text-white">Post a New Gig</h2>
          <p className="text-xs text-slate-450 mt-1">Fill out the form below to locate nearby verified professionals</p>
        </div>
      </div>

      {localError && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-450 text-xs font-semibold">
          {localError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Core fields */}
        <div className="bg-slate-900/40 border border-slate-850 rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-350 border-b border-slate-850 pb-2 flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-violet-400" />
            <span>Project Details</span>
          </h3>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-400">Project Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Modern Landing Page Redesign"
              className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 text-sm text-white"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-400">Project Description</label>
            <textarea
              rows={5}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide a detailed scope of work, project goals, deliverables, and specifications..."
              className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 text-sm text-white resize-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400">Hyperlocal Location</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. San Francisco, CA"
                  className="block w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 text-sm text-white"
                />
                <MapPin className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400">Required Skills (Comma separated)</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={skillsRequired}
                  onChange={(e) => setSkillsRequired(e.target.value)}
                  placeholder="React, Tailwind, Node.js"
                  className="block w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 text-sm text-white"
                />
                <Tag className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
              </div>
            </div>
          </div>
        </div>

        {/* Budget limit */}
        <div className="bg-slate-900/40 border border-slate-850 rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-350 border-b border-slate-850 pb-2 flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-violet-400" />
            <span>Budget Limits ($)</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400">Minimum Budget ($)</label>
              <input
                type="number"
                required
                value={budgetMin}
                onChange={(e) => setBudgetMin(e.target.value)}
                placeholder="e.g. 500"
                className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 text-sm text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400">Maximum Budget ($)</label>
              <input
                type="number"
                required
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                placeholder="e.g. 1500"
                className="block w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 text-sm text-white"
              />
            </div>
          </div>
        </div>

        {/* Milestones list builder */}
        <div className="bg-slate-900/40 border border-slate-850 rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-350 border-b border-slate-850 pb-2 flex items-center gap-2">
            <span>Milestone Milestones</span>
          </h3>

          <div className="flex gap-2">
            <input
              type="text"
              value={newMilestoneTitle}
              onChange={(e) => setNewMilestoneTitle(e.target.value)}
              placeholder="e.g. Figma UI Design Complete"
              className="flex-1 px-4 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 text-xs text-white"
            />
            <div className="relative">
              <input
                type="number"
                value={newMilestoneAmount}
                onChange={(e) => setNewMilestoneAmount(e.target.value)}
                placeholder="Amount"
                className="w-28 pl-7 pr-2 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 text-xs text-white"
              />
              <DollarSign className="absolute left-2.5 top-2.5 h-3 w-3 text-slate-500" />
            </div>
            <button
              type="button"
              onClick={handleAddMilestone}
              className="px-4 bg-violet-600 hover:bg-violet-750 text-white rounded-lg flex items-center justify-center transition-colors"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {milestones.length > 0 && (
            <div className="border border-slate-850 rounded-lg overflow-hidden bg-slate-950/65">
              <table className="min-w-full divide-y divide-slate-850">
                <thead className="bg-slate-900/80">
                  <tr>
                    <th className="px-4 py-2 text-left text-[10px] font-bold text-slate-500 uppercase tracking-widest">Title</th>
                    <th className="px-4 py-2 text-right text-[10px] font-bold text-slate-500 uppercase tracking-widest">Amount</th>
                    <th className="px-4 py-2 text-center text-[10px] font-bold text-slate-500 uppercase tracking-widest">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850 text-slate-300">
                  {milestones.map((m, index) => (
                    <tr key={index}>
                      <td className="px-4 py-2 text-xs font-semibold">{m.title}</td>
                      <td className="px-4 py-2 text-xs font-bold text-right text-emerald-400">${m.amount.toLocaleString()}</td>
                      <td className="px-4 py-2 text-center">
                        <button 
                          type="button" 
                          onClick={() => handleRemoveMilestone(index)}
                          className="text-slate-500 hover:text-rose-450 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-3 pt-2">
          <Link
            to="/gigs"
            className="px-6 py-3 border border-slate-800 hover:bg-slate-900 rounded-xl text-sm font-semibold text-slate-400 hover:text-white transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={createGigMutation.isPending}
            className="flex items-center gap-2 px-6 py-3 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-violet-500 disabled:opacity-50 transition-all duration-300"
          >
            {createGigMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>Publish Gig Post</span>
          </button>
        </div>
      </form>
    </div>
  );
}
