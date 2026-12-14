"use client";

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, Loader2, ArrowLeft, AlertCircle, CheckCircle, Shield, Eye, EyeOff, GraduationCap, LayoutDashboard } from 'lucide-react';
import { encryptPasswords } from "@/lib/encryptPasswords";

export default function LoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  // "Try the demo" buttons, shown only when the server has DEMO_MODE=true
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [demoLoading, setDemoLoading] = useState<'student' | 'admin' | null>(null);
  // Sign-in waits for the old-session cleanup below, so a late logout reply
  // can't delete the new session cookie.
  const sessionCleared = useRef<Promise<void> | null>(null);

  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });

  // --- 1. TỰ ĐỘNG XÓA SESSION CŨ KHI VÀO TRANG ---
  useEffect(() => {
    const clearSession = async () => {
      // Xóa thông tin client
      localStorage.removeItem('currentUser');

      // Gọi API xóa cookie server (để tránh bị kẹt cookie cũ)
      try {
        await fetch('/api/auth/logout', { method: 'POST' });
        console.log("🧹 Session cleared ready for new login.");
      } catch (e) {
        console.warn("Logout cleanup skipped.");
      }
    };
    sessionCleared.current = clearSession();

    fetch('/api/auth/demo', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setDemoEnabled(!!data?.enabled))
      .catch(() => {});
  }, []);

  const startDemo = async (role: 'student' | 'admin') => {
    setDemoLoading(role);
    setError('');
    try {
      await sessionCleared.current;
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not start the demo');
      localStorage.setItem('currentUser', JSON.stringify(data.user));
      window.location.assign(role === 'admin' ? '/admin/dashboard' : '/student/dashboard');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not start the demo');
      setDemoLoading(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      await sessionCleared.current;
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Password is encrypted in the browser (lib/encryptPasswords.ts)
        body: JSON.stringify(await (async () => {
          const { challenge, fields } = await encryptPasswords({ password: formData.password });
          return { ...formData, ...fields, challenge };
        })()),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }

      setSuccess(true);

      // Lưu thông tin hiển thị
      localStorage.setItem('currentUser', JSON.stringify(data.user));

      // --- 2. LOGIC CHUYỂN HƯỚNG AN TOÀN ---
      setTimeout(() => {
        // Debug: Xem role thực tế nhận được là gì
        console.log("User Data:", data.user);

        // Chuẩn hóa: Chuyển về chữ thường, xóa khoảng trắng
        const role = String(data.user.role || '').toLowerCase().trim();

        if (role === 'admin') {
          // Dùng window.location.href để Force Reload (đảm bảo Cookie ăn 100%)
          window.location.href = '/admin/dashboard';
        } else if (role === 'student') {
          window.location.href = '/student/dashboard';
        } else {
          console.warn("Unknown Role:", role);
          router.push('/');
        }
      }, 800);

    } catch (err: any) {
      setError(err.message);
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-white font-sans">

      {/* --- LEFT SIDE --- */}
      <div className="hidden lg:flex w-1/2 relative bg-[#8A2432] overflow-hidden flex-col justify-between p-12">
        <div className="absolute inset-0 z-0">
          <Image
            src="/campus.jpg"
            alt="University Campus"
            fill
            className="object-cover mix-blend-overlay opacity-20"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#8A2432] to-[#5e1822] opacity-90 mix-blend-multiply"></div>
        </div>

        <div className="relative z-10">
          <Link href="/" className="flex items-center gap-3 group w-fit">
            <div className="relative w-10 h-10 bg-white rounded-full p-1 shadow-lg">
              <Image src="/logo1.png" alt="Logo" fill className="object-contain p-1" />
            </div>
            <span className="text-white font-serif font-bold text-xl tracking-wide group-hover:underline decoration-white underline-offset-4">
              TROY UNIVERSITY
            </span>
          </Link>
        </div>

        <div className="relative z-10 text-white space-y-6 max-w-lg">
          <h1 className="text-5xl font-serif font-bold leading-tight">
            Welcome back to the <br /> <span className="text-red-200">Knowledge Hub</span>
          </h1>
          <p className="text-red-100 text-lg font-light leading-relaxed">
            "Education is the passport to the future, for tomorrow belongs to those who prepare for it today."
          </p>

          <div className="flex gap-4 pt-4">
            <div className="flex -space-x-3">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="w-10 h-10 rounded-full border-2 border-[#8A2432] bg-gray-200 relative overflow-hidden">
                  {/* Thay ảnh lỗi bằng ảnh placeholder tĩnh */}
                  <img src={`https://ui-avatars.com/api/?background=random&name=U${i}`} alt="User" className="object-cover w-full h-full" />
                </div>
              ))}
            </div>
            <div className="flex flex-col justify-center text-xs font-medium text-red-200">
              <span>Join 20k+ students</span>
              <span>learning today</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-red-300 text-xs flex justify-between">
          <span>© 2025 Troy University Library</span>
          <span>Privacy Policy  •  Terms of Service</span>
        </div>
      </div>

      {/* --- RIGHT SIDE --- */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 md:p-12 relative bg-gray-50">

        <Link href="/" className="absolute top-8 left-8 flex items-center gap-2 text-gray-500 hover:text-[#8A2432] transition-colors font-medium text-sm group">
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          Back to Library
        </Link>

        <div className="w-full max-w-[420px] bg-white p-8 md:p-10 rounded-2xl shadow-xl border border-gray-100 animate-fade-in-up">

          <div className="text-center mb-8">
            <div className="w-12 h-12 bg-red-50 text-[#8A2432] rounded-xl flex items-center justify-center mx-auto mb-4 shadow-sm">
              <Shield className="w-6 h-6" />
            </div>
            <h2 className="text-2xl md:text-3xl font-serif font-bold text-gray-900">Portal Login</h2>
            <p className="text-gray-500 mt-2 text-sm">Access for Students & Administrators.</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg flex items-start gap-3 animate-shake">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-6 p-4 bg-green-50 border border-green-100 text-green-700 text-sm rounded-lg flex items-center gap-3 animate-fade-in">
              <CheckCircle className="w-5 h-5 shrink-0" />
              <span>Login successful! Redirecting...</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">Email Address</label>
              <div className="relative group">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-[#8A2432] transition-colors" />
                <input
                  type="email"
                  required
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white focus:border-[#8A2432] focus:ring-4 focus:ring-red-500/10 outline-none transition-all placeholder:text-gray-400 text-gray-800"
                  placeholder="user@troy.edu"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  disabled={isLoading || success}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-sm font-bold text-gray-700">Password</label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-[#8A2432] hover:underline font-semibold"
                >
                  Forgot Password?
                </Link>
              </div>

              <div className="relative group">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-[#8A2432] transition-colors" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  className="w-full pl-10 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white focus:border-[#8A2432] focus:ring-4 focus:ring-red-500/10 outline-none transition-all placeholder:text-gray-400 text-gray-800"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  disabled={isLoading || success}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-[#8A2432] transition-colors cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || success}
              className="w-full bg-[#8A2432] hover:bg-[#6d1c27] text-white font-bold py-3.5 rounded-lg transition-all shadow-lg shadow-red-900/10 hover:shadow-red-900/20 active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed mt-2 cursor-pointer"
            >
              {isLoading ? (
                <> <Loader2 className="w-5 h-5 animate-spin" /> Verifying... </>
              ) : success ? (
                <> <CheckCircle className="w-5 h-5" /> Success </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          {demoEnabled && (
            <div className="mt-6">
              <div className="flex items-center gap-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">
                <span className="flex-1 h-px bg-gray-200" />
                No account? Try the demo
                <span className="flex-1 h-px bg-gray-200" />
              </div>
              <div className="grid grid-cols-2 gap-3 mt-4">
                {([
                  { role: 'student', label: 'Student demo', Icon: GraduationCap },
                  { role: 'admin', label: 'Admin demo', Icon: LayoutDashboard },
                ] as const).map(({ role, label, Icon }) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => startDemo(role)}
                    disabled={!!demoLoading || isLoading || success}
                    className="flex items-center justify-center gap-2 py-3 rounded-lg border-2 border-[#8A2432]/20 text-[#8A2432] font-bold text-sm hover:bg-red-50 hover:border-[#8A2432]/40 transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {demoLoading === role ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
                    {label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-3 text-center">
                Sample accounts, no sign-up needed. The admin demo is look-only.
              </p>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-gray-100 text-center">
            <p className="text-sm text-gray-500">
              Authorized access only. <br />Contact IT Support for issues.
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}