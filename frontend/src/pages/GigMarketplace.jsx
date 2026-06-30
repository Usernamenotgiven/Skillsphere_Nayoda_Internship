import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { 
  Search, 
  MapPin, 
  DollarSign, 
  Filter, 
  Briefcase, 
  Calendar, 
  Tag, 
  ArrowRight, 
  PlusCircle, 
  ChevronRight,
  Loader2
} from 'lucide-react';

export default function GigMarketplace() {
  const { token, user } = useSelector((state) => state.auth);

  // Search filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [locationTerm, setLocationTerm] = useState('');
  const [skillsTerm, setSkillsTerm] = useState('');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  
  // States applied to query
  const [filters, setFilters] = useState({
    search: '',
    location: '',
    skills: '',
    budgetMin: '',
    budgetMax: '',
  });

  const isClient = user?.role === 'client';

  // React Query to fetch Gigs (refetch when filters apply)
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['gigs', filters, isClient],
    queryFn: async () => {
      // Build query string
      const params = new URLSearchParams();
      if (isClient) {
        // Clients only view their own gigs or all gigs - let's show all gigs with indicator, 
        // or filter backend side. For now, show marketplace but prioritize client's post control.
      }
      if (filters.search) params.append('search', filters.search);
      if (filters.location) params.append('location', filters.location);
      if (filters.skills) params.append('skills', filters.skills);
      if (filters.budgetMin) params.append('budgetMin', filters.budgetMin);
      if (filters.budgetMax) params.append('budgetMax', filters.budgetMax);

      const response = await fetch(`/api/gigs?${params.toString()}`);
      let result;
      try {
        result = await response.json();
      } catch (err) {
        throw new Error('Connection failed');
      }
      if (!response.ok) throw new Error(result.message || 'Failed to fetch gigs');
      
      // If client, filter to client's own posts for myGigs section, but allow viewing all
      return result.gigs;
    },
  });

  const handleApplyFilters = (e) => {
    e.preventDefault();
    setFilters({
      search: searchTerm,
      location: locationTerm,
      skills: skillsTerm,
      budgetMin: minBudget,
      budgetMax: maxBudget,
    });
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setLocationTerm('');
    setSkillsTerm('');
    setMinBudget('');
    setMaxBudget('');
    setFilters({
      search: '',
      location: '',
      skills: '',
      budgetMin: '',
      budgetMax: '',
    });
  };

  // Filter client's own gigs if client
  const clientGigs = isClient && data 
    ? data.filter(gig => gig.client?._id === user?._id || gig.client === user?._id) 
    : [];

  return (
    <div className="flex-1 bg-slate-950 p-6 md:p-8 max-w-7xl mx-auto w-full text-slate-150 flex flex-col gap-8">
      {/* Upper Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-white">
            {isClient ? 'Manage Your Gig Posts' : 'Gig Marketplace'}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {isClient 
              ? 'Create, edit, and review proposals for your hyperlocal gigs' 
              : 'Find verified local freelance gigs matching your expertise'}
          </p>
        </div>

        {isClient && (
          <Link
            to="/gigs/create"
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700 text-white text-sm font-bold shadow-lg shadow-violet-500/10 hover:shadow-violet-500/20 transition-all shrink-0"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Post a New Gig</span>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        {/* Left Filters Panel */}
        <form onSubmit={handleApplyFilters} className="lg:col-span-1 bg-slate-900/40 border border-slate-850 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-850 pb-3">
            <h3 className="font-bold text-sm uppercase tracking-wider text-slate-350 flex items-center gap-2">
              <Filter className="h-4 w-4 text-violet-400" />
              <span>Filters</span>
            </h3>
            <button 
              type="button" 
              onClick={handleClearFilters}
              className="text-[10px] font-bold text-slate-500 hover:text-slate-300 transition-colors uppercase tracking-wider"
            >
              Clear All
            </button>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Search Keywords</label>
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="React Developer..."
                className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 text-xs text-white"
              />
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Hyperlocal Location</label>
            <div className="relative">
              <input
                type="text"
                value={locationTerm}
                onChange={(e) => setLocationTerm(e.target.value)}
                placeholder="e.g. New York or Remote"
                className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 text-xs text-white"
              />
              <MapPin className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Required Skills</label>
            <div className="relative">
              <input
                type="text"
                value={skillsTerm}
                onChange={(e) => setSkillsTerm(e.target.value)}
                placeholder="e.g. React, Node"
                className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 text-xs text-white"
              />
              <Tag className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Budget Limit</label>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <input
                  type="number"
                  value={minBudget}
                  onChange={(e) => setMinBudget(e.target.value)}
                  placeholder="Min"
                  className="w-full pl-7 pr-2 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 text-xs text-white"
                />
                <DollarSign className="absolute left-2.5 top-2.5 h-3 w-3 text-slate-500" />
              </div>
              <div className="relative">
                <input
                  type="number"
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                  placeholder="Max"
                  className="w-full pl-7 pr-2 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 text-xs text-white"
                />
                <DollarSign className="absolute left-2.5 top-2.5 h-3 w-3 text-slate-500" />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2 bg-slate-850 hover:bg-slate-800 border border-slate-800 hover:border-slate-750 text-white rounded-lg text-xs font-bold transition-all mt-4"
          >
            Apply Filters
          </button>
        </form>

        {/* Right Listings Feed */}
        <div className="lg:col-span-3 space-y-6">
          {isClient && (
            <div className="border-b border-slate-900 pb-3 flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-400">My Posted Gigs ({clientGigs.length})</h3>
            </div>
          )}

          {isLoading ? (
            <div className="flex flex-col items-center justify-center p-20 bg-slate-900/20 border border-slate-850 rounded-2xl">
              <Loader2 className="h-8 w-8 text-violet-500 animate-spin" />
              <p className="text-xs text-slate-500 mt-2">Loading marketplace gigs...</p>
            </div>
          ) : (isClient ? clientGigs : data)?.length === 0 ? (
            <div className="text-center p-16 bg-slate-900/20 border border-slate-850 rounded-2xl flex flex-col items-center justify-center gap-3">
              <Briefcase className="h-10 w-10 text-slate-600" />
              <div>
                <p className="font-bold text-slate-350">No Gigs Found</p>
                <p className="text-xs text-slate-550 mt-1">Try broadening your search term or updating location filters.</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {(isClient ? clientGigs : data).map((gig) => (
                <div 
                  key={gig._id}
                  className="bg-slate-900/40 border border-slate-850 hover:border-slate-800 rounded-2xl p-6 transition-all duration-300 flex flex-col md:flex-row md:items-center justify-between gap-6 group"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        gig.status === 'open' 
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                          : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                      }`}>
                        {gig.status}
                      </span>
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {gig.location}
                      </span>
                    </div>

                    <h4 className="font-bold text-lg text-white group-hover:text-violet-400 transition-colors">
                      {gig.title}
                    </h4>

                    <p className="text-xs text-slate-400 max-w-2xl line-clamp-2 leading-relaxed">
                      {gig.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {gig.skillsRequired.map((skill, idx) => (
                        <span 
                          key={idx}
                          className="px-2 py-0.5 rounded bg-slate-950 border border-slate-850 text-[10px] text-slate-300 font-semibold"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="shrink-0 flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center gap-4 border-t md:border-t-0 border-slate-850 pt-4 md:pt-0">
                    <div className="text-left md:text-right">
                      <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Budget Range</p>
                      <p className="text-lg font-extrabold text-white mt-0.5">
                        ${gig.budgetMin.toLocaleString()} - ${gig.budgetMax.toLocaleString()}
                      </p>
                    </div>

                    <Link
                      to={`/gigs/${gig._id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-950 hover:bg-slate-850 border border-slate-800 hover:border-slate-750 text-xs font-bold text-slate-300 hover:text-white rounded-xl transition-all"
                    >
                      <span>View details</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
