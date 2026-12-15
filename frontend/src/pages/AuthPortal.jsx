/* eslint-disable no-unused-vars */

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  ShieldCheck,
  Eye,
  EyeOff,
  ArrowRight,
  KeyRound,
  Smartphone,
  Database,
  ShieldAlert,
  Mail,
  User,
  LockKeyhole,
  ArrowLeft,
  Loader2,
  Fingerprint,
  ScanFace,
  Activity,
  GlobeLock,
  Shield,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

import toast from "react-hot-toast";

import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const AuthPortal = () => {
  const navigate = useNavigate();
  const { token: resetToken } = useParams();
  const { getProfile } = useAuth();
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);

  const [view, setView] = useState(resetToken ? "reset" : "login");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    otp: "",
    newPassword: "",
  });

  const updateField = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // LOGIN API


const handleLogin = async (e) => {
  e.preventDefault();

  console.log("LOGIN FORM SUBMITTED");

  try {
    setLoading(true);

    const payload = {
      email: formData.email.trim(),
      password: formData.password,
    };

    if (requiresTwoFactor) {
      payload.token = formData.otp.trim();
    }

    console.log("SENDING LOGIN REQUEST");

    const response = await api.post("/auth/login", payload);

    console.log("LOGIN API SUCCESS:", response.data);

    const authToken = response.data?.token;

    if (!authToken) {
      toast.error("Login token was not returned.");
      return;
    }

    localStorage.setItem("token", authToken);

    console.log("TOKEN SAVED");

    await getProfile();

    console.log("PROFILE FETCH SUCCESS");

    toast.success(response.data?.message || "Login successful!");

    navigate("/dashboard");

  } catch (error) {
    console.error("LOGIN FLOW ERROR:", error);
    console.error("BACKEND RESPONSE:", error.response?.data);

    const data = error.response?.data;

    if (data?.requiresTwoFactor) {
      setRequiresTwoFactor(true);
      toast("Enter your authenticator app code.", { icon: "🔐" });
      return;
    }

    if (requiresTwoFactor) {
      setFormData((prev) => ({ ...prev, otp: "" }));
    }

    toast.error(data?.message || "Login failed. Please try again.");

  } finally {
    setLoading(false);
  }
};



  // REGISTER API

const handleRegister = async (e) => {
  e.preventDefault();

  const payload = {
    name: formData.name.trim(),
    username: formData.username.trim(),
    email: formData.email.trim(),
    password: formData.password,
  };

  console.log("REGISTER PAYLOAD:", {
    ...payload,
    password: "[HIDDEN]",
  });

  try {
    setLoading(true);

    const response = await api.post("/auth/register", payload);

    console.log("REGISTER SUCCESS:", response.data);

    toast.success(
      response.data?.message || "Account created successfully!"
    );

    setFormData((prev) => ({
      ...prev,
      name: "",
      username: "",
      email: "",
      password: "",
      otp: "",
    }));

    setView("login");

  } catch (error) {
    console.error("REGISTER ERROR:", error);
    console.error("STATUS:", error.response?.status);
    console.error("SERVER RESPONSE:", error.response?.data);

    toast.error(
      error.response?.data?.message ||
      "Registration failed. Please try again."
    );

  } finally {
    setLoading(false);
  }
};


  // FORGOT PASSWORD API
  const handleForgot = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const response = await api.post("/auth/forgot-password", {
        email: formData.email.trim(),
      });

      toast.success(
        response.data?.message ||
          "If the account exists, recovery instructions will be sent."
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to process your recovery request."
      );
    } finally {
      setLoading(false);
    }
  };

  // RESET PASSWORD API
  const handleReset = async (e) => {
    e.preventDefault();

    if (!resetToken) {
      toast.error("Password reset token is missing.");
      return;
    }

    if (formData.newPassword.length < 8) {
      toast.error("Password must contain at least 8 characters.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post(
        `/auth/reset-password/${resetToken}`,
        {
          password: formData.newPassword,
        }
      );

      toast.success(
        response.data?.message || "Password updated successfully!"
      );

      setFormData((prev) => ({
        ...prev,
        password: "",
        newPassword: "",
      }));

      navigate("/");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Password reset failed. Token may be invalid or expired."
      );
    } finally {
      setLoading(false);
    }
  };

  const isRegister = view === "register";

  // SECURITY FEATURES
  const features = [
    {
      icon: Fingerprint,
      title: "Biometric Security",
      description: "Identity protection",
    },
    {
      icon: Database,
      title: "Data Encryption",
      description: "Protected information",
    },
    {
      icon: ScanFace,
      title: "Multi-Factor Auth",
      description: "Extra verification",
    },
    {
      icon: ShieldAlert,
      title: "Threat Prevention",
      description: "Active protection",
    },
  ];

  return (
    <main className="auth-background relative flex min-h-screen w-full items-center justify-center overflow-hidden p-3 sm:p-6 lg:p-8">

      <style>{`
        @keyframes authFade {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes authFloat {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-12px);
          }
        }

        @keyframes authPulse {
          0%, 100% {
            opacity: 1;
            box-shadow: 0 0 0 0 rgba(167, 139, 250, 0.4);
          }
          50% {
            opacity: 0.7;
            box-shadow: 0 0 0 7px rgba(167, 139, 250, 0);
          }
        }

        .auth-fade {
          animation: authFade 0.45s cubic-bezier(.22, 1, .36, 1) both;
        }

        .auth-float {
          animation: authFloat 5s ease-in-out infinite;
        }

        .auth-pulse {
          animation: authPulse 2s infinite;
        }

        .auth-card,
        .auth-card * {
          box-sizing: border-box;
        }

        .auth-card {
          isolation: isolate;
        }

        .auth-form-panel,
        .auth-brand-panel {
          min-width: 0;
        }

        .auth-form-panel {
          padding: 42px 48px;
        }

        .auth-brand-panel {
          flex-shrink: 0;
          padding: 42px 48px;
        }

        .auth-input {
          width: 100%;
          min-height: 50px;
          border: 1px solid rgba(139, 124, 246, 0.22);
          background: rgba(18, 19, 43, 0.85);
          color: #f5f3ff;
          border-radius: 12px;
          padding: 13px 15px;
          font-size: 13px;
          outline: none;
          transition: all 0.25s ease;
        }

        .auth-input::placeholder {
          color: #777995;
        }

        .auth-input:focus {
          border-color: #8b7cf6;
          box-shadow: 0 0 0 3px rgba(139, 124, 246, 0.13);
          background: rgba(25, 25, 57, 0.95);
        }

        .auth-label {
          display: block;
          color: #b8b5ff;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          margin-bottom: 9px;
        }

        .auth-button {
          background: linear-gradient(
            110deg,
            #5145cd,
            #7965ed 55%,
            #a78bfa
          );
          transition: all 0.3s ease;
        }

        .auth-button:hover {
          filter: brightness(1.13);
          box-shadow: 0 10px 28px rgba(124, 101, 237, 0.28);
          transform: translateY(-2px);
        }

        .auth-button:disabled {
          opacity: 0.65;
          cursor: not-allowed;
          transform: none;
        }

        .auth-feature {
          background: rgba(81, 69, 205, 0.10);
          border: 1px solid rgba(139, 124, 246, 0.18);
          min-height: 65px;
          transition: all 0.25s ease;
        }

        .auth-feature:hover {
          background: rgba(81, 69, 205, 0.20);
          border-color: rgba(139, 124, 246, 0.4);
          transform: translateY(-2px);
        }

        .auth-icon-box {
          background: rgba(139, 124, 246, 0.12);
          border: 1px solid rgba(167, 139, 250, 0.22);
        }

        .auth-background {
          background:
            radial-gradient(circle at 10% 15%, rgba(124, 101, 237, 0.18), transparent 35%),
            radial-gradient(circle at 90% 85%, rgba(168, 139, 250, 0.13), transparent 38%),
            linear-gradient(135deg, #080b18 0%, #11132b 50%, #17132e 100%);
        }

        @media (max-width: 1023px) {
          .auth-card {
            max-width: 560px;
          }

          .auth-form-panel {
            padding: 38px 34px;
          }
        }

        @media (max-width: 480px) {
          .auth-form-panel {
            padding: 28px 22px;
          }

          .auth-card {
            border-radius: 20px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .auth-fade,
          .auth-float,
          .auth-pulse {
            animation: none;
          }

          .auth-card * {
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      {/* BACKGROUND GLOW EFFECTS */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-violet-500/10 blur-[120px]" />

      <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-purple-400/10 blur-[120px]" />

      <div className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/5 blur-[120px]" />

      {/* MAIN AUTH CARD */}
      <section className="auth-card relative z-10 flex min-h-160 w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-violet-400/15 bg-[#0d1025]/95 shadow-2xl shadow-black/50 backdrop-blur-2xl lg:flex-row">

        {/* LEFT PANEL - AUTH FORM */}
        <div className="auth-form-panel relative z-20 flex min-h-150 w-full flex-col justify-center lg:min-h-170 lg:w-1/2">

          {/* BRAND HEADER */}
          <div className="mb-8 flex items-center justify-between gap-3">

            <div className="flex items-center gap-3">

              <div className="auth-icon-box flex h-12 w-12 items-center justify-center rounded-2xl text-violet-300 shadow-lg shadow-violet-500/10">
                <Fingerprint size={25} />
              </div>

              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-white">
                  CyberShield
                </h1>

                <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-violet-400">
                  Digital Defense
                </p>
              </div>

            </div>

            <div className="hidden items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-2 text-[10px] font-semibold text-violet-300 sm:flex">
              <span className="auth-pulse h-2 w-2 rounded-full bg-violet-400" />
              Protected Session
            </div>

          </div>

          {/* LOGIN */}
          {view === "login" && (
            <div key="login" className="auth-fade">

              <div className="mb-8">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-violet-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-violet-300">
                  <Sparkles size={12} />
                  Welcome Back
                </div>

                <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  Access Your
                  <span className="block bg-linear-to-r from-violet-400 to-purple-300 bg-clip-text text-transparent">
                    Secure Space.
                  </span>
                </h2>

                <p className="mt-3 text-sm leading-6 text-slate-400">
                  Sign in to manage your digital identity and security.
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-5">

                {/* USERNAME */}
               {/* EMAIL */}
<div>
  <label className="auth-label">
    Email Address
  </label>

  <div className="relative">
    <Mail
      size={17}
      className="absolute left-4 top-1/2 -translate-y-1/2 text-violet-400"
    />

    <input
      className="auth-input pl-11"
      type="email"
      name="email"
      placeholder="Enter your registered email"
      value={formData.email}
      onChange={updateField}
      autoComplete="email"
      required
    />
  </div>
</div>

                {/* PASSWORD */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="auth-label mb-0">
                      Password
                    </label>

                    <button
                      type="button"
                      onClick={() => setView("forgot")}
                      className="text-xs font-semibold text-violet-400 transition hover:text-violet-200"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <div className="relative">
                    <LockKeyhole
                      size={17}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-violet-400"
                    />

                    <input
                      className="auth-input pl-11 pr-12"
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder="Enter your password"
                      value={formData.password}
                      onChange={updateField}
                      autoComplete="current-password"
                      required
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-violet-400 transition hover:text-violet-200"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? (
                        <EyeOff size={17} />
                      ) : (
                        <Eye size={17} />
                      )}
                    </button>
                  </div>
                </div>

                {/* OPTIONAL 2FA */}
               {/* TWO FACTOR AUTHENTICATION */}
{requiresTwoFactor && (
  <div className="auth-fade">
    <div className="mb-2 flex items-center justify-between">
      <label className="auth-label mb-0">
        Authentication Code
      </label>

      <span className="text-[10px] font-semibold text-violet-400">
        2FA Verification
      </span>
    </div>

    <div className="relative">
      <Smartphone
        size={17}
        className="absolute left-4 top-1/2 -translate-y-1/2 text-violet-400"
      />

      <input
        className="auth-input pl-11 tracking-[0.4em] text-center"
        type="text"
        name="otp"
        placeholder="000000"
        value={formData.otp}
        onChange={updateField}
        maxLength={6}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        required
        autoFocus
      />
    </div>

    <p className="mt-2 text-xs leading-5 text-slate-500">
      <ShieldCheck
        size={13}
        className="mr-1 inline text-violet-400"
      />
      Open Google Authenticator or Microsoft Authenticator
      and enter your 6-digit security code.
    </p>
  </div>
)}

                {/* LOGIN BUTTON */}
                <button
                  type="submit"
                  disabled={loading}
                  className="auth-button mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-4 text-sm font-bold text-white shadow-lg shadow-violet-500/20"
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Signing In...
                    </>
                  ) : (
                    <>
                      Sign In Securely
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>

              </form>

              {/* REGISTER LINK */}
              <p className="mt-8 text-center text-sm text-slate-400">
                Don't have an account?{" "}

                <button
                  type="button"
                  onClick={() => setView("register")}
                  className="font-bold text-violet-400 underline underline-offset-4 transition hover:text-violet-200"
                >
                  Create Account
                </button>
              </p>

            </div>
          )}

          {/* REGISTER */}
          {view === "register" && (
            <div key="register" className="auth-fade">

              <div className="mb-6">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-violet-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-violet-300">
                  <Shield size={12} />
                  Join the Network
                </div>

                <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  Create Your
                  <span className="block bg-linear-to-r from-violet-400 to-purple-300 bg-clip-text text-transparent">
                    Secure Identity.
                  </span>
                </h2>

                <p className="mt-3 text-sm leading-6 text-slate-400">
                  Set up your account and take control of your digital protection.
                </p>
              </div>

              <form onSubmit={handleRegister} className="space-y-4">

                {/* NAME */}
                <div>
                  <label className="auth-label">
                    Full Name
                  </label>

                  <input
                    className="auth-input"
                    type="text"
                    name="name"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={updateField}
                    autoComplete="name"
                    required
                  />
                </div>

                {/* USERNAME */}
                <div>
                  <label className="auth-label">
                    Username
                  </label>

                  <input
                    className="auth-input"
                    type="text"
                    name="username"
                    placeholder="Choose a username"
                    value={formData.username}
                    onChange={updateField}
                    autoComplete="username"
                    required
                  />
                </div>

                {/* EMAIL */}
                

{/* EMAIL */}
<div>
  <label className="auth-label">
    Email Address
  </label>

  <div className="relative">
    <Mail
      size={17}
      className="absolute left-4 top-1/2 -translate-y-1/2 text-violet-400"
    />

    <input
      className="auth-input pl-11"
      type="email"
      name="email"
      placeholder="Enter your registered email"
      value={formData.email}
      onChange={updateField}
      autoComplete="email"
      required
    />
  </div>
</div>



                {/* PASSWORD */}
                <div>
                  <label className="auth-label">
                    Password
                  </label>

                  <div className="relative">
                    <LockKeyhole
                      size={17}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-violet-400"
                    />

                    <input
                      className="auth-input pl-11 pr-12"
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder="Create a strong password"
                      value={formData.password}
                      onChange={updateField}
                      autoComplete="new-password"
                      minLength={8}
                      required
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-violet-400 transition hover:text-violet-200"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? (
                        <EyeOff size={17} />
                      ) : (
                        <Eye size={17} />
                      )}
                    </button>
                  </div>

                  <p className="mt-2 text-[10px] text-slate-500">
                    Use at least 8 characters for your password.
                  </p>
                </div>

                {/* REGISTER BUTTON */}
                <button
                  type="submit"
                  disabled={loading}
                  className="auth-button mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-4 text-sm font-bold text-white shadow-lg shadow-violet-500/20"
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Creating Account...
                    </>
                  ) : (
                    <>
                      Create Secure Account
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>

              </form>

              {/* LOGIN LINK */}
              <p className="mt-6 text-center text-sm text-slate-400">
                Already registered?{" "}

                <button
                  type="button"
                  onClick={() => setView("login")}
                  className="font-bold text-violet-400 underline underline-offset-4 transition hover:text-violet-200"
                >
                  Sign In
                </button>
              </p>

            </div>
          )}

          {/* FORGOT PASSWORD */}
          {view === "forgot" && (
            <div key="forgot" className="auth-fade">

              <div className="mb-8">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-violet-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-violet-300">
                  <KeyRound size={12} />
                  Account Recovery
                </div>

                <h2 className="text-3xl font-extrabold text-white">
                  Recover Your
                  <span className="block bg-linear-to-r from-violet-400 to-purple-300 bg-clip-text text-transparent">
                    Account.
                  </span>
                </h2>

                <p className="mt-3 text-sm leading-6 text-slate-400">
                  Enter your registered email to receive password recovery instructions.
                </p>
              </div>

              <form onSubmit={handleForgot} className="space-y-6">

                <div>
                  <label className="auth-label">
                    Registered Email
                  </label>

                  <div className="relative">
                    <Mail
                      size={17}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-violet-400"
                    />

                    <input
                      className="auth-input pl-11"
                      type="email"
                      name="email"
                      placeholder="Enter your registered email"
                      value={formData.email}
                      onChange={updateField}
                      autoComplete="email"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="auth-button flex w-full items-center justify-center gap-2 rounded-xl py-4 text-sm font-bold text-white"
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      Send Recovery Request
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>

              </form>

              <button
                type="button"
                onClick={() => setView("login")}
                className="mt-7 flex w-full items-center justify-center gap-2 text-sm text-violet-400 transition hover:text-violet-200"
              >
                <ArrowLeft size={15} />
                Back to Sign In
              </button>

            </div>
          )}

          {/* RESET PASSWORD */}
          {view === "reset" && (
            <div key="reset" className="auth-fade">

              <div className="mb-8">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-violet-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-violet-300">
                  <LockKeyhole size={12} />
                  Password Update
                </div>

                <h2 className="text-3xl font-extrabold text-white">
                  Set New
                  <span className="block bg-linear-to-r from-violet-400 to-purple-300 bg-clip-text text-transparent">
                    Password.
                  </span>
                </h2>

                <p className="mt-3 text-sm leading-6 text-slate-400">
                  Create a new password to secure your CyberShield account.
                </p>
              </div>

              <form onSubmit={handleReset} className="space-y-6">

                <div>
                  <label className="auth-label">
                    New Password
                  </label>

                  <div className="relative">
                    <LockKeyhole
                      size={17}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-violet-400"
                    />

                    <input
                      className="auth-input pl-11 pr-12"
                      type={showPassword ? "text" : "password"}
                      name="newPassword"
                      placeholder="Enter your new password"
                      value={formData.newPassword}
                      onChange={updateField}
                      minLength={8}
                      autoComplete="new-password"
                      required
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-violet-400 transition hover:text-violet-200"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? (
                        <EyeOff size={17} />
                      ) : (
                        <Eye size={17} />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="auth-button flex w-full items-center justify-center gap-2 rounded-xl py-4 text-sm font-bold text-white"
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      Update Password
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>

              </form>

              <button
                type="button"
                onClick={() => {
                  setView("login");
                  navigate("/");
                }}
                className="mt-7 flex w-full items-center justify-center gap-2 text-sm text-violet-400 transition hover:text-violet-200"
              >
                <ArrowLeft size={15} />
                Back to Sign In
              </button>

            </div>
          )}

        </div>

        {/* RIGHT PANEL - BRAND INFORMATION */}
        <div className="auth-brand-panel relative hidden min-h-170 w-1/2 flex-col justify-between overflow-hidden bg-linear-to-br from-[#191638] via-[#11132b] to-[#241747] lg:flex">

          {/* BACKGROUND DECORATION */}
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-violet-500/15 blur-3xl" />

          <div className="pointer-events-none absolute -bottom-20 -left-20 h-80 w-80 rounded-full bg-purple-400/10 blur-3xl" />

          <div className="pointer-events-none absolute right-1/4 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-indigo-500/10 blur-3xl" />

          {/* TOP HEADER */}
          <div className="relative z-10 flex items-center justify-between gap-3">

            <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/10 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-violet-300">
              <ShieldCheck size={14} />
              CyberShield Network
            </span>

            <div className="auth-icon-box flex h-11 w-11 items-center justify-center rounded-xl text-violet-300">
              <Activity size={22} />
            </div>

          </div>

          {/* MAIN BRAND CONTENT */}
          <div className="relative z-10 my-auto py-12">

            {/* SECURITY VISUALIZATION */}
            <div className="auth-float relative mb-10 flex h-48 items-center justify-center">

              <div className="absolute h-44 w-44 rounded-full border border-violet-400/20" />

              <div className="absolute h-36 w-36 rounded-full border border-violet-400/20 border-dashed" />

              <div className="absolute h-28 w-28 rounded-full bg-violet-500/10 blur-xl" />

              <div className="relative flex h-24 w-24 items-center justify-center rounded-[28px] border border-violet-300/30 bg-linear-to-br from-violet-500/30 to-indigo-500/20 text-violet-200 shadow-2xl shadow-violet-500/20 backdrop-blur-xl">
                <Fingerprint size={52} strokeWidth={1.3} />
              </div>

              <div className="absolute right-[23%] top-7 flex h-10 w-10 items-center justify-center rounded-xl border border-violet-300/20 bg-[#201b43] text-violet-300 shadow-lg">
                <LockKeyhole size={18} />
              </div>

              <div className="absolute bottom-5 left-[23%] flex h-10 w-10 items-center justify-center rounded-xl border border-violet-300/20 bg-[#201b43] text-purple-300 shadow-lg">
                <ScanFace size={18} />
              </div>

              <div className="absolute left-[22%] top-8 h-2 w-2 rounded-full bg-violet-400" />

              <div className="absolute bottom-8 right-[24%] h-2 w-2 rounded-full bg-purple-300" />

            </div>

            <div className="mb-4 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-violet-400">
              <Sparkles size={13} />
              Intelligent Digital Protection
            </div>

            <h2 className="max-w-md text-3xl font-extrabold leading-tight text-white xl:text-[38px]">
              {isRegister
                ? "Your Digital Safety Starts With One Step."
                : "Security That Stays One Step Ahead."}
            </h2>

            <p className="mt-5 max-w-md text-sm leading-7 text-violet-100/60">
              {isRegister
                ? "Create your personal security space and experience a smarter way to protect your digital identity."
                : "Take control of your digital identity with modern authentication and intelligent security mechanisms designed to protect your account."}
            </p>

            {/* FEATURES */}
            <div className="mt-8 grid grid-cols-2 gap-3">

              {features.map((feature) => {
                const Icon = feature.icon;

                return (
                  <div
                    key={feature.title}
                    className="auth-feature flex items-center gap-3 rounded-xl px-3 py-3"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
                      <Icon size={18} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-[11px] font-bold leading-4 text-violet-100">
                        {feature.title}
                      </p>

                      <p className="mt-1 text-[9px] text-violet-200/45">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                );
              })}

            </div>

            {/* SECURITY STATUS */}
            <div className="mt-7 flex items-center gap-3 rounded-xl border border-violet-400/15 bg-violet-500/5 px-4 py-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-500/15 text-violet-300">
                <CheckCircle2 size={19} />
              </div>

              <div>
                <p className="text-xs font-bold text-violet-100">
                  Security Status: Active
                </p>

                <p className="mt-1 text-[10px] text-violet-200/50">
                  Your protection environment is ready.
                </p>
              </div>

              <span className="auth-pulse ml-auto h-2 w-2 rounded-full bg-violet-400" />
            </div>

          </div>

          {/* BOTTOM FOOTER */}
          <div className="relative z-10 flex items-center justify-between border-t border-violet-400/10 pt-5">
            <div className="flex items-center gap-2 text-[10px] text-violet-200/50">
              <GlobeLock size={14} />
              Secure Digital Environment
            </div>

            <p className="text-[10px] text-violet-200/40">
              © 2026 CyberShield
            </p>
          </div>

        </div>

        {/* MOBILE FOOTER */}
        <div className="border-t border-violet-400/15 bg-[#11132b] px-6 py-5 lg:hidden">

          <div className="flex items-center justify-center gap-2 text-xs font-semibold text-violet-300">
            <ShieldCheck size={16} />
            CyberShield Digital Protection
          </div>

          <p className="mt-2 text-center text-[10px] text-slate-500">
            Intelligent security for your digital identity.
          </p>

        </div>

      </section>

    </main>
  );
};

export default AuthPortal;
