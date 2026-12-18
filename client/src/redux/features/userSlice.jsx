import { createSlice } from "@reduxjs/toolkit";

export const userSlice = createSlice({
  name: "user",
  initialState: {
    user: null,
    pendingRegistration: null,
    pendingPasswordReset: null,
  },
  reducers: {
    setUser: (state, action) => {
      state.user = action.payload;
    },
    clearUser: (state) => {
      state.user = null;
      state.pendingRegistration = null;
      state.pendingPasswordReset = null;
    },
    setPendingRegistration: (state, action) => {
      state.pendingRegistration = action.payload; // { name,email,password,otpSentAt }
    },
    clearPendingRegistration: (state) => {
      state.pendingRegistration = null;
    },
    setPendingPasswordReset: (state, action) => {
      state.pendingPasswordReset = action.payload; // { email, otpSentAt, resetToken }
    },
    clearPendingPasswordReset: (state) => {
      state.pendingPasswordReset = null;
    },
    updateNotifications: (state, action) => {
      if (state.user) {
        state.user.notification = action.payload;
      }
    },
  },
});

export const { setUser, clearUser, updateNotifications, setPendingRegistration, clearPendingRegistration, setPendingPasswordReset, clearPendingPasswordReset } = userSlice.actions;
export default userSlice.reducer;
