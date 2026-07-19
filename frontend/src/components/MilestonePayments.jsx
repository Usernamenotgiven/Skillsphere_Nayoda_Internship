import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CreditCard, ShieldCheck, HelpCircle, Loader2, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function MilestonePayments({ gig, proposals, token, user }) {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [activeMilestoneIndex, setActiveMilestoneIndex] = useState(null);

  const isClient = user?.role === 'client';
  const isOwner = isClient && gig && (gig.client?._id === user?._id || gig.client === user?._id);

  // Find accepted proposal to get the freelancer ID
  const acceptedProposal = proposals?.find((p) => p.status === 'accepted');

  // 1. Fund milestone mutation
  const fundMutation = useMutation({
    mutationFn: async ({ milestoneIndex }) => {
      if (!acceptedProposal) throw new Error('No freelancer hired for this gig yet');
      const response = await fetch('/api/payments/escrow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          gigId: gig._id,
          proposalId: acceptedProposal._id,
          milestoneIndex,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Payment failed');
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gig', gig._id] });
      setModalOpen(false);
      setActiveMilestoneIndex(null);
    },
    onError: (err) => {
      alert(err.message);
    },
  });

  // 2. Release milestone mutation
  const releaseMutation = useMutation({
    mutationFn: async ({ milestoneIndex }) => {
      const response = await fetch('/api/payments/release', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          gigId: gig._id,
          milestoneIndex,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Failed to release payment');
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gig', gig._id] });
    },
    onError: (err) => {
      alert(err.message);
    },
  });

  const handleOpenCheckout = (idx) => {
    setActiveMilestoneIndex(idx);
    setModalOpen(true);
  };

  const handleProcessPayment = (e) => {
    e.preventDefault();
    if (activeMilestoneIndex === null) return;
    fundMutation.mutate({ milestoneIndex: activeMilestoneIndex });
  };

  if (!gig.milestones || gig.milestones.length === 0) {
    return null;
  }

  return (
    <div className="bg-slate-900/40 border border-slate-850 rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-850 pb-3">
        <h3 className="font-bold text-sm text-white">Milestone Escrows</h3>
        <span className="flex items-center gap-1 text-[10px] text-slate-550 font-bold uppercase tracking-wider">
          <ShieldCheck className="h-3.5 w-3.5 text-violet-400" />
          Escrow Secured
        </span>
      </div>

      <div className="space-y-3">
        {gig.milestones.map((m, idx) => (
          <div key={idx} className="p-3.5 bg-slate-950 border border-slate-855 rounded-xl flex flex-col gap-2">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold text-slate-200">{m.title}</p>
                <p className="text-[10px] text-emerald-450 font-extrabold mt-0.5">${m.amount.toLocaleString()}</p>
              </div>

              {/* Status Badge */}
              <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider ${
                m.status === 'paid'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : m.status === 'in-progress'
                  ? 'bg-amber-500/10 text-amber-450 border border-amber-500/20'
                  : 'bg-slate-900 text-slate-500 border border-slate-800'
              }`}>
                {m.status === 'paid' ? 'Released' : m.status === 'in-progress' ? 'Escrowed' : 'Unfunded'}
              </span>
            </div>

            {/* Actions for Client Owner */}
            {isOwner && acceptedProposal && (
              <div className="pt-1.5 flex justify-end">
                {m.status === 'pending' && (
                  <button
                    onClick={() => handleOpenCheckout(idx)}
                    disabled={fundMutation.isPending}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 bg-violet-600 hover:bg-violet-750 text-white rounded-lg text-[10px] font-bold tracking-wider uppercase transition-colors"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Fund Milestone</span>
                  </button>
                )}
                {m.status === 'in-progress' && (
                  <button
                    onClick={() => releaseMutation.mutate({ milestoneIndex: idx })}
                    disabled={releaseMutation.isPending}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 bg-emerald-600 hover:bg-emerald-750 text-white rounded-lg text-[10px] font-bold tracking-wider uppercase transition-colors"
                  >
                    {releaseMutation.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    <span>Release Funds</span>
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Stripe Interactive Checkout Mock Dialog */}
      {modalOpen && activeMilestoneIndex !== null && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form 
            onSubmit={handleProcessPayment} 
            className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl p-6 space-y-4 text-left"
          >
            <div>
              <h3 className="font-extrabold text-sm text-white">Stripe Escrow Checkout</h3>
              <p className="text-[10px] text-slate-500 mt-0.5">
                Funding: <strong>{gig.milestones[activeMilestoneIndex]?.title}</strong> ($
                {gig.milestones[activeMilestoneIndex]?.amount})
              </p>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Card Details</label>
                <div className="px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    placeholder="4242 •••• •••• 4242"
                    defaultValue="4242 4242 4242 4242"
                    className="bg-transparent text-xs text-white placeholder-slate-600 focus:outline-none w-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Expiry Date</label>
                  <input
                    type="text"
                    required
                    placeholder="MM/YY"
                    defaultValue="12/28"
                    className="px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none w-full"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">CVC / CVV</label>
                  <input
                    type="text"
                    required
                    placeholder="123"
                    defaultValue="123"
                    className="px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none w-full"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => { setModalOpen(false); setActiveMilestoneIndex(null); }}
                className="flex-1 py-2 text-xs font-bold text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={fundMutation.isPending}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold tracking-wider uppercase shadow-md shadow-violet-500/10"
              >
                {fundMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <>
                    <span>Pay Secure</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
