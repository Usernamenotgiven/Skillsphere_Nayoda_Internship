import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Star, MessageSquare, CheckCircle, Loader2, Send, Award, FileText } from 'lucide-react';

export default function ReviewsPage() {
  const { token, user } = useSelector((state) => state.auth);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('received'); // 'received' or 'give'
  const [selectedContract, setSelectedContract] = useState(null); // active reviewable gig item
  
  // Submit review form states
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [localError, setLocalError] = useState('');

  // 1. Fetch Reviews received by this logged-in user
  const { data: receivedReviews, isLoading: isReceivedLoading } = useQuery({
    queryKey: ['my-reviews', user?._id],
    queryFn: async () => {
      const response = await fetch(`/api/reviews/user/${user._id}`);
      if (!response.ok) throw new Error('Failed to fetch reviews');
      const result = await response.json();
      return result.reviews;
    },
    enabled: !!token && !!user?._id,
  });

  // 2. Fetch Reviewable Gigs/Contracts
  const { data: reviewableGigs, isLoading: isReviewableLoading } = useQuery({
    queryKey: ['reviewable-gigs'],
    queryFn: async () => {
      const response = await fetch('/api/reviews/reviewable', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch reviewable gigs');
      const result = await response.json();
      return result.reviewable;
    },
    enabled: !!token && activeTab === 'give',
  });

  // 3. Submit Review Mutation
  const submitReviewMutation = useMutation({
    mutationFn: async (reviewData) => {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(reviewData),
      });

      let result;
      try {
        result = await response.json();
      } catch (err) {
        throw new Error('Connection failed');
      }

      if (!response.ok) throw new Error(result.message || 'Failed to submit review');
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviewable-gigs'] });
      queryClient.invalidateQueries({ queryKey: ['my-reviews', user?._id] });
      setSuccessMessage('Review submitted successfully!');
      setComment('');
      setSelectedContract(null);
      setTimeout(() => setSuccessMessage(''), 3000);
    },
    onError: (err) => {
      setLocalError(err.message);
    },
  });

  const handleSubmitReview = (e) => {
    e.preventDefault();
    setLocalError('');
    if (!selectedContract) return;

    submitReviewMutation.mutate({
      revieweeId: selectedContract.reviewee._id,
      gigId: selectedContract.gigId,
      rating,
      comment: comment.trim(),
    });
  };

  const averageRating = receivedReviews && receivedReviews.length > 0
    ? Math.round((receivedReviews.reduce((acc, r) => acc + r.rating, 0) / receivedReviews.length) * 10) / 10
    : 0;

  return (
    <div className="p-6 md:p-8 flex flex-col gap-6 max-w-6xl mx-auto w-full text-slate-150 font-sans">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-extrabold text-white">Smart Reputation & Reviews</h2>
        <p className="text-xs text-slate-400">
          Reviews are verified and weighted proportionally based on gig budget to construct your platform credibility.
        </p>
      </div>

      {/* Tabs Switcher */}
      <div className="flex border-b border-slate-900 gap-6">
        <button
          onClick={() => { setActiveTab('received'); setSelectedContract(null); }}
          className={`pb-3 font-bold text-xs uppercase tracking-widest transition-colors relative ${
            activeTab === 'received' ? 'text-violet-400' : 'text-slate-500 hover:text-slate-350'
          }`}
        >
          Reviews Received
          {activeTab === 'received' && (
            <span className="absolute bottom-0 left-0 w-full h-[2px] bg-violet-500" />
          )}
        </button>
        <button
          onClick={() => { setActiveTab('give'); setSelectedContract(null); }}
          className={`pb-3 font-bold text-xs uppercase tracking-widest transition-colors relative ${
            activeTab === 'give' ? 'text-violet-400' : 'text-slate-500 hover:text-slate-350'
          }`}
        >
          Give a Review ({reviewableGigs?.length || 0})
          {activeTab === 'give' && (
            <span className="absolute bottom-0 left-0 w-full h-[2px] bg-violet-500" />
          )}
        </button>
      </div>

      {/* Tab content 1: Reviews Received */}
      {activeTab === 'received' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          {/* Average statistics sidecard */}
          <div className="md:col-span-1 bg-slate-900/40 border border-slate-850 rounded-2xl p-6 flex flex-col items-center gap-4 text-center">
            <div className="p-4 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-2xl">
              <Star className="h-8 w-8 fill-amber-500/20" />
            </div>
            <div>
              <p className="text-3xl font-extrabold text-white">{averageRating || 'New'}</p>
              <p className="text-[10px] text-slate-550 font-bold uppercase tracking-wider mt-1">Average Reputation Rating</p>
            </div>
            <div className="w-full border-t border-slate-850 pt-4 flex justify-around">
              <div>
                <p className="font-bold text-white text-sm">{receivedReviews?.length || 0}</p>
                <p className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">Total Reviews</p>
              </div>
              <div>
                <p className="font-bold text-emerald-400 text-sm">{receivedReviews?.filter(r => r.isVerified).length || 0}</p>
                <p className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">Verified</p>
              </div>
            </div>
          </div>

          {/* List of reviews */}
          <div className="md:col-span-2 space-y-4">
            {isReceivedLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 text-violet-500 animate-spin" />
              </div>
            ) : !receivedReviews || receivedReviews.length === 0 ? (
              <div className="text-center py-12 bg-slate-900/10 border border-slate-850 rounded-2xl text-xs text-slate-500 flex flex-col items-center gap-2">
                <MessageSquare className="h-8 w-8 text-slate-800" />
                <span>You haven't received any reviews yet. Complete gigs on the marketplace to start accumulating stars!</span>
              </div>
            ) : (
              receivedReviews.map((r) => (
                <div key={r._id} className="p-5 bg-slate-900/20 border border-slate-850 rounded-2xl space-y-3 relative overflow-hidden">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-white">{r.reviewer?.name}</p>
                      <p className="text-[10px] text-slate-500">Project: <strong>{r.gig?.title}</strong> (Budget Max: ${r.gig?.budgetMax})</p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className={`h-3.5 w-3.5 ${i < r.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-800'}`} />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 italic leading-relaxed">"{r.comment}"</p>
                  <div className="flex justify-between items-center text-[9px] text-slate-500 pt-2 border-t border-slate-900/50">
                    <span>Published: {new Date(r.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                    {r.isVerified && (
                      <span className="flex items-center gap-1 text-emerald-450 font-bold uppercase tracking-wider bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                        <CheckCircle className="h-2.5 w-2.5" />
                        Verified
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab content 2: Give a Review */}
      {activeTab === 'give' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          {/* List of reviewable contracts */}
          <div className="md:col-span-1 space-y-3">
            <h3 className="text-[10px] font-bold text-slate-550 uppercase tracking-widest px-1">Select Completed Contract</h3>
            {isReviewableLoading ? (
              <div className="flex justify-center py-6">
                <Loader2 className="h-5 w-5 text-violet-500 animate-spin" />
              </div>
            ) : !reviewableGigs || reviewableGigs.length === 0 ? (
              <div className="text-center py-8 bg-slate-900/10 border border-slate-850 rounded-2xl text-xs text-slate-500 px-4">
                No reviewable contracts found. Gigs must have status accepted/in-progress to be reviewable.
              </div>
            ) : (
              reviewableGigs.map((c) => (
                <button
                  key={c.gigId}
                  onClick={() => { setSelectedContract(c); setLocalError(''); }}
                  className={`w-full p-4 rounded-xl border text-left flex flex-col gap-2 transition-all ${
                    selectedContract?.gigId === c.gigId
                      ? 'bg-violet-600/10 border-violet-500 text-violet-400'
                      : 'bg-slate-900/20 border-slate-850 hover:bg-slate-900/40 text-slate-350 hover:text-slate-200'
                  }`}
                >
                  <div className="flex justify-between items-start w-full">
                    <h4 className="font-bold text-xs text-white truncate max-w-[150px]">{c.gigTitle}</h4>
                    <span className="text-[8px] font-bold uppercase px-1.5 py-0.5 bg-slate-800 border border-slate-700 text-slate-400 rounded">
                      {c.role}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-slate-500 mt-1">
                    <span>Hired: {c.reviewee?.name}</span>
                    <span className="font-bold text-emerald-450">${c.budget}</span>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Review form panel */}
          <div className="md:col-span-2">
            {selectedContract ? (
              <form onSubmit={handleSubmitReview} className="bg-slate-900/40 border border-slate-850 rounded-2xl p-6 space-y-5">
                <div>
                  <h3 className="font-bold text-sm text-white">Write Review for {selectedContract.reviewee?.name}</h3>
                  <p className="text-[10px] text-slate-500 mt-0.5">Collaborator Role: {selectedContract.role}</p>
                </div>

                {successMessage && (
                  <div className="p-3 bg-emerald-500/15 text-emerald-450 border border-emerald-500/20 rounded-xl text-xs font-semibold">
                    {successMessage}
                  </div>
                )}

                {localError && (
                  <div className="p-3 bg-rose-500/15 text-rose-450 border border-rose-500/20 rounded-xl text-xs font-semibold">
                    {localError}
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Select Rating Score</label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="focus:outline-none"
                      >
                        <Star className={`h-6 w-6 transition-colors ${
                          star <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-800'
                        }`} />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-bold">Write Your Comments</label>
                  <textarea
                    rows={4}
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Tell other users on SkillSphere how your experience was collaborating with this user..."
                    className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl focus:outline-none text-xs text-white resize-none"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedContract(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitReviewMutation.isPending}
                    className="flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 rounded-xl transition-colors shadow-md shadow-violet-500/10"
                  >
                    {submitReviewMutation.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>Submit Verification Feedback</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="bg-slate-900/10 border border-slate-850/50 rounded-2xl p-12 text-center text-xs text-slate-500 flex flex-col items-center gap-3">
                <Award className="h-10 w-10 text-slate-800" />
                <span>Select a completed contract from the list to leave review comments.</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
