"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, Loader2, CheckCircle, ArrowLeft } from "lucide-react";

function VerifyOtpPageContent() {
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email");

  // Tự động focus vào input khi load trang (Tùy chọn)
  useEffect(() => {
    const input = document.getElementById("otp-input");
    if (input) input.focus();
  }, []);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length < 6) return; // Basic validation

    setLoading(true);

    try {
      const res = await fetch("/api/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });

      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        alert(data.error || "Verification failed");
        return;
      }

      sessionStorage.setItem("resetToken", data.resetToken);
      setIsSuccess(true);
      
      // Chờ 1 chút để hiện hiệu ứng thành công
      setTimeout(() => {
        router.push(`/reset-password?email=${encodeURIComponent(email!)}`);
      }, 1000);

    } catch (error) {
      setLoading(false);
      alert("Network error.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F9FC] p-4 relative overflow-hidden">
      {/* Background Decoration */}
      <div className="absolute inset-0 z-0 pointer-events-none">
         <div className="absolute top-0 left-1/4 w-96 h-96 bg-red-100/50 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob"></div>
         <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-100/50 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob animation-delay-2000"></div>
      </div>

      <div className="bg-white p-8 md:p-10 rounded-3xl shadow-xl w-full max-w-md relative z-10 border border-gray-100">
        
        {/* --- Header --- */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-50 mb-4 ring-8 ring-green-50/50">
            <ShieldCheck className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Verify It's You</h1>
          <p className="text-sm text-gray-500 mt-2">
            We've sent a 6-digit code to <br/>
            <span className="font-bold text-gray-800">{email || "your email"}</span>
          </p>
        </div>

        {/* --- Form --- */}
        <form onSubmit={handleVerify} className="space-y-6">
          <div>
            <label className="block text-center text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
              Enter Code Below
            </label>
            <input
              id="otp-input"
              className="w-full p-4 border-2 border-gray-200 rounded-2xl text-center text-3xl font-mono font-bold tracking-[0.5em] text-gray-800 focus:border-[#8A2432] focus:ring-4 focus:ring-[#8A2432]/10 outline-none transition-all placeholder:tracking-normal placeholder:text-gray-300 placeholder:text-lg bg-gray-50 focus:bg-white"
              placeholder="000000"
              value={otp}
              onChange={(e) => {
                // Chỉ cho phép nhập số và tối đa 6 ký tự
                const val = e.target.value.replace(/\D/g, '');
                if (val.length <= 6) setOtp(val);
              }}
              maxLength={6}
              autoComplete="one-time-code"
            />
          </div>

          <button
            type="submit"
            disabled={loading || isSuccess || otp.length < 6}
            className={`w-full py-3.5 rounded-xl text-white font-bold shadow-lg flex items-center justify-center gap-2 transition-all transform active:scale-[0.98] ${
                isSuccess 
                ? "bg-green-600 shadow-green-900/20" 
                : "bg-[#8A2432] hover:bg-[#701a26] shadow-red-900/20"
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" /> Verifying...
              </>
            ) : isSuccess ? (
              <>
                <CheckCircle className="w-5 h-5" /> Verified!
              </>
            ) : (
              "Confirm Code"
            )}
          </button>
        </form>

        {/* --- Footer Actions --- */}
        <div className="mt-8 flex justify-between items-center text-sm">
          <button 
            onClick={() => router.back()}
            className="text-gray-500 hover:text-gray-800 flex items-center gap-1 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          
          <button 
            className="text-[#8A2432] font-bold hover:underline disabled:text-gray-400 disabled:no-underline"
            onClick={() => alert("Resend feature to be implemented")}
          >
            Resend Code?
          </button>
        </div>

      </div>
    </div>
  );
}
// useSearchParams() needs a Suspense boundary (required by Next.js 16 builds).
export default function VerifyOtpPage() {
  return (
    <Suspense fallback={null}>
      <VerifyOtpPageContent />
    </Suspense>
  );
}
