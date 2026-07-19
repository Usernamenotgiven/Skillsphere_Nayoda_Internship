import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Star, ShieldAlert, CheckCircle, MessageSquare, Loader2, Send } from 'lucide-react';

export default function ReviewsSection({ revieweeId, gigId }) {
  const { token, user } = useSelector((state) => state.auth);
  const queryClient = useQueryClient();

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [localError, setLocalError] = useState('');

  // 1. Fetch Reviews received by reviewee
  const { data: reviews, isLoading } = useQuery({
    queryKey: ['reviews', revieweeId],
    queryFn: async () => {
      const response = await fetch(`/api/reviews/user/${revieweeId}`);
      if (!response.ok) throw new Error('Failed to fetch reviews');
      const result = await response.json();
      return result.reviews;
    },
    enabled: !!revieweeId,
  });

  // 2. Submit Review Mutation (Only allowed if owner client / completed)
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
      queryClient.invalidateQueries({ queryKey: ['reviews', revieweeId] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      setSuccessMessage('Review submitted successfully!');
      setComment('');
      setTimeout(() => setSuccessMessage(''), 3000);
    },
    onError: (err) => {
      setLocalError(err.message);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');
    submitReviewMutation.mutate({
      revieweeId,
      gigId,
      rating,
      comment: comment.trim(),
    });
  };

  const averageRating = reviews && reviews.length > 0
    ? Math.round((reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length) * 10) / 10
    : 0;

  return (
    <div className="space-y-6">
      {/* Overview ratings header */}
      <div className="bg-slate-900/40 border border-slate-850 rounded-xl p-5 flex items-center justify-between">
        <div>
          <h3 className="font-bold text-sm text-slate-300 uppercase tracking-wider">Client Reviews</h3>
          <p className="text-xs text-slate-500 mt-0.5">Rating based on verified hyperlocal gig completion</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-right">
            <p className="text-lg font-extrabold text-white">{averageRating || 'New'}</p>
            <p className="text-[10px] text-slate-550 uppercase font-bold tracking-widest">{reviews?.length || 0} reviews</p>
          </div>
          <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-lg">
            <Star className="h-5 w-5 fill-amber-500/20" />
          </div>
        </div>
      </div>

      {/* Review Submission Box (Rendered conditionally if gigId present, e.g. for completed tasks) */}
      {gigId && user?.role === 'client' && (
        <form onSubmit={handleSubmit} className="bg-slate-900/40 border border-slate-850 rounded-xl p-5 space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-350 border-b border-slate-850 pb-2">Rate Freelancer Performance</h4>
          
          {successMessage && (
            <div className="p-2.5 bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 rounded text-xs font-semibold">
              {successMessage}
            </div>
          )}

          {localError && (
            <div className="p-2.5 bg-rose-500/15 text-rose-450 border border-rose-500/20 rounded text-xs font-semibold">
              {localError}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Select Rating Score</label>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="focus:outline-none"
                >
                  <Star className={`h-5 w-5 transition-colors ${
                    star <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-700'
                  }`} />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Add Review Message</label>
            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Detail your experience collaborating with this professional..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none text-xs text-white resize-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitReviewMutation.isPending}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-violet-600 hover:bg-violet-750 rounded-lg transition-colors"
            >
              {submitReviewMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>Submit Review</span>
            </button>
          </div>
        </form>
      )}

      {/* Review feed list */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="flex justify-center p-4">
            <Loader2 className="h-6 w-6 text-violet-500 animate-spin" />
          </div>
        ) : !reviews || reviews.length === 0 ? (
          <div className="text-center p-8 bg-slate-900/10 border border-slate-850/50 rounded-xl text-xs text-slate-500 flex flex-col items-center gap-1.5">
            <MessageSquare className="h-6 w-6 text-slate-750" />
            <span>No client reviews recorded yet.</span>
          </div>
        ) : (
          reviews.map((r) => (
            <div key={r._id} className="p-4 bg-slate-900/20 border border-slate-850 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-white">{r.reviewer?.name}</p>
                  <p className="text-[9px] text-slate-500">Tied to: {r.gig?.title}</p>
                </div>
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star 
                      key={i} 
                      className={`h-3 w-3 ${
                        i < r.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-850'
                      }`} 
                    />
                  ))}
                </div>
              </div>
              <p className="text-xs text-slate-400 italic">"{r.comment}"</p>
              
              <div className="flex items-center gap-1 pt-1 justify-between text-[9px]">
                <span className="text-slate-600">
                  {new Date(r.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
                {r.isVerified && (
                  <span className="flex items-center gap-1 text-emerald-450 font-bold uppercase tracking-wider">
                    <CheckCircle className="h-3 w-3" />
                    Verified Review
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
