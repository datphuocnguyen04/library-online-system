"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image"; // Đừng quên import Image nếu dùng logo
import { Mail, ArrowLeft, KeyRound, Loader2, CheckCircle } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false); // Thêm state để hiện thông báo thành công
  const router = useRouter();

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault(); // Ngăn reload form
    setLoading(true);

    try {
        const res = await fetch("/api/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
        });

        const data = await res.json();
        setLoading(false);

        if (!res.ok) {
            // Có thể thay alert bằng Toast/Notification đẹp hơn nếu có
            alert(data.error || "Something went wrong");
            return;
        }

        // Hiển thị trạng thái thành công trước khi chuyển trang
        setIsSuccess(true);
        
        // Chờ 1.5s để người dùng thấy thông báo rồi mới chuyển
        setTimeout(() => {
            router.push(`/verify-otp?email=${encodeURIComponent(email)}`);
        }, 1500);

    } catch (error) {
        setLoading(false);
        alert("Network error. Please try again.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F9FC] p-4">
      {/* Background decoration (Optional) */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
         <div className="absolute -top-24 -right-24 w-96 h-96 bg-red-100 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob"></div>
         <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob animation-delay-2000"></div>
      </div>

      <div className="bg-white p-8 md:p-10 rounded-3xl shadow-xl w-full max-w-md relative z-10 border border-gray-100">
        
        {/* --- Header: Logo & Title --- */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-50 mb-4 ring-8 ring-red-50/50">
            {/* Nếu có Logo ảnh thì dùng Image, nếu không dùng Icon */}
            {/* <Image src="/logo1.png" width={40} height={40} alt="Logo" /> */}
            <KeyRound className="w-8 h-8 text-[#8A2432]" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Forgot Password?</h1>
          <p className="text-sm text-gray-500 mt-2">
            No worries! Enter your student email and we will send you an OTP to reset it.
          </p>
        </div>

        {/* --- Form --- */}
        <form onSubmit={handleSendOtp} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-700 uppercase tracking-wide ml-1">
                Student Email
            </label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail className="h-5 w-5 text-gray-400 group-focus-within:text-[#8A2432] transition-colors" />
              </div>
              <input
                required
                type="email"
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#8A2432]/20 focus:border-[#8A2432] outline-none transition-all bg-gray-50 focus:bg-white text-sm"
                placeholder="Ex: student@troy.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || isSuccess}
            className={`w-full py-3.5 rounded-xl text-white font-bold shadow-lg shadow-red-900/20 flex items-center justify-center gap-2 transition-all transform active:scale-[0.98] ${
                isSuccess 
                ? "bg-green-600 hover:bg-green-700" 
                : "bg-[#8A2432] hover:bg-[#701a26]"
            } disabled:opacity-70 disabled:cursor-not-allowed`}
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" /> Sending OTP...
              </>
            ) : isSuccess ? (
              <>
                <CheckCircle className="w-5 h-5" /> OTP Sent!
              </>
            ) : (
              "Send OTP Code"
            )}
          </button>
        </form>

        {/* --- Footer: Back to Login --- */}
        <div className="mt-8 text-center">
          <button
            onClick={() => router.push("/login")}
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-[#8A2432] transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Back to Login
          </button>
        </div>

      </div>
    </div>
  );
}