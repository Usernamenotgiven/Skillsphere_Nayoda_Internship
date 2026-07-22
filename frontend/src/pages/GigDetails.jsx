import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  ArrowLeft, 
  MapPin, 
  DollarSign, 
  Briefcase, 
  Calendar, 
  User, 
  Send, 
  Check, 
  X, 
  MessageCircle,
  Loader2,
  CheckCircle,
  Tag,
  Paperclip
} from 'lucide-react';
import ReviewsSection from '../components/ReviewsSection.jsx';
import MilestonePayments from '../components/MilestonePayments.jsx';

export default function GigDetails() {
  const { id } = useParams();
  const { token, user } = useSelector((state) => state.auth);
  const queryClient = useQueryClient();

  // Freelancer proposal form states
  const [coverLetter, setCoverLetter] = useState('');
  const [bidAmount, setBidAmount] = useState('');
  const [durationWeeks, setDurationWeeks] = useState('');
  const [proposalSuccess, setProposalSuccess] = useState('');
  const [localError, setLocalError] = useState('');

  // Proposal file upload states
  const [proposalFile, setProposalFile] = useState(null);
  const [proposalFileUrl, setProposalFileUrl] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);

  const handleProposalFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setProposalFile(file);
    setUploadingFile(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await fetch('/api/profile/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'File upload failed');
      setProposalFileUrl(result.url);
    } catch (err) {
      alert(err.message);
    } finally {
      setUploadingFile(false);
    }
  };

  // Client proposal status negotiation state
  const [negotiatingId, setNegotiatingId] = useState(null);
  const [negotiateMessage, setNegotiateMessage] = useState('');

  const isClient = user?.role === 'client';

  // 1. Fetch Gig details
  const { data: gig, isLoading: isGigLoading } = useQuery({
    queryKey: ['gig', id],
    queryFn: async () => {
      const response = await fetch(`/api/gigs/${id}`);
      let result;
      try {
        result = await response.json();
      } catch (err) {
        throw new Error('Connection error');
      }
      if (!response.ok) throw new Error(result.message || 'Failed to fetch gig');
      return result.gig;
    },
  });

  // Check if owner client
  const isOwner = isClient && gig && (gig.client?._id === user?._id || gig.client === user?._id);

  // 2. Fetch Proposals (Only if Owner Client)
  const { data: proposals, isLoading: isProposalsLoading } = useQuery({
    queryKey: ['gig-proposals', id],
    queryFn: async () => {
      const response = await fetch(`/api/proposals/gig/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      let result;
      try {
        result = await response.json();
      } catch (err) {
        throw new Error('Connection error');
      }
      if (!response.ok) throw new Error(result.message || 'Failed to fetch proposals');
      return result.proposals;
    },
    enabled: !!token && isOwner,
  });

  // 3. Fetch My Proposal (Only if Freelancer)
  const { data: myProposal, isLoading: isMyProposalLoading } = useQuery({
    queryKey: ['my-proposal', id],
    queryFn: async () => {
      const response = await fetch('/api/proposals/my', {
        headers: { Authorization: `Bearer ${token}` },
      });
      let result;
      try {
        result = await response.json();
      } catch (err) {
        throw new Error('Connection error');
      }
      if (!response.ok) throw new Error(result.message || 'Failed to fetch my proposals');
      // Find proposal matching this gig
      return result.proposals.find(p => p.gig?._id === id || p.gig === id);
    },
    enabled: !!token && user?.role === 'freelancer',
  });

  // 4. Submit Proposal Mutation (Freelancer)
  const submitProposalMutation = useMutation({
    mutationFn: async (proposalData) => {
      const formData = new FormData();
      formData.append('gigId', proposalData.gigId);
      formData.append('coverLetter', proposalData.coverLetter);
      formData.append('bidAmount', proposalData.bidAmount);
      formData.append('durationWeeks', proposalData.durationWeeks);
      if (proposalData.file) {
        formData.append('file', proposalData.file);
      }

      const response = await fetch('/api/proposals', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      let result;
      try {
        result = await response.json();
      } catch (err) {
        throw new Error('Connection error');
      }

      if (!response.ok) throw new Error(result.message || 'Failed to submit proposal');
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-proposal', id] });
      setProposalSuccess('Proposal submitted successfully!');
      setCoverLetter('');
      setBidAmount('');
      setDurationWeeks('');
      setProposalFile(null);
      setProposalFileUrl('');
    },
    onError: (err) => {
      setLocalError(err.message);
    },
  });

  // 5. Update Proposal Status Mutation (Client)
  const updateStatusMutation = useMutation({
    mutationFn: async ({ proposalId, status, clientMessage }) => {
      const response = await fetch(`/api/proposals/${proposalId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status, clientMessage }),
      });

      let result;
      try {
        result = await response.json();
      } catch (err) {
        throw new Error('Connection failed');
      }

      if (!response.ok) throw new Error(result.message || 'Failed to update proposal status');
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gig-proposals', id] });
      queryClient.invalidateQueries({ queryKey: ['gig', id] });
      setNegotiatingId(null);
      setNegotiateMessage('');
    },
    onError: (err) => {
      alert(err.message);
    },
  });

  const handleApply = (e) => {
    e.preventDefault();
    setLocalError('');
    submitProposalMutation.mutate({
      gigId: id,
      coverLetter,
      bidAmount: Number(bidAmount),
      durationWeeks: Number(durationWeeks),
      file: proposalFile,
    });
  };

  const handleStatusUpdate = (proposalId, status) => {
    if (status === 'negotiating') {
      setNegotiatingId(proposalId);
    } else {
      updateStatusMutation.mutate({ proposalId, status });
    }
  };

  const handleSendNegotiation = (proposalId) => {
    if (!negotiateMessage.trim()) return;
    updateStatusMutation.mutate({
      proposalId,
      status: 'negotiating',
      clientMessage: negotiateMessage.trim(),
    });
  };

  if (isGigLoading) {
    return (
      <div className="flex-1 bg-slate-950 flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 text-violet-500 animate-spin" />
      </div>
    );
  }

  if (!gig) {
    return (
      <div className="flex-1 bg-slate-950 flex flex-col items-center justify-center p-8 gap-4">
        <p className="text-slate-450">Gig details could not be found.</p>
        <Link to="/gigs" className="text-sm font-bold text-violet-400">Back to Marketplace</Link>
      </div>
    );
  }

  return (
    <div className="flex-grow bg-slate-950 p-6 md:p-8 max-w-6xl mx-auto w-full text-slate-150 flex flex-col gap-8">
      {/* Upper Panel */}
      <div className="flex items-center gap-4 border-b border-slate-900 pb-5">
        <Link 
          to="/gigs" 
          className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
            gig.status === 'open' 
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
              : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
          }`}>
            {gig.status}
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1.5">{gig.title}</h2>
          <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-1">
            <MapPin className="h-3.5 w-3.5" />
            <span>Hyperlocal Location: <strong>{gig.location}</strong></span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Side: Gig Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900/40 border border-slate-850 rounded-2xl p-6 space-y-6">
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Project Description</h3>
              <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{gig.description}</p>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Skills Required</h3>
              <div className="flex flex-wrap gap-2">
                {gig.skillsRequired.map((skill, index) => (
                  <span 
                    key={index}
                    className="px-3 py-1 rounded bg-slate-950 border border-slate-800 text-xs text-slate-200 font-semibold flex items-center gap-1.5"
                  >
                    <Tag className="h-3 w-3 text-violet-400" />
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {gig.milestones && gig.milestones.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Planned Milestones</h3>
                <div className="border border-slate-850 rounded-xl overflow-hidden bg-slate-950/40">
                  <table className="min-w-full divide-y divide-slate-850">
                    <thead className="bg-slate-900/50">
                      <tr>
                        <th className="px-4 py-2 text-left text-[10px] font-bold text-slate-500 uppercase tracking-widest">Title</th>
                        <th className="px-4 py-2 text-right text-[10px] font-bold text-slate-500 uppercase tracking-widest">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850 text-slate-300">
                      {gig.milestones.map((m, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-2 text-xs font-semibold">{m.title}</td>
                          <td className="px-4 py-2 text-xs font-bold text-right text-emerald-400">${m.amount.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {((isClient && proposals?.some(p => p.status === 'accepted')) || !isClient) && (
            <div className="bg-slate-900/40 border border-slate-850 rounded-2xl p-6">
              <ReviewsSection 
                revieweeId={
                  isClient 
                    ? (proposals?.find(p => p.status === 'accepted')?.freelancer?._id) 
                    : (gig.client?._id || gig.client)
                } 
                gigId={isClient ? gig._id : undefined}
              />
            </div>
          )}
        </div>

        {/* Right Side: Proposal Handling */}
        <div className="lg:col-span-1 space-y-6">
          {/* Budget Card */}
          <div className="bg-slate-900/40 border border-slate-850 rounded-2xl p-6 flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Budget Range</p>
              <p className="text-2xl font-extrabold text-white mt-1">
                ${gig.budgetMin.toLocaleString()} - ${gig.budgetMax.toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-violet-600/10 border border-violet-500/20 text-violet-400 rounded-xl">
              <DollarSign className="h-6 w-6" />
            </div>
          </div>

          {proposals?.some(p => p.status === 'accepted') && (
            <MilestonePayments 
              gig={gig} 
              proposals={proposals} 
              token={token} 
              user={user} 
            />
          )}

          {/* User Role Card - Action panel */}
          {user?.role === 'client' ? (
            /* CLIENT ROLE - OWNER LIST PROPOSALS */
            isOwner ? (
              <div className="bg-slate-900/40 border border-slate-850 rounded-2xl p-6 space-y-4">
                <h3 className="font-bold text-sm text-white border-b border-slate-850 pb-2">Submitted Proposals</h3>
                {isProposalsLoading ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="h-5 w-5 text-violet-500 animate-spin" />
                  </div>
                ) : !proposals || proposals.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-4">No proposals submitted yet.</p>
                ) : (
                  <div className="flex flex-col gap-4">
                    {proposals.map((p) => (
                      <div key={p._id} className="p-4 bg-slate-950 border border-slate-850 rounded-xl space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs font-bold text-white">{p.freelancer?.name}</p>
                            <p className="text-[10px] text-slate-500">{p.durationWeeks} weeks delivery</p>
                          </div>
                          <p className="text-sm font-extrabold text-emerald-400">${p.bidAmount}</p>
                        </div>
                        
                        <p className="text-xs text-slate-400 line-clamp-3 bg-slate-900/50 p-2.5 rounded border border-slate-850">
                          {p.coverLetter}
                        </p>

                        {p.fileUrl && (
                          <div className="pt-0.5">
                            <a 
                              href={p.fileUrl} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="text-[10px] text-blue-400 hover:underline inline-flex items-center gap-1 bg-blue-500/5 px-2 py-1 rounded border border-blue-500/10"
                            >
                              <Paperclip className="h-3 w-3" />
                              <span>View Attached Document</span>
                            </a>
                          </div>
                        )}

                        {p.clientMessage && (
                          <div className="text-[10px] text-violet-400 bg-violet-500/5 p-2 rounded border border-violet-500/10">
                            <strong>Negotiation Note:</strong> {p.clientMessage}
                          </div>
                        )}

                        <div className="flex items-center gap-1.5 justify-end">
                          {p.status === 'pending' || p.status === 'negotiating' ? (
                            <>
                              <button
                                onClick={() => handleStatusUpdate(p._id, 'accepted')}
                                className="p-1.5 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-white rounded border border-emerald-500/20 transition-all"
                                title="Accept Proposal"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => handleStatusUpdate(p._id, 'rejected')}
                                className="p-1.5 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white rounded border border-rose-500/20 transition-all"
                                title="Reject Proposal"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => handleStatusUpdate(p._id, 'negotiating')}
                                className="p-1.5 bg-violet-500/10 text-violet-400 hover:bg-violet-500 hover:text-white rounded border border-violet-500/20 transition-all"
                                title="Negotiate price/terms"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                              </button>
                            </>
                          ) : (
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                              p.status === 'accepted' 
                                ? 'bg-emerald-500/15 text-emerald-400' 
                                : 'bg-slate-800 text-slate-500'
                            }`}>
                              {p.status}
                            </span>
                          )}
                        </div>

                        {/* Negotiation input */}
                        {negotiatingId === p._id && (
                          <div className="pt-2 flex gap-1.5 border-t border-slate-850">
                            <input
                              type="text"
                              value={negotiateMessage}
                              onChange={(e) => setNegotiateMessage(e.target.value)}
                              placeholder="Enter message/new rate..."
                              className="flex-grow px-3 py-1.5 bg-slate-900 border border-slate-800 rounded text-xs text-white focus:outline-none"
                            />
                            <button
                              onClick={() => handleSendNegotiation(p._id)}
                              className="px-3 bg-violet-600 hover:bg-violet-750 text-white rounded text-xs font-bold transition-all"
                            >
                              Send
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-slate-900/40 border border-slate-850 rounded-2xl p-6 text-center text-xs text-slate-500">
                You do not own this gig listing. Client profile features are restricted.
              </div>
            )
          ) : user?.role === 'freelancer' ? (
            /* FREELANCER ROLE - APPLY / SHOW APPLIED STATUS */
            <div className="bg-slate-900/40 border border-slate-850 rounded-2xl p-6 space-y-4">
              {isMyProposalLoading ? (
                <div className="flex justify-center py-4">
                  <Loader2 className="h-5 w-5 text-violet-500 animate-spin" />
                </div>
              ) : myProposal ? (
                /* Freelancer already applied */
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                    <h3 className="font-bold text-sm text-white">Your Proposal</h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      myProposal.status === 'accepted' 
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                        : myProposal.status === 'rejected'
                        ? 'bg-rose-500/10 text-rose-450 border border-rose-500/20'
                        : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    }`}>
                      {myProposal.status}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-450">Your Bid Amount:</span>
                    <strong className="text-emerald-400 font-extrabold text-sm">${myProposal.bidAmount}</strong>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-450">Estimated Time:</span>
                    <strong className="text-slate-200">{myProposal.durationWeeks} weeks</strong>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Cover Letter</p>
                    <p className="text-xs text-slate-400 bg-slate-950 p-3 rounded-lg border border-slate-850 leading-relaxed whitespace-pre-wrap">{myProposal.coverLetter}</p>
                  </div>

                  {myProposal.fileUrl && (
                    <div className="pt-1">
                      <a 
                        href={myProposal.fileUrl} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="text-xs text-blue-400 hover:underline inline-flex items-center gap-1.5 bg-blue-500/5 px-2.5 py-1.5 rounded-lg border border-blue-500/10"
                      >
                        <Paperclip className="h-3.5 w-3.5" />
                        <span>Attached Proposal File</span>
                      </a>
                    </div>
                  )}

                  {myProposal.clientMessage && (
                    <div className="p-3 bg-violet-600/10 border border-violet-500/20 rounded-xl space-y-1">
                      <p className="text-[10px] text-violet-400 font-bold uppercase tracking-wider">Client Negotiation Note:</p>
                      <p className="text-xs text-slate-300 italic">"{myProposal.clientMessage}"</p>
                    </div>
                  )}
                </div>
              ) : (
                /* Freelancer applying to the gig */
                <form onSubmit={handleApply} className="space-y-4">
                  <h3 className="font-bold text-sm text-white border-b border-slate-850 pb-2">Apply to this Gig</h3>
                  
                  {proposalSuccess && (
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold rounded-lg flex items-center gap-2">
                      <CheckCircle className="h-4 w-4" />
                      <span>{proposalSuccess}</span>
                    </div>
                  )}

                  {localError && (
                    <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-450 text-xs font-semibold rounded-lg">
                      {localError}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Your Bid ($)</label>
                      <div className="relative">
                        <input
                          type="number"
                          required
                          value={bidAmount}
                          onChange={(e) => setBidAmount(e.target.value)}
                          placeholder="800"
                          className="w-full pl-7 pr-2 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none text-xs text-white"
                        />
                        <DollarSign className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Duration (Weeks)</label>
                      <input
                        type="number"
                        required
                        value={durationWeeks}
                        onChange={(e) => setDurationWeeks(e.target.value)}
                        placeholder="2"
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Cover Letter</label>
                    <textarea
                      rows={4}
                      required
                      value={coverLetter}
                      onChange={(e) => setCoverLetter(e.target.value)}
                      placeholder="Why are you a good fit for this gig? Highlight your skills and hyperlocal availability..."
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none text-xs text-white resize-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Attachment Document (Optional)</label>
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1.5 px-3 py-2.5 bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-lg cursor-pointer text-xs text-slate-400 hover:text-slate-200 transition-colors w-full justify-center">
                        {uploadingFile ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-400" />
                        ) : (
                          <Paperclip className="h-3.5 w-3.5" />
                        )}
                        <span>{proposalFile ? proposalFile.name : 'Upload Spec/Resume (PDF/Image)'}</span>
                        <input type="file" onChange={handleProposalFileUpload} className="hidden" />
                      </label>
                      {proposalFileUrl && (
                        <button 
                          type="button" 
                          onClick={() => { setProposalFile(null); setProposalFileUrl(''); }}
                          className="p-2 bg-rose-500/10 border border-rose-500/20 text-rose-450 rounded-lg"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitProposalMutation.isPending || gig.status !== 'open'}
                    className="w-full flex items-center justify-center gap-2 py-3 border border-transparent rounded-xl shadow-sm text-xs font-bold text-white bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700 disabled:opacity-50 transition-all duration-300"
                  >
                    {submitProposalMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>Submit Proposal</span>
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="bg-slate-900/40 border border-slate-850 rounded-2xl p-6 text-center text-xs text-slate-500">
              You are logged in as Administrator. Administrative accounts cannot submit bids.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
