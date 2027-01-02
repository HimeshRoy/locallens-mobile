import api from "./axios";

interface LoginPayload {
  identifier: string;
  password: string;
}

interface RegisterPayload {
  fullName: string;
  username: string;
  email: string;
  password: string;
  verificationToken: string;
}

interface VerifyOtpPayload {
  email: string;
  otp: string;
}

interface ResetPasswordPayload {
  email: string;
  resetToken: string;
  newPassword: string;
}

export const authApi = {
  login: async (payload: LoginPayload) => {
    const response = await api.post("/auth/login", payload);
    return response.data;
  },

  sendRegisterOtp: async (email: string) => {
    const response = await api.post("/auth/register/send-otp", { email });
    return response.data;
  },

  verifyRegisterOtp: async (payload: VerifyOtpPayload) => {
    const response = await api.post("/auth/register/verify-otp", payload);
    return response.data;
  },

  register: async (payload: RegisterPayload) => {
    const response = await api.post("/auth/register", payload);
    return response.data;
  },

  forgotPassword: async (email: string) => {
    const response = await api.post("/auth/forgot-password", { email });
    return response.data;
  },

  verifyResetOtp: async (payload: VerifyOtpPayload) => {
    const response = await api.post("/auth/verify-reset-otp", payload);
    return response.data;
  },

  resetPassword: async (payload: ResetPasswordPayload) => {
    const response = await api.post("/auth/reset-password", payload);
    return response.data;
  },

  getMe: async () => {
    const response = await api.get("/users/me");
    return response.data;
  },

  getMyReviews: async () => {
    const response = await api.get("/users/me/reviews");
    return response.data;
  },

  checkUsername: async (username: string) => {
    const response = await api.get("/auth/check-username", {
      params: { username },
    });
    return response.data;
  },

  checkEmail: async (email: string) => {
    const response = await api.get("/auth/check-email", {
      params: { email },
    });
    return response.data;
  },
};
