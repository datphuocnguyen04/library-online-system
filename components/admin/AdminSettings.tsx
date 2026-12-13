"use client";

import React, { useState, useRef, useEffect } from 'react';
import { User, Lock, Settings as SettingsIcon, Save, Loader2, Globe, Bell, Shield, Database, Camera, CheckCircle, AlertCircle, Upload } from 'lucide-react';
import { encryptPasswords } from "@/lib/encryptPasswords";

export default function AdminSettings() {
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{msg: string, type: 'success'|'error'} | null>(null);
  
  // Ref cho input file ẩn (Upload Avatar)
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- STATE DỮ LIỆU ---
  
  // 1. Profile State
  const [profile, setProfile] = useState(() => {
    if (typeof window !== 'undefined') {
        const u = localStorage.getItem('currentUser');
        return u ? JSON.parse(u) : { name: '', email: '', avatar: '' };
    }
    return { name: '', email: '', avatar: '' };
  });

  // 2. Password State
  const [password, setPassword] = useState({ current: '', new: '', confirm: '' });
  
  // 3. System Config State (Sẽ load từ DB)
  const [systemConfig, setSystemConfig] = useState({
    libraryName: '',
    maxLoanDays: 14,
    finePerDay: 5,
    maintenanceMode: false
  });

  // --- HELPER: TOAST ---
  const showToast = (msg: string, type: 'success'|'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // --- EFFECT: LOAD SETTINGS TỪ DB ---
  // Chỉ gọi khi bấm vào tab 'system'
  useEffect(() => {
      const fetchSettings = async () => {
          try {
              const res = await fetch('/api/admin/settings');
              const data = await res.json();
              // Nếu có dữ liệu trả về thì cập nhật state
              if (res.ok && data) {
                  setSystemConfig({
                      libraryName: data.libraryName || '',
                      maxLoanDays: data.maxLoanDays || 14,
                      finePerDay: data.finePerDay || 5,
                      maintenanceMode: data.maintenanceMode || false
                  });
              }
          } catch (e) { 
              console.error("Failed to load settings:", e); 
          }
      };

      if (activeTab === 'system') {
          fetchSettings();
      }
  }, [activeTab]);

  // --- HANDLERS: PROFILE ---

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        showToast("File is too large! Please choose an image under 2MB.", 'error');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setProfile((prev: any) => ({ ...prev, avatar: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'info', name: profile.name, avatar: profile.avatar })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      localStorage.setItem('currentUser', JSON.stringify(data.user));
      showToast('Admin information updated!', 'success');
      
      setTimeout(() => window.location.reload(), 1000);
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // --- HANDLERS: PASSWORD ---

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.new !== password.confirm) {
        showToast('Password confirmation does not match!', 'error');
        return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        // Passwords are encrypted in the browser (lib/encryptPasswords.ts)
        body: JSON.stringify(await (async () => {
          const { challenge, fields } = await encryptPasswords({ currentPassword: password.current, newPassword: password.new });
          return { type: 'password', ...fields, challenge };
        })())
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      showToast('Password changed successfully!', 'success');
      setPassword({ current: '', new: '', confirm: '' });
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // --- HANDLERS: SYSTEM CONFIG (UPDATE DB) ---

  const handleSaveSystem = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
        const res = await fetch('/api/admin/settings', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(systemConfig)
        });
        
        if (!res.ok) throw new Error('Failed to save settings');
        
        showToast('System settings saved to the database!', 'success');
    } catch (error) {
        showToast('Could not save settings.', 'error');
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto animate-fade-in relative">
      
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-24 right-6 z-50 px-4 py-3 rounded-lg shadow-xl flex items-center gap-2 text-sm font-bold animate-slide-in ${toast.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
            {toast.type === 'success' ? <CheckCircle className="w-4 h-4"/> : <AlertCircle className="w-4 h-4"/>}
            {toast.msg}
        </div>
      )}

      <h2 className="text-2xl font-bold text-gray-900 mb-6">System Settings</h2>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* --- LEFT: MENU TABS --- */}
        <div className="lg:col-span-1 space-y-2">
            <button 
                onClick={() => setActiveTab('profile')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all ${activeTab === 'profile' ? 'bg-white text-[#8A2432] shadow-md border-l-4 border-[#8A2432]' : 'text-gray-500 hover:bg-white hover:text-gray-900'}`}
            >
                <User className="w-5 h-5" /> Admin Profile
            </button>
            <button 
                onClick={() => setActiveTab('security')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all ${activeTab === 'security' ? 'bg-white text-[#8A2432] shadow-md border-l-4 border-[#8A2432]' : 'text-gray-500 hover:bg-white hover:text-gray-900'}`}
            >
                <Shield className="w-5 h-5" /> Security
            </button>
            <button 
                onClick={() => setActiveTab('system')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all ${activeTab === 'system' ? 'bg-white text-[#8A2432] shadow-md border-l-4 border-[#8A2432]' : 'text-gray-500 hover:bg-white hover:text-gray-900'}`}
            >
                <SettingsIcon className="w-5 h-5" /> System Config
            </button>
        </div>

        {/* --- RIGHT: CONTENT --- */}
        <div className="lg:col-span-3">
            
            {/* TAB 1: PROFILE */}
            {activeTab === 'profile' && (
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 animate-fade-in">
                    <h3 className="text-lg font-bold text-gray-900 mb-6 border-b border-gray-100 pb-4">Personal Information</h3>
                    <form onSubmit={handleUpdateProfile} className="space-y-6">
                        
                        {/* Avatar Section */}
                        <div className="flex flex-col sm:flex-row items-center gap-6">
                            <div 
                                className="w-24 h-24 rounded-full bg-gray-200 border-4 border-white shadow-md relative overflow-hidden group cursor-pointer"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <img src={profile.avatar || '/default-avatar.png'} alt="Avatar" className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                    <Camera className="w-8 h-8 text-white"/>
                                </div>
                            </div>

                            <input 
                                type="file" 
                                ref={fileInputRef} 
                                className="hidden" 
                                accept="image/*"
                                onChange={handleFileChange}
                            />

                            <div className="flex-1 w-full">
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Avatar Source</label>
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
                                        onChange={e => setProfile({...profile, avatar: e.target.value})} 
                                        placeholder="Or paste image URL..." 
                                    />
                                </div>
                                <p className="text-[10px] text-gray-400 mt-2">Recommended: Square image, max 2MB.</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Display Name</label>
                                <input type="text" className="w-full px-4 py-2 border rounded-lg focus:border-[#8A2432] outline-none text-sm font-medium"
                                    value={profile.name} onChange={e => setProfile({...profile, name: e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Email (Read Only)</label>
                                <input type="email" disabled className="w-full px-4 py-2 border rounded-lg bg-gray-50 text-gray-500 text-sm cursor-not-allowed"
                                    value={profile.email} />
                            </div>
                        </div>

                        <div className="flex justify-end pt-4">
                            <button type="submit" disabled={loading} className="bg-[#8A2432] text-white px-6 py-2.5 rounded-xl font-bold shadow-md hover:bg-[#6d1c27] flex items-center gap-2 transition-all">
                                {loading ? <Loader2 className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Save Changes
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* TAB 2: SECURITY */}
            {activeTab === 'security' && (
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 animate-fade-in">
                    <h3 className="text-lg font-bold text-gray-900 mb-6 border-b border-gray-100 pb-4">Change Password</h3>
                    <form onSubmit={handleChangePassword} className="space-y-6 max-w-md">
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Current Password</label>
                            <div className="relative">
                                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                                <input type="password" required className="w-full pl-10 pr-4 py-2.5 border rounded-lg focus:border-[#8A2432] outline-none text-sm"
                                    value={password.current} onChange={e => setPassword({...password, current: e.target.value})} />
                            </div>
                        </div>
                        <div className="space-y-4 pt-2">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">New Password</label>
                                <div className="relative">
                                    <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                                    <input type="password" required className="w-full pl-10 pr-4 py-2.5 border rounded-lg focus:border-[#8A2432] outline-none text-sm"
                                        value={password.new} onChange={e => setPassword({...password, new: e.target.value})} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Confirm New Password</label>
                                <div className="relative">
                                    <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                                    <input type="password" required className="w-full pl-10 pr-4 py-2.5 border rounded-lg focus:border-[#8A2432] outline-none text-sm"
                                        value={password.confirm} onChange={e => setPassword({...password, confirm: e.target.value})} />
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end pt-4">
                            <button type="submit" disabled={loading} className="bg-gray-900 text-white px-6 py-2.5 rounded-xl font-bold shadow-md hover:bg-black flex items-center gap-2 transition-all">
                                {loading ? <Loader2 className="w-4 h-4 animate-spin"/> : <Shield className="w-4 h-4"/>} Update Password
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* TAB 3: SYSTEM CONFIG */}
            {activeTab === 'system' && (
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 animate-fade-in">
                    <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4">
                        <h3 className="text-lg font-bold text-gray-900">System Configuration</h3>
                        <span className="text-xs font-bold bg-blue-100 text-blue-700 px-2 py-1 rounded">Live Data</span>
                    </div>
                    
                    <form onSubmit={handleSaveSystem} className="space-y-6">
                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Library Name</label>
                                <div className="relative">
                                    <Globe className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                                    <input type="text" className="w-full pl-10 pr-4 py-2 border rounded-lg focus:border-[#8A2432] outline-none text-sm"
                                        value={systemConfig.libraryName} onChange={e => setSystemConfig({...systemConfig, libraryName: e.target.value})} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Currency Symbol</label>
                                <input type="text" className="w-full px-4 py-2 border rounded-lg focus:border-[#8A2432] outline-none text-sm" defaultValue="$" readOnly />
                            </div>
                        </div>

                        <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-4">
                            <h4 className="font-bold text-gray-800 text-sm flex items-center gap-2"><Bell className="w-4 h-4"/> Loan Policies</h4>
                            <div className="grid grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Max Loan Days</label>
                                    <input 
                                        type="number" 
                                        className="w-full px-4 py-2 border rounded-lg bg-white outline-none text-sm"
                                        // Fix 1: Nếu giá trị là NaN (lỗi) hoặc undefined thì hiển thị chuỗi rỗng ''
                                        value={Number.isNaN(systemConfig.maxLoanDays) ? '' : systemConfig.maxLoanDays} 
                                        // Fix 2: Khi xóa hết (chuỗi rỗng), set về 0 thay vì để parseInt chạy ra NaN
                                        onChange={e => setSystemConfig({
                                            ...systemConfig, 
                                            maxLoanDays: e.target.value === '' ? 0 : parseInt(e.target.value)
                                        })} 
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Fine Per Day ($)</label>
                                    <input type="number" step="0.1" className="w-full px-4 py-2 border rounded-lg bg-white outline-none text-sm"
                                        value={systemConfig.finePerDay} onChange={e => setSystemConfig({...systemConfig, finePerDay: parseFloat(e.target.value)})} />
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-between p-4 border border-red-100 bg-red-50 rounded-xl">
                            <div>
                                <h4 className="font-bold text-red-800 text-sm">Maintenance Mode</h4>
                                <p className="text-xs text-red-600">Prevent students from logging in temporarily.</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" className="sr-only peer" checked={systemConfig.maintenanceMode} onChange={e => setSystemConfig({...systemConfig, maintenanceMode: e.target.checked})} />
                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
                            </label>
                        </div>

                        <div className="flex justify-end pt-2">
                            <button type="submit" disabled={loading} className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-bold shadow-md hover:bg-blue-700 flex items-center gap-2 transition-all">
                                {loading ? <Loader2 className="w-4 h-4 animate-spin"/> : <Database className="w-4 h-4"/>} Save Config
                            </button>
                        </div>
                    </form>
                </div>
            )}

        </div>
      </div>
    </div>
  );
}