import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { authStart, authSuccess, authFailure, setTwoFactorRequired, setRegisteredEmail } from '../store/authSlice.js';
import { Shield, Mail, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, error, twoFactorEmail } = useSelector((state) => state.auth);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    dispatch(authStart());

    try {
      const payload = twoFactorEmail
        ? { email: twoFactorEmail, password, twoFactorCode }
        : { email, password };

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      let data;
      try {
        data = await response.json();
      } catch (parseErr) {
        throw new Error('Server network error. Please verify the backend service is running.');
      }

      if (!response.ok) {
        if (data.notVerified) {
          // Account unverified, redirect to verify screen
          dispatch(setRegisteredEmail(data.email));
          dispatch(authFailure(null));
          navigate('/verify-email');
          return;
        }
        throw new Error(data.message || 'Login failed');
      }

      if (data.twoFactorRequired) {
        dispatch(setTwoFactorRequired(data.email));
      } else {
        dispatch(authSuccess({ user: data.user, token: data.token }));
        navigate('/');
      }
    } catch (err) {
      dispatch(authFailure(err.message));
    }
  };

  const handleGoogleLogin = async () => {
    dispatch(authStart());
    try {
      // Mock Google Login API Call
      const googlePayload = {
        name: 'Google User',
        email: 'googleuser@gmail.com',
        googleId: 'google_oauth_123456789',
        role: 'freelancer', // default fallback, normally requests role selection if first time
      };

      const response = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(googlePayload),
      });

      let data;
      try {
        data = await response.json();
      } catch (parseErr) {
        throw new Error('Server network error. Please verify the backend service is running.');
      }

      if (!response.ok) {
        throw new Error(data.message || 'Google Login failed');
      }

      dispatch(authSuccess({ user: data.user, token: data.token }));
      navigate('/');
    } catch (err) {
      dispatch(authFailure(err.message));
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden font-sans">
      {/* Background ambient spots */}
      <div className="absolute top-0 right-0 h-96 w-96 bg-violet-600/10 rounded-full blur-[120px]" />
      <div className="absolute bottom-0 left-0 h-96 w-96 bg-blue-600/10 rounded-full blur-[120px]" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md z-10">
        <div className="flex justify-center">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-violet-600 to-blue-600 flex items-center justify-center shadow-lg shadow-violet-500/20">
            <Shield className="h-6 w-6 text-white" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold tracking-tight text-white">
          {twoFactorEmail ? 'Two-Factor Authentication' : 'Welcome to SkillSphere'}
        </h2>
        <p className="mt-2 text-center text-sm text-slate-400">
          {twoFactorEmail 
            ? 'Enter the 2FA code sent to your email' 
            : 'Login to access your hyperlocal freelance profile'}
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
            {twoFactorEmail ? (
              <div>
                <label htmlFor="2fa-code" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  2FA Code
                </label>
                <div className="mt-2 relative rounded-md shadow-sm">
                  <input
                    id="2fa-code"
                    type="text"
                    required
                    maxLength={6}
                    placeholder="Enter 6-digit code"
                    value={twoFactorCode}
                    onChange={(e) => setTwoFactorCode(e.target.value)}
                    className="block w-full px-4 py-3 bg-slate-950 border border-slate-850 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all placeholder-slate-600 text-sm font-semibold tracking-[0.2em] text-center"
                  />
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label htmlFor="email" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Email Address
                  </label>
                  <div className="mt-2 relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail className="h-4 w-4 text-slate-500" />
                    </div>
                    <input
                      id="email"
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="block w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all placeholder-slate-600 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center">
                    <label htmlFor="password" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      Password
                    </label>
                    <Link
                      to="/forgot-password"
                      className="text-xs font-semibold text-violet-400 hover:text-violet-300 transition-colors"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="mt-2 relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Lock className="h-4 w-4 text-slate-500" />
                    </div>
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="block w-full pl-10 pr-10 py-3 bg-slate-950 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all placeholder-slate-600 text-sm"
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="text-slate-500 hover:text-slate-350 focus:outline-none"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-violet-500 disabled:opacity-50 transition-all duration-300 transform active:scale-[0.98]"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : twoFactorEmail ? (
                  'Verify & Log In'
                ) : (
                  'Sign In'
                )}
              </button>
            </div>
          </form>

          {!twoFactorEmail && (
            <>
              <div className="mt-6">
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-800" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase tracking-widest">
                    <span className="px-2 bg-slate-900/60 text-slate-500">Or continue with</span>
                  </div>
                </div>

                <div className="mt-6">
                  <button
                    onClick={handleGoogleLogin}
                    disabled={isLoading}
                    className="w-full flex justify-center items-center gap-2 py-3 px-4 bg-slate-950 border border-slate-800 rounded-xl shadow-sm text-xs font-semibold text-slate-300 hover:bg-slate-900 hover:text-white transition-all duration-300"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" width="24" height="24" xmlns="http://www.w3.org/2000/svg">
                      <g transform="matrix(1, 0, 0, 1, 0, 0)">
                        <path d="M21.35,11.1H12v2.7h5.38C16.88,16.54,14.73,18,12,18c-3.31,0-6-2.69-6-6s2.69-6,6-6c1.47,0,2.83,0.54,3.88,1.42l2.03-2.03C16.27,3.92,14.24,3.2,12,3.2C7.14,3.2,3.2,7.14,3.2,12s3.94,8.8,8.8,8.8c4.68,0,8.74-3.37,8.74-8.8C20.74,11.66,21.35,11.1,21.35,11.1z" fill="#7C3AED" />
                      </g>
                    </svg>
                    Google Authentication
                  </button>
                </div>
              </div>

              <div className="mt-6 text-center">
                <p className="text-xs text-slate-500">
                  New to SkillSphere?{' '}
                  <Link
                    to="/register"
                    className="font-bold text-violet-400 hover:text-violet-300 transition-colors"
                  >
                    Create a free account
                  </Link>
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
