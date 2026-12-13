"use client";

import React, { useState, useRef, useEffect } from 'react';
import { User, Lock, Save, Loader2, Camera, CheckCircle, AlertCircle, Upload } from 'lucide-react';
import { encryptPasswords } from "@/lib/encryptPasswords";

interface UserProfile {
    name: string;
    email: string;
    avatar: string;
    studentId?: string;
}


// --- UTILITY: LẤY CHỮ VIẾT TẮT ---
const getInitials = (name: string): string => {
    if (!name) return 'U';
    const parts = name.split(' ').filter(p => p.length > 0);
    if (parts.length === 1) {
        return parts[0].charAt(0).toUpperCase();
    }
    if (parts.length >= 2) {
        return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
    }
    return 'U';
};
// ----------------------------------

export default function SettingsTab({ user }: { user: any }) {
    const [profile, setProfile] = useState<UserProfile>({
        name: user?.name ?? '',
        email: user?.email ?? '',
        avatar: user?.avatar ?? '',
        studentId: user?.studentId ?? ''
    });


    const [passwords, setPasswords] = useState({
        current: '',
        new: '',
        confirm: ''
    });
    useEffect(() => {
        const fetchUser = async () => {
            const res = await fetch('/api/student/me');
            if (!res.ok) return;

            const data = await res.json();

            setProfile(prev => ({
                ...prev,
                name: data.name ?? '',
                email: data.email ?? '',
                studentId: data.studentId ?? '',
                avatar: prev.avatar || data.avatar || ''
            }));

        };

        fetchUser();
    }, []);

    const [loading, setLoading] = useState(false);
    const [toast, setToast] = useState<{ msg: string, type: 'success' | 'error' } | null>(null);

    // Ref cho input file
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Helper hiển thị thông báo
    const showToast = (msg: string, type: 'success' | 'error') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3000);
    };

    // Hàm xử lý chọn ảnh
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // Giới hạn file < 2MB
            if (file.size > 2 * 1024 * 1024) {
                showToast("File is too large! Please choose an image under 2MB.", 'error');
                return;
            }

            const reader = new FileReader();
            reader.onloadend = () => {
                // Cập nhật state profile với chuỗi Base64
                setProfile((prev) => ({ ...prev, avatar: reader.result as string }));
            };
            reader.readAsDataURL(file);
        }
    };

    // --- XỬ LÝ CẬP NHẬT PROFILE ---
    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await fetch('/api/student/profile/update', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: profile.name, avatar: profile.avatar })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            showToast('Profile updated successfully!', 'success');

            // Cập nhật state profile ngay lập tức
            setProfile({
                name: data.user.name,
                email: data.user.email,
                avatar: data.user.avatar,
                studentId: data.user.studentId
            });


            // Lưu vào localStorage để cập nhật Header
            localStorage.setItem('currentUser', JSON.stringify({ ...user, ...data.user }));

            // Reload trang để cập nhật Avatar trên Header (Tùy chọn)
            // setTimeout(() => window.location.reload(), 1000);
        } catch (err: any) {
            showToast(err.message, 'error');
        } finally {
            setLoading(false);
        }
    };

    // --- XỬ LÝ ĐỔI MẬT KHẨU ---
    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (passwords.new !== passwords.confirm) {
            showToast('New passwords do not match!', 'error');
            return;
        }
        setLoading(true);
        try {
            const res = await fetch('/api/student/profile/password', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                // Passwords are encrypted in the browser (lib/encryptPasswords.ts)
                body: JSON.stringify(await (async () => {
                    const { challenge, fields } = await encryptPasswords({
                        currentPassword: passwords.current,
                        newPassword: passwords.new,
                    });
                    return { ...fields, challenge };
                })())
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            showToast('Password changed successfully!', 'success');
            setPasswords({ current: '', new: '', confirm: '' });
        } catch (err: any) {
            showToast(err.message, 'error');
        } finally {
            setLoading(false);
        }
    };

    // Kiểm tra xem có Avatar hợp lệ không (Base64 hoặc URL > 5 ký tự)
    const hasValidAvatar = !!profile.avatar && String(profile.avatar).trim().length > 5;

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-fade-in relative">

            {/* Toast Notification */}
            {toast && (
                <div className={`fixed top-24 right-6 z-50 px-4 py-3 rounded-lg shadow-xl flex items-center gap-2 text-sm font-bold animate-slide-in ${toast.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                    {toast.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                    {toast.msg}
                </div>
            )}

            <h2 className="text-2xl font-bold text-gray-900">Account Settings</h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

                {/* --- LEFT COLUMN: Navigation --- */}
                <div className="space-y-4">
                    <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                        <div className="flex items-center gap-3 mb-6">
                            {/* AVATAR PREVIEW NHỎ (Sidebar) */}
                            <div className="w-12 h-12 rounded-full bg-gray-200 overflow-hidden relative border-2 border-[#8A2432] flex-shrink-0">
                                {hasValidAvatar ? (
                                    <img src={profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-[#8A2432] text-white font-bold text-sm">
                                        {getInitials(profile.name)}
                                    </div>
                                )}
                            </div>
                            <div>
                                <p className="font-bold text-gray-900">{profile.name}</p>
                                <p className="text-xs text-gray-500">Student</p>
                            </div>
                        </div>
                        <nav className="space-y-1">
                            <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg bg-red-50 text-[#8A2432] font-medium text-sm">
                                <User className="w-4 h-4" /> General Profile
                            </button>
                            <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50 font-medium text-sm">
                                <Lock className="w-4 h-4" /> Security
                            </button>
                        </nav>
                    </div>
                </div>

                {/* --- RIGHT COLUMN: Forms --- */}
                <div className="md:col-span-2 space-y-8">

                    {/* 1. Profile Form */}
                    <form onSubmit={handleUpdateProfile} className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                        <h3 className="font-bold text-lg text-gray-900 mb-4 flex items-center gap-2">
                            <User className="w-5 h-5 text-[#8A2432]" /> Profile Information
                        </h3>

                        <div className="space-y-6">
                            {/* KHU VỰC UPLOAD ẢNH MỚI */}
                            <div className="flex flex-col sm:flex-row items-center gap-6 pb-4 border-b border-gray-100">
                                {/* AVATAR PREVIEW LỚN (Clickable Area) */}
                                <div
                                    className="w-24 h-24 rounded-full bg-gray-200 border-4 border-white shadow-md relative overflow-hidden group cursor-pointer flex items-center justify-center"
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    {hasValidAvatar ? (
                                        <img src={profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-[#8A2432] text-white font-bold text-xl">
                                            {getInitials(profile.name)}
                                        </div>
                                    )}
                                    {/* Overlay icon Camera khi hover */}
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                        <Camera className="w-8 h-8 text-white" />
                                    </div>
                                </div>

                                {/* Hidden Input File */}
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    className="hidden"
                                    accept="image/*"
                                    onChange={handleFileChange}
                                />

                                {/* Controls */}
                                <div className="flex-1 w-full">
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Profile Picture</label>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm font-bold hover:bg-gray-200 flex items-center gap-2 transition-colors whitespace-nowrap"
                                        >
                                            <Upload className="w-4 h-4" /> Upload Photo
                                        </button>
                                        <input
                                            type="text"
                                            className="w-full px-4 py-2 border rounded-lg focus:border-[#8A2432] outline-none text-sm"
                                            value={profile.avatar}
                                            onChange={(e) => setProfile({ ...profile, avatar: e.target.value })}
                                            placeholder="Or paste URL..."
                                        />
                                    </div>
                                    <p className="text-[10px] text-gray-400 mt-2">Supported formats: JPG, PNG. Max size: 2MB.</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Full Name</label>
                                    <input
                                        type="text"
                                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#8A2432] outline-none text-sm"
                                        value={profile.name}
                                        onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                        Student ID
                                    </label>
                                    <input
                                        type="text"
                                        value={profile.studentId}
                                        disabled
                                        className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-500 text-sm cursor-not-allowed"
                                    />
                                </div>

                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Email Address</label>
                                <input type="email" disabled value={profile.email} className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-500 text-sm cursor-not-allowed" />
                            </div>

                            <div className="pt-2 flex justify-end">
                                <button type="submit" disabled={loading} className="bg-[#8A2432] text-white px-6 py-2 rounded-lg text-sm font-bold shadow-md hover:bg-[#6d1c27] transition-all flex items-center gap-2">
                                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                    Save Changes
                                </button>
                            </div>
                        </div>
                    </form>

                    {/* 2. Security Form */}
                    <form onSubmit={handleChangePassword} className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                        <h3 className="font-bold text-lg text-gray-900 mb-4 flex items-center gap-2">
                            <Lock className="w-5 h-5 text-[#8A2432]" /> Change Password
                        </h3>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Current Password</label>
                                <input
                                    type="password" required
                                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#8A2432] outline-none text-sm"
                                    value={passwords.current}
                                    onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">New Password</label>
                                    <input
                                        type="password" required
                                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#8A2432] outline-none text-sm"
                                        value={passwords.new}
                                        onChange={(e) => setPasswords({ ...passwords, new: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Confirm New Password</label>
                                    <input
                                        type="password" required
                                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#8A2432] outline-none text-sm"
                                        value={passwords.confirm}
                                        onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="pt-2 flex justify-end">
                                <button type="submit" disabled={loading} className="bg-white border border-gray-300 text-gray-700 px-6 py-2 rounded-lg text-sm font-bold hover:bg-gray-50 transition-all flex items-center gap-2">
                                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Update Password'}
                                </button>
                            </div>
                        </div>
                    </form>

                </div>
            </div>
        </div>
    );
}