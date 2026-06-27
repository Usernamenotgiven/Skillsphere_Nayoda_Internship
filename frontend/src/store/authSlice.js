import { createSlice } from '@reduxjs/toolkit';

// Retrieve values from localStorage to persist sessions
const token = localStorage.getItem('token') || null;
const userJson = localStorage.getItem('user');
let user = null;
try {
  user = userJson ? JSON.parse(userJson) : null;
} catch (e) {
  localStorage.removeItem('user');
}

const initialState = {
  user,
  token,
  isAuthenticated: !!token && !!user,
  isLoading: false,
  error: null,
  twoFactorEmail: null,
  registeredEmail: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    authStart: (state) => {
      state.isLoading = true;
      state.error = null;
    },
    authSuccess: (state, action) => {
      const { user, token } = action.payload;
      state.isLoading = false;
      state.isAuthenticated = true;
      state.user = user;
      state.token = token;
      state.twoFactorEmail = null;
      state.registeredEmail = null;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
    },
    authFailure: (state, action) => {
      state.isLoading = false;
      state.error = action.payload;
    },
    setTwoFactorRequired: (state, action) => {
      state.isLoading = false;
      state.twoFactorEmail = action.payload;
    },
    setRegisteredEmail: (state, action) => {
      state.isLoading = false;
      state.registeredEmail = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    logoutUser: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.isLoading = false;
      state.error = null;
      state.twoFactorEmail = null;
      state.registeredEmail = null;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    },
  },
});

export const {
  authStart,
  authSuccess,
  authFailure,
  setTwoFactorRequired,
  setRegisteredEmail,
  clearError,
  logoutUser,
} = authSlice.actions;

export default authSlice.reducer;
