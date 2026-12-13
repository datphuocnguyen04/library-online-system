"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LockKeyhole, Eye, EyeOff, Loader2, CheckCircle, ArrowRight } from "lucide-react";
import { encryptPasswords } from "@/lib/encryptPasswords";

function ResetPasswordPageContent() {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email");

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
        alert("Password must be at least 6 characters");
        return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Password is encrypted in the browser (lib/encryptPasswords.ts)
        body: JSON.stringify(await (async () => {
          const { challenge, fields } = await encryptPasswords({ password });
          return { resetToken: sessionStorage.getItem("resetToken"), ...fields, challenge };
        })()),
      });

      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        alert(data.error || "Failed to reset password");
        return;
      }

      sessionStorage.removeItem("resetToken");
      setIsSuccess(true);
      
      // Chuyển hướng về Login sau 2 giây
      setTimeout(() => {
        router.push("/login");
      }, 2000);

    } catch (error) {
      setLoading(false);
      alert("Network error.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F9FC] p-4 relative overflow-hidden">
      {/* Background Decoration - Đồng bộ với màu đỏ thư viện */}
      <div className="absolute inset-0 z-0 pointer-events-none">
         <div className="absolute -top-24 -left-24 w-96 h-96 bg-red-100 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob"></div>
         <div className="absolute bottom-0 right-0 w-96 h-96 bg-slate-200 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob animation-delay-2000"></div>
      </div>

      <div className="bg-white p-8 md:p-10 rounded-3xl shadow-xl w-full max-w-md relative z-10 border border-gray-100">
        
        {/* --- Header --- */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-50 mb-4 ring-8 ring-red-50/50">
            <LockKeyhole className="w-8 h-8 text-[#8A2432]" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Secure Your Account</h1>
          <p className="text-sm text-gray-500 mt-2">
            Create a new, strong password for <br/>
            <span className="font-bold text-[#8A2432]">{email}</span>
          </p>
        </div>

        {/* --- Form --- */}
        <form onSubmit={handleReset} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-700 uppercase tracking-wide ml-1">
              New Password
            </label>
            <div className="relative group">
                <input
                    type={showPassword ? "text" : "password"}
                    className="w-full pl-4 pr-12 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#8A2432]/20 focus:border-[#8A2432] outline-none transition-all bg-gray-50 focus:bg-white text-sm"
                    placeholder="Min. 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />
                {/* Nút ẩn/hiện password */}
                <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-[#8A2432] transition-colors"
                >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
            </div>
            {/* Password Strength Hint (Optional visual cue) */}
            <div className="flex gap-1 mt-2 px-1">
                <div className={`h-1 flex-1 rounded-full transition-colors ${password.length > 0 ? (password.length < 6 ? 'bg-red-300' : 'bg-green-500') : 'bg-gray-100'}`}></div>
                <div className={`h-1 flex-1 rounded-full transition-colors ${password.length >= 8 ? 'bg-green-500' : 'bg-gray-100'}`}></div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || isSuccess}
            className={`w-full py-3.5 rounded-xl text-white font-bold shadow-lg flex items-center justify-center gap-2 transition-all transform active:scale-[0.98] ${
                isSuccess 
                ? "bg-green-600 hover:bg-green-700 shadow-green-900/20" 
                : "bg-[#8A2432] hover:bg-[#701a26] shadow-red-900/20"
            } disabled:opacity-70 disabled:cursor-not-allowed`}
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" /> Updating...
              </>
            ) : isSuccess ? (
              <>
                <CheckCircle className="w-5 h-5" /> Password Reset!
              </>
            ) : (
              <>
                Reset Password <ArrowRight className="w-4 h-4"/>
              </>
            )}
          </button>
        </form>

        {/* --- Footer Note --- */}
        {isSuccess && (
            <div className="mt-6 p-4 bg-green-50 rounded-xl border border-green-100 text-center animate-fade-in">
                <p className="text-sm text-green-800 font-bold">
                    Success! Redirecting to login...
                </p>
            </div>
        )}

      </div>
    </div>
  );
}
// useSearchParams() needs a Suspense boundary (required by Next.js 16 builds).
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordPageContent />
    </Suspense>
  );
}
