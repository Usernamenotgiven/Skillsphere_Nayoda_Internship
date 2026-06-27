import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { authStart, authSuccess, authFailure } from '../store/authSlice.js';
import { Shield, Key, Loader2 } from 'lucide-react';

export default function VerifyEmail() {
  const [code, setCode] = useState('');
  const [localError, setLocalError] = useState('');

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, error, registeredEmail } = useSelector((state) => state.auth);

  useEffect(() => {
    // If we don't know who is verifying, send them back
    if (!registeredEmail) {
      navigate('/register');
    }
  }, [registeredEmail, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    dispatch(authStart());

    try {
      const response = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: registeredEmail, code }),
      });

      let data;
      try {
        data = await response.json();
      } catch (parseErr) {
        throw new Error('Server network error. Please verify the backend service is running.');
      }

      if (!response.ok) {
        throw new Error(data.message || 'Verification failed');
      }

      dispatch(authSuccess({ user: data.user, token: data.token }));
      navigate('/');
    } catch (err) {
      dispatch(authFailure(err.message));
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden font-sans">
      <div className="absolute top-0 right-0 h-96 w-96 bg-violet-600/10 rounded-full blur-[120px]" />
      <div className="absolute bottom-0 left-0 h-96 w-96 bg-blue-600/10 rounded-full blur-[120px]" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md z-10">
        <div className="flex justify-center">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-violet-600 to-blue-600 flex items-center justify-center shadow-lg shadow-violet-500/20">
            <Key className="h-6 w-6 text-white" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold tracking-tight text-white">
          Verify Email
        </h2>
        <p className="mt-2 text-center text-sm text-slate-400">
          Enter the 6-digit confirmation code sent to <span className="text-violet-400 font-semibold">{registeredEmail}</span>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-10">
        <div className="bg-slate-900/60 backdrop-blur-md py-8 px-4 shadow-xl rounded-2xl border border-slate-800/80 sm:px-10">
          
          {(error || localError) && (
            <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-medium">
              {error || localError}
            </div>
          )}

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="code" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider text-center mb-2">
                Verification Code
              </label>
              <input
                id="code"
                type="text"
                required
                maxLength={6}
                placeholder="0 0 0 0 0 0"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="block w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all placeholder-slate-700 text-lg font-bold tracking-[0.3em] text-center text-white"
              />
            </div>

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-violet-500 disabled:opacity-50 transition-all duration-300 transform active:scale-[0.98]"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  'Confirm & Verify'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
