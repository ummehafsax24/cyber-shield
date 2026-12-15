/* eslint-disable react-hooks/set-state-in-effect */

/* eslint-disable no-unused-vars */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Shield, ShieldCheck, LayoutDashboard, UserRound, LockKeyhole,
  Activity, LogOut, Menu, X, Smartphone, Mail, CalendarDays,
  CheckCircle2, AlertTriangle, RefreshCw, Fingerprint, KeyRound,
  Eye, EyeOff, Users, Search, Trash2, ShieldAlert, UserCog,
  ChevronDown, Ban, Check, Loader2
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../api/axios";

const Dashboard = () => {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // 2FA
  const [qrCode, setQrCode] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [disableOtp, setDisableOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [processing, setProcessing] = useState(false);

  // Admin
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [actionId, setActionId] = useState(null);

  // Normalize API response
  const getProfile = (data) => {
    return data?.user ||
      data?.data?.user ||
      data?.data ||
      data?.profile ||
      data;
  };

  // Load profile
  const loadProfile = async () => {
    try {
      const response = await api.get("/users/profile");
      const profile = getProfile(response.data);

      console.log("Profile API Response:", response.data);
      console.log("Logged in user:", profile);

      if (!profile || !profile._id && !profile.id) {
        throw new Error("Invalid profile response.");
      }

      setUser(profile);
    } catch (error) {
      console.error("Profile Error:", error);

      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        navigate("/login");
        return;
      }

      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Failed to load profile."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const isAdmin = user?.role?.toLowerCase() === "admin";

  // Load all users (Admin only)
  const loadUsers = async () => {
    if (!isAdmin) return;

    try {
      setUsersLoading(true);

      const response = await api.get("/admin/users");

      const data = response.data;

      const userList = Array.isArray(data)
        ? data
        : data?.users ||
          data?.data?.users ||
          data?.data ||
          data?.results ||
          [];

      setUsers(Array.isArray(userList) ? userList : []);
    } catch (error) {
      console.error("Load Users Error:", error);

      toast.error(
        error.response?.data?.message ||
        "Failed to load users. Check admin API."
      );
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin && activeTab === "users") {
      loadUsers();
    }
  }, [isAdmin, activeTab]);

  // Update user role
  const handleRoleChange = async (id, role) => {
    if (!window.confirm(`Are you sure you want to change this user's role to ${role}?`)) {
      return;
    }

    try {
      setActionId(id);

      await api.patch(`/admin/users/${id}/role`, { role });

      toast.success("User role updated successfully.");
      await loadUsers();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Failed to update user role."
      );
    } finally {
      setActionId(null);
    }
  };

  // Update user status
  const handleStatusChange = async (targetUser) => {
    const id = targetUser._id || targetUser.id;
    const nextStatus = targetUser.isActive === false;

    if (!window.confirm(
      `Are you sure you want to ${nextStatus ? "activate" : "deactivate"} this account?`
    )) return;

    try {
      setActionId(id);

      await api.patch(`/admin/users/${id}/status`, {
        isActive: nextStatus
      });

      toast.success(
        `Account ${nextStatus ? "activated" : "deactivated"} successfully.`
      );

      await loadUsers();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Failed to update account status."
      );
    } finally {
      setActionId(null);
    }
  };

  // Delete user
  const handleDeleteUser = async (targetUser) => {
    const id = targetUser._id || targetUser.id;

    if (id === (user._id || user.id)) {
      toast.error("You cannot delete your own account from here.");
      return;
    }

    if (!window.confirm(
      `Are you sure you want to permanently delete ${targetUser.name || targetUser.username || "this user"}?`
    )) return;

    try {
      setActionId(id);

      await api.delete(`/admin/users/${id}`);

      toast.success("User deleted successfully.");
      setUsers((previous) =>
        previous.filter((item) => (item._id || item.id) !== id)
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Failed to delete user."
      );
    } finally {
      setActionId(null);
    }
  };

  // 2FA setup
 
  // =========================
  // 2FA SETUP
  // =========================
  const handleSetup2FA = async () => {
    try {
      setProcessing(true);

      const response = await api.post("/auth/2fa/setup");

      const data = response.data;

      if (!data?.success || !data?.qrCode) {
        throw new Error(data?.message || "QR code generation failed.");
      }

      // Backend returns a Base64 data URL at the top level.
      setQrCode(data.qrCode);
      setOtp("");

      toast.success("QR code generated successfully. Scan it with Google Authenticator.");

    } catch (error) {
      console.error("2FA Setup Error:", error.response?.data || error);

      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Failed to setup 2FA."
      );
    } finally {
      setProcessing(false);
    }
  };


  // =========================
  // 2FA ENABLE
  // =========================
  const handleEnable2FA = async (e) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(otp)) {
      toast.error("Enter a valid 6-digit authenticator code.");
      return;
    }

    try {
      setProcessing(true);

      const response = await api.post("/auth/2fa/enable", {
        token: otp
      });

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "2FA verification failed."
        );
      }

      toast.success("Two-Factor Authentication enabled successfully!");

      setQrCode("");
      setOtp("");

      // Refresh actual database profile.
      await loadProfile();

    } catch (error) {
      console.error("2FA Enable Error:", error.response?.data || error);

      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Failed to enable 2FA."
      );
    } finally {
      setProcessing(false);
    }
  };


  // =========================
  // 2FA DISABLE
  // =========================
  const handleDisable2FA = async (e) => {
    e.preventDefault();

    if (!password.trim()) {
      toast.error("Please enter your account password.");
      return;
    }

    if (!/^\d{6}$/.test(disableOtp)) {
      toast.error("Enter a valid 6-digit authenticator code.");
      return;
    }

    try {
      setProcessing(true);

      const response = await api.post("/auth/2fa/disable", {
        password,
        token: disableOtp
      });

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Failed to disable 2FA."
        );
      }

      toast.success("Two-Factor Authentication disabled successfully!");

      setPassword("");
      setDisableOtp("");
      setShowPassword(false);

      await loadProfile();

    } catch (error) {
      console.error("2FA Disable Error:", error.response?.data || error);

      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Failed to disable 2FA."
      );
    } finally {
      setProcessing(false);
    }
  };


  const handleLogout = () => {
    localStorage.removeItem("token");
    toast.success("Logged out successfully.");
    navigate("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080d18] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-cyan-400/20 border-t-cyan-400 rounded-full animate-spin mx-auto" />
          <p className="text-slate-400 text-sm mt-4">
            Loading your security dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  // Read the actual MongoDB field
  const isEmailVerified =
    user.isEmailVerified === true ||
    user.isEmailVerified === "true";

  const is2FAEnabled = Boolean(user.isTwoFactorEnabled);
  const isActive = user.isActive !== false;

  const securityScore =
    (isEmailVerified ? 25 : 0) +
    (isActive ? 25 : 0) +
    (is2FAEnabled ? 50 : 0);

  const navigation = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "profile", label: "My Profile", icon: UserRound },
    { id: "security", label: "Security Center", icon: ShieldCheck },
    ...(isAdmin
      ? [{ id: "users", label: "Manage Users", icon: Users }]
      : [])
  ];

  const initials = (user.name || user.username || "U")
    .charAt(0)
    .toUpperCase();

  const filteredUsers = users.filter((item) => {
    const search = searchTerm.toLowerCase();

    return (
      (item.name || "").toLowerCase().includes(search) ||
      (item.username || "").toLowerCase().includes(search) ||
      (item.email || "").toLowerCase().includes(search)
    );
  });

  return (
    <div className="min-h-screen bg-[#080d18] text-white flex">

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-72
        bg-[#0c1424] border-r border-white/[0.07]
        flex flex-col transition-transform duration-300
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        <div className="h-20 px-6 flex items-center justify-between border-b border-white/[0.07]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-wide">
                Cyber<span className="text-cyan-400">Shield</span>
              </h1>
              <p className="text-[10px] text-slate-500 tracking-[0.2em] uppercase">
                Security Platform
              </p>
            </div>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400"
          >
            <X />
          </button>
        </div>

        <div className="px-5 pt-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600 px-3 mb-4">
            Workspace
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm transition-all ${
                    active
                      ? "bg-cyan-400/10 text-cyan-300 border border-cyan-400/20 shadow-lg shadow-cyan-950/20"
                      : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>

                  {active && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-400" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-5 border-t border-white/[0.07]">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center font-bold">
              {initials}
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                {user.name || user.username}
              </p>
              <p className="text-xs text-slate-500 truncate">{user.email}</p>
              <span className="text-[10px] uppercase text-cyan-400 font-bold">
                {user.role || "user"}
              </span>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-rose-400 hover:bg-rose-500/10 transition"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0">

        {/* Header */}
        <header className="h-20 px-5 md:px-8 flex items-center justify-between border-b border-white/[0.07] bg-[#0c1424]/80 backdrop-blur-xl sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-slate-400 hover:text-white"
            >
              <Menu className="w-6 h-6" />
            </button>

            <div>
              <h2 className="text-lg font-bold">
                {navigation.find((item) => item.id === activeTab)?.label}
              </h2>
              <p className="text-xs text-slate-500 hidden sm:block">
                Manage your CyberShield account and security.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-emerald-400/10 border border-emerald-400/20">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-semibold text-emerald-400">
              System Active
            </span>
          </div>
        </header>

        <div className="p-5 md:p-8 max-w-[1500px] mx-auto space-y-8">

          {/* OVERVIEW */}
          {activeTab === "overview" && (
            <>
              <div className="relative overflow-hidden rounded-2xl border border-cyan-400/15 bg-gradient-to-r from-[#10243c] via-[#102b48] to-[#101d35] p-6 md:p-9">
                <div className="absolute w-72 h-72 rounded-full bg-cyan-400/10 blur-3xl -right-20 -top-24" />

                <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div>
                    <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold mb-4">
                      <Shield className="w-4 h-4" />
                      PERSONAL SECURITY COMMAND CENTER
                    </div>

                    <h1 className="text-2xl md:text-3xl font-bold mb-3">
                      Welcome back, {user.name || user.username}!
                    </h1>

                    <p className="text-sm text-slate-400 max-w-xl leading-6">
                      Monitor your account protection, manage authentication
                      settings and keep your digital identity secure.
                    </p>
                  </div>

                  <div className="shrink-0 w-32 h-32 rounded-full border-[6px] border-cyan-400/20 flex items-center justify-center">
                    <div className="text-center">
                      <p className="text-3xl font-bold text-cyan-300">
                        {securityScore}%
                      </p>
                      <p className="text-[10px] text-slate-400 uppercase">
                        Security Score
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                <StatCard
                  title="Security Score"
                  value={`${securityScore}%`}
                  subtitle="Account protection level"
                  icon={ShieldCheck}
                  color="cyan"
                />

                <StatCard
                  title="Email Verification"
                  value={isEmailVerified ? "Verified" : "Pending"}
                  subtitle="Email account status"
                  icon={Mail}
                  color="blue"
                />

                <StatCard
                  title="Two-Factor Authentication"
                  value={is2FAEnabled ? "Enabled" : "Disabled"}
                  subtitle="Additional login protection"
                  icon={Fingerprint}
                  color="purple"
                />
              </div>

              <section className="bg-[#0c1424] border border-white/[0.07] rounded-2xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="font-bold text-lg">Security Recommendations</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Improve your account protection.
                    </p>
                  </div>
                  <Activity className="w-5 h-5 text-cyan-400" />
                </div>

                <div className="space-y-4">
                  <SecurityItem
                    title="Email Verification"
                    description="Verify your email address."
                    completed={isEmailVerified}
                  />

                  <SecurityItem
                    title="Account Status"
                    description="Your account should remain active."
                    completed={isActive}
                  />

                  <SecurityItem
                    title="Two-Factor Authentication"
                    description="Add another layer of login security."
                    completed={is2FAEnabled}
                  />
                </div>

                {!is2FAEnabled && (
                  <button
                    onClick={() => setActiveTab("security")}
                    className="mt-6 px-5 py-3 rounded-xl bg-cyan-400 text-slate-950 text-sm font-bold hover:bg-cyan-300 transition"
                  >
                    Configure 2FA
                  </button>
                )}
              </section>
            </>
          )}

          {/* PROFILE */}
          {activeTab === "profile" && (
            <section className="bg-[#0c1424] border border-white/[0.07] rounded-2xl p-6 md:p-8">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-2xl font-bold">
                  {initials}
                </div>

                <div>
                  <h3 className="text-xl font-bold">
                    {user.name || user.username}
                  </h3>
                  <p className="text-sm text-slate-500">{user.email}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <ProfileField label="Full Name" value={user.name} />
                <ProfileField label="Username" value={user.username} />
                <ProfileField label="Email Address" value={user.email} />
                <ProfileField label="Account Role" value={user.role || "User"} />
                <ProfileField
                  label="Email Verification"
                  value={isEmailVerified ? "Verified" : "Not Verified"}
                />
                <ProfileField
                  label="Account Status"
                  value={isActive ? "Active" : "Inactive"}
                />
                <ProfileField
                  label="Created At"
                  value={user.createdAt
                    ? new Date(user.createdAt).toLocaleDateString()
                    : "Not available"}
                />
              </div>
            </section>
          )}

          {/* SECURITY */}
          {activeTab === "security" && (
            <div className="space-y-6">
              <section className="bg-[#0c1424] border border-white/[0.07] rounded-2xl p-6 md:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-cyan-400/10 flex items-center justify-center">
                      <Fingerprint className="w-6 h-6 text-cyan-400" />
                    </div>

                    <div>
                      <h3 className="font-bold text-lg">
                        Two-Factor Authentication
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Secure your account with an authenticator app.
                      </p>
                    </div>
                  </div>

                  <span className={`text-xs font-bold px-3 py-2 rounded-full ${
                    is2FAEnabled
                      ? "bg-emerald-400/10 text-emerald-400"
                      : "bg-amber-400/10 text-amber-400"
                  }`}>
                    {is2FAEnabled ? "PROTECTED" : "NOT ENABLED"}
                  </span>
                </div>

                {is2FAEnabled ? (
                  <div className="space-y-5">
                    <div className="p-5 rounded-xl bg-emerald-400/[0.06] border border-emerald-400/20 flex gap-3">
                      <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                      <div>
                        <p className="font-semibold text-emerald-300">
                          Your account is protected.
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Two-factor authentication is currently enabled.
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleDisable2FA} className="space-y-4 max-w-lg">
                      <h4 className="font-semibold text-sm">
                        Disable Two-Factor Authentication
                      </h4>

                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your account password"
                          required
                          className="w-full bg-[#080d18] border border-white/10 rounded-xl px-4 py-3 pr-12 text-sm outline-none focus:border-cyan-400"
                        />

                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-3.5 text-slate-500"
                        >
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>

                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={disableOtp}
                        onChange={(e) => setDisableOtp(e.target.value.replace(/\D/g, ""))}
                        placeholder="Current 6-digit authenticator code"
                        required
                        className="w-full bg-[#080d18] border border-white/10 rounded-xl px-4 py-3 text-sm tracking-[0.3em] outline-none focus:border-cyan-400"
                      />

                      <button
                        disabled={processing}
                        className="px-5 py-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white text-sm font-bold transition disabled:opacity-50"
                      >
                        {processing ? "Please wait..." : "Disable 2FA"}
                      </button>
                    </form>
                  </div>
                ) : qrCode ? (
                  <div className="max-w-md mx-auto text-center space-y-5">
                    <div className="bg-white p-4 rounded-2xl inline-block">
                      <img
                        src={qrCode}
                        alt="Two-factor authentication QR code"
                        className="w-48 h-48 object-contain"
                      />
                    </div>

                    <div>
                      <h4 className="font-bold">Scan QR Code</h4>
                      <p className="text-xs text-slate-400 mt-2 leading-5">
                        Open Google Authenticator, scan this QR code and enter
                        the current six-digit verification code below.
                      </p>
                    </div>

                    <form onSubmit={handleEnable2FA} className="space-y-3">
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                        placeholder="000000"
                        required
                        className="w-full bg-[#080d18] border border-white/10 rounded-xl px-4 py-4 text-center text-xl tracking-[0.6em] font-mono outline-none focus:border-cyan-400"
                      />

                      <button
                        disabled={processing || otp.length !== 6}
                        className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold text-sm hover:opacity-90 transition disabled:opacity-50"
                      >
                        {processing ? "Verifying..." : "Verify & Enable 2FA"}
                      </button>
                    </form>

                    <button
                      onClick={() => {
                        setQrCode("");
                        setOtp("");
                      }}
                      className="text-xs text-slate-500 hover:text-white"
                    >
                      Cancel setup
                    </button>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="p-5 rounded-xl bg-amber-400/[0.06] border border-amber-400/20 flex gap-3">
                      <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0" />
                      <div>
                        <p className="font-semibold text-amber-300">
                          Your account needs additional protection.
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Enable 2FA to require an authenticator code during login.
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={handleSetup2FA}
                      disabled={processing}
                      className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-bold hover:opacity-90 transition disabled:opacity-50"
                    >
                      {processing ? "Preparing..." : "Configure Google Authenticator"}
                    </button>
                  </div>
                )}
              </section>

              <section className="bg-[#0c1424] border border-white/[0.07] rounded-2xl p-6">
                <h3 className="font-bold mb-5">Account Security Status</h3>

                <div className="space-y-4">
                  <SecurityItem
                    title="Email Verification"
                    description="Your email address verification status."
                    completed={isEmailVerified}
                  />
                  <SecurityItem
                    title="Two-Factor Authentication"
                    description="Authenticator-based login protection."
                    completed={is2FAEnabled}
                  />
                  <SecurityItem
                    title="Account Status"
                    description="Your account is currently active."
                    completed={isActive}
                  />
                </div>
              </section>
            </div>
          )}

          {/* ADMIN - MANAGE USERS */}
          {activeTab === "users" && isAdmin && (
            <ManageUsers
              users={filteredUsers}
              allUsers={users}
              loading={usersLoading}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              loadUsers={loadUsers}
              currentUser={user}
              actionId={actionId}
              onRoleChange={handleRoleChange}
              onStatusChange={handleStatusChange}
              onDelete={handleDeleteUser}
            />
          )}

          <footer className="pt-5 border-t border-white/6 flex flex-col sm:flex-row justify-between gap-2 text-xs text-slate-600">
            <p>© 2026 CyberShield. All rights reserved.</p>
            <p className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-500" />
              Secure Authentication Platform
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
};

// ADMIN USER MANAGEMENT COMPONENT

const ManageUsers = ({
  users,
  allUsers,
  loading,
  searchTerm,
  setSearchTerm,
  loadUsers,
  currentUser,
  actionId,
  onRoleChange,
  onStatusChange,
  onDelete
}) => {
  const activeCount = allUsers.filter(u => u.isActive !== false).length;
  const inactiveCount = allUsers.length - activeCount;
  const adminCount = allUsers.filter(
    u => u.role?.toLowerCase() === "admin"
  ).length;

  return (
    <div className="space-y-7">

      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold mb-2">
            <ShieldAlert size={16} />
            ADMINISTRATION
          </div>
          <h1 className="text-2xl md:text-3xl font-bold">Manage Users</h1>
          <p className="text-sm text-slate-500 mt-2">
            Manage registered users, roles and account permissions.
          </p>
        </div>

        <button
          onClick={loadUsers}
          disabled={loading}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300 hover:bg-cyan-400/20 text-sm font-semibold transition disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh Users
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <AdminStat title="Total Users" value={allUsers.length} icon={Users} color="cyan" />
        <AdminStat title="Active Users" value={activeCount} icon={CheckCircle2} color="green" />
        <AdminStat title="Inactive Users" value={inactiveCount} icon={Ban} color="red" />
        <AdminStat title="Administrators" value={adminCount} icon={ShieldCheck} color="purple" />
      </div>

      {/* User Table */}
      <section className="bg-[#0c1424] border border-white/[0.07] rounded-2xl overflow-hidden">

        <div className="p-5 md:p-6 border-b border-white/[0.07]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-lg">All Registered Users</h3>
              <p className="text-xs text-slate-500 mt-1">
                View and manage user accounts.
              </p>
            </div>

            <div className="relative w-full md:w-80">
              <Search className="absolute left-4 top-3.5 w-4 h-4 text-slate-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search name, username or email..."
                className="w-full bg-[#080d18] border border-white/10 rounded-xl py-3 pl-11 pr-4 text-sm outline-none focus:border-cyan-400 transition"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center">
            <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
            <p className="text-sm text-slate-500 mt-4">Loading users...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="py-20 text-center">
            <Users className="w-12 h-12 text-slate-700 mx-auto mb-4" />
            <p className="font-semibold text-slate-300">No users found</p>
            <p className="text-xs text-slate-500 mt-2">
              Try another search or refresh the user list.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[#080d18]">
                  <tr className="text-[10px] uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-4">User Information</th>
                    <th className="px-5 py-4">Role</th>
                    <th className="px-5 py-4">Email</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Joined</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/[0.05]">
                  {users.map((item) => {
                    const id = item._id || item.id;
                    const isCurrentUser =
                      id === (currentUser._id || currentUser.id);
                    const isBusy = actionId === id;

                    return (
                      <tr key={id} className="hover:bg-white/[0.02] transition">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3 min-w-[190px]">
                            <UserAvatar name={item.name || item.username} />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold truncate">
                                {item.name || item.username || "Unknown"}
                                {isCurrentUser && (
                                  <span className="text-[9px] text-cyan-400 ml-2">YOU</span>
                                )}
                              </p>
                              <p className="text-xs text-slate-500">
                                @{item.username || "user"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <select
                            value={item.role || "user"}
                            disabled={isBusy || isCurrentUser}
                            onChange={(e) => onRoleChange(id, e.target.value)}
                            className="bg-[#080d18] border border-white/10 rounded-lg px-3 py-2 text-xs outline-none focus:border-cyan-400 disabled:opacity-40"
                          >
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>

                        <td className="px-5 py-4">
                          <div className="min-w-[170px]">
                            <p className="text-xs text-slate-300 break-all">
                              {item.email}
                            </p>
                            <span className={`text-[10px] mt-1 inline-flex items-center gap-1 ${
                              item.isEmailVerified
                                ? "text-emerald-400"
                                : "text-amber-400"
                            }`}>
                              {item.isEmailVerified
                                ? <CheckCircle2 size={11} />
                                : <AlertTriangle size={11} />}
                              {item.isEmailVerified ? "Verified" : "Pending"}
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge active={item.isActive !== false} />
                        </td>

                        <td className="px-5 py-4 text-xs text-slate-500 whitespace-nowrap">
                          {item.createdAt
                            ? new Date(item.createdAt).toLocaleDateString()
                            : "N/A"}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => onStatusChange(item)}
                              disabled={isBusy || isCurrentUser}
                              title={item.isActive === false ? "Activate" : "Deactivate"}
                              className={`p-2 rounded-lg transition disabled:opacity-30 ${
                                item.isActive === false
                                  ? "text-emerald-400 hover:bg-emerald-400/10"
                                  : "text-amber-400 hover:bg-amber-400/10"
                              }`}
                            >
                              {item.isActive === false
                                ? <Check size={16} />
                                : <Ban size={16} />}
                            </button>

                            <button
                              onClick={() => onDelete(item)}
                              disabled={isBusy || isCurrentUser}
                              title="Delete user"
                              className="p-2 rounded-lg text-rose-400 hover:bg-rose-400/10 transition disabled:opacity-30"
                            >
                              {isBusy
                                ? <Loader2 size={16} className="animate-spin" />
                                : <Trash2 size={16} />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="lg:hidden p-4 space-y-4">
              {users.map((item) => {
                const id = item._id || item.id;
                const isCurrentUser =
                  id === (currentUser._id || currentUser.id);
                const isBusy = actionId === id;

                return (
                  <div key={id} className="p-4 rounded-xl bg-[#080d18] border border-white/[0.07] space-y-4">
                    <div className="flex items-center gap-3">
                      <UserAvatar name={item.name || item.username} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold truncate">
                          {item.name || item.username}
                          {isCurrentUser && (
                            <span className="text-cyan-400 text-[9px] ml-2">YOU</span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500 break-all">{item.email}</p>
                      </div>
                      <StatusBadge active={item.isActive !== false} />
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-500">Email Verification</span>
                      <span className={item.isEmailVerified ? "text-emerald-400" : "text-amber-400"}>
                        {item.isEmailVerified ? "Verified" : "Pending"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <select
                        value={item.role || "user"}
                        disabled={isBusy || isCurrentUser}
                        onChange={(e) => onRoleChange(id, e.target.value)}
                        className="flex-1 bg-[#0c1424] border border-white/10 rounded-lg px-3 py-2 text-xs outline-none"
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>

                      <button
                        onClick={() => onStatusChange(item)}
                        disabled={isBusy || isCurrentUser}
                        className="p-2.5 rounded-lg bg-amber-400/10 text-amber-400 disabled:opacity-30"
                      >
                        {item.isActive === false ? <Check size={17} /> : <Ban size={17} />}
                      </button>

                      <button
                        onClick={() => onDelete(item)}
                        disabled={isBusy || isCurrentUser}
                        className="p-2.5 rounded-lg bg-rose-400/10 text-rose-400 disabled:opacity-30"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        <div className="px-5 py-4 border-t border-white/[0.07] flex justify-between items-center">
          <p className="text-xs text-slate-500">
            Showing {users.length} of {allUsers.length} users
          </p>
          <p className="text-[10px] text-slate-600">
            Admin Control Panel
          </p>
        </div>
      </section>
    </div>
  );
};

// Reusable Components

const UserAvatar = ({ name }) => (
  <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center font-bold text-white">
    {(name || "U").charAt(0).toUpperCase()}
  </div>
);

const AdminStat = ({ title, value, icon: Icon, color }) => {
  const styles = {
    cyan: "text-cyan-400 bg-cyan-400/10",
    green: "text-emerald-400 bg-emerald-400/10",
    red: "text-rose-400 bg-rose-400/10",
    purple: "text-purple-400 bg-purple-400/10"
  };

  return (
    <div className="bg-[#0c1424] border border-white/[0.07] rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-500">{title}</p>
          <h3 className="text-2xl font-bold mt-3">{value}</h3>
        </div>
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${styles[color]}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
};

const StatusBadge = ({ active }) => (
  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[10px] font-bold ${
    active
      ? "bg-emerald-400/10 text-emerald-400"
      : "bg-rose-400/10 text-rose-400"
  }`}>
    <span className={`w-1.5 h-1.5 rounded-full ${
      active ? "bg-emerald-400" : "bg-rose-400"
    }`} />
    {active ? "ACTIVE" : "INACTIVE"}
  </span>
);

const StatCard = ({ title, value, subtitle, icon: Icon, color }) => {
  const colors = {
    cyan: "text-cyan-400 bg-cyan-400/10",
    blue: "text-blue-400 bg-blue-400/10",
    purple: "text-purple-400 bg-purple-400/10"
  };

  return (
    <div className="bg-[#0c1424] border border-white/[0.07] rounded-2xl p-5 hover:border-cyan-400/20 transition">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-xs text-slate-500 font-medium">{title}</p>
          <h3 className="text-2xl font-bold mt-3">{value}</h3>
          <p className="text-[11px] text-slate-600 mt-2">{subtitle}</p>
        </div>

        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${colors[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};

const SecurityItem = ({ title, description, completed }) => (
  <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#080d18] border border-white/5">
    <div className="flex items-center gap-3">
      {completed ? (
        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
      ) : (
        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
      )}

      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-slate-500 mt-1">{description}</p>
      </div>
    </div>

    <span className={`text-[10px] font-bold whitespace-nowrap ${
      completed ? "text-emerald-400" : "text-amber-400"
    }`}>
      {completed ? "ACTIVE" : "PENDING"}
    </span>
  </div>
);

const ProfileField = ({ label, value }) => (
  <div className="p-4 rounded-xl bg-[#080d18] border border-white/6">
    <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-2">
      {label}
    </p>
    <p className="text-sm font-semibold break-all">
      {value || "Not available"}
    </p>
  </div>
);

export default Dashboard;
