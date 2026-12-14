"use client";

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

// Import các Component chức năng
import ManageBooks from '@/components/admin/ManageBooks';
import ManageUsers from '@/components/admin/ManageUsers';
import ManageLoans from '@/components/admin/ManageLoans';
import AdminSettings from '@/components/admin/AdminSettings';
import ReportsTab from '@/components/admin/ReportsTab';
import DemoBanner from '@/components/DemoBanner';

// Import Icons
import { 
  LayoutDashboard, BookOpen, Users, Settings, LogOut, 
  Bell, Menu, X, Clock, CheckCircle, AlertCircle, 
  BookMarked, TrendingUp, Search
} from 'lucide-react';

// --- TYPES ---
interface Activity {
  id: string;
  user: string;
  book: string;
  date: string;
  status: string;
}

interface AdminStats {
  totalBooks: number;
  totalUsers: number;
  activeLoans: number;
  recentActivity: Activity[];
}

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const filteredTransactions = stats?.recentActivity.filter(item => 
    item.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.book.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.status.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];
  
  // State quản lý Tab đang mở
  const [activeTab, setActiveTab] = useState('overview');

  // --- HÀM FETCH DỮ LIỆU ---
  const fetchStats = async () => {
    // Chỉ hiện loading nếu chưa có dữ liệu (để tránh nháy màn hình khi chuyển tab)
    if (!stats) setLoading(true); 
    
    try {
      const res = await fetch('/api/admin/stats');
      
      // Nếu chưa đăng nhập hoặc không phải admin -> Đá về login
      if (res.status === 401 || res.status === 403) {
        router.push('/login'); 
        return;
      }
      
      const data = await res.json();
      setStats(data);
    } catch (error) {
      console.error("Failed to load statistics:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      // 1. Gọi API để xóa Cookie (đã thiết lập trong api/auth/logout/route.ts)
      await fetch('/api/auth/logout', { method: 'POST' }); 
      
      // 2. Dọn dẹp Client-side (localStorage)
      localStorage.removeItem('currentUser');
      
      // 3. Chuyển hướng cứng về Login (window.location.href)
      window.location.href = '/login'; 
    } catch (error) {
      console.error("Logout failed:", error);
      // Fallback nếu có lỗi mạng
      router.push('/login');
    }
  };

  // --- EFFECT: TỰ ĐỘNG CẬP NHẬT KHI CHUYỂN TAB ---
  useEffect(() => {
    // Mỗi khi người dùng bấm vào tab 'overview', hệ thống sẽ tải lại dữ liệu mới nhất
    if (activeTab === 'overview') {
        fetchStats();
    }
  }, [activeTab]); // <--- Dependency quan trọng: Chạy lại khi activeTab thay đổi

  // --- UI COMPONENTS CON ---
  const SidebarItem = ({ id, icon: Icon, label }: { id: string, icon: any, label: string }) => (
    <button
      onClick={() => { setActiveTab(id); setIsSidebarOpen(false); }}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 font-medium ${
        activeTab === id 
        ? 'bg-[#8A2432] text-white shadow-md' 
        : 'text-gray-400 hover:bg-gray-800 hover:text-white'
      }`}
    >
      <Icon className="w-5 h-5" />
      <span>{label}</span>
    </button>
  );

  const StatCard = ({ title, value, icon: Icon, color }: { title: string, value: number, icon: any, color: string }) => (
    <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
       <div>
          <p className="text-gray-500 text-sm font-bold uppercase tracking-wider">{title}</p>
          <h3 className="text-3xl font-bold text-gray-900 mt-1">{value}</h3>
       </div>
       <div className={`w-12 h-12 rounded-full flex items-center justify-center ${color}`}>
          <Icon className="w-6 h-6 text-white" />
       </div>
    </div>
  );

  // Màn hình chờ khi đang kiểm tra quyền Admin
  if (loading && !stats) return <div className="h-screen flex items-center justify-center bg-gray-100 text-[#8A2432] font-bold">Loading Admin Portal...</div>;
  if (!stats) return null;

  return (
    <div className="min-h-screen bg-[#f3f4f6] font-sans flex text-gray-900">
      
      {/* --- SIDEBAR (Dark Theme) --- */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#1a202c] text-white transform transition-transform duration-300 lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
         {/* Logo Area */}
         <div className="h-20 flex items-center gap-3 px-6 border-b border-gray-700 bg-[#151a23]">
             <div className="relative w-8 h-8">
                {/* Đảm bảo bạn có file logo1.png trong folder public */}
                <Image src="/logo1.png" alt="Logo" fill className="object-contain brightness-0 invert"/>
             </div>
             <div className="flex flex-col">
                <span className="font-serif font-bold text-lg tracking-wide text-white">ADMIN</span>
                <span className="text-[10px] text-gray-400 tracking-wider uppercase">Portal</span>
             </div>
             <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden ml-auto text-gray-400"><X className="w-5 h-5"/></button>
         </div>

         {/* Menu List */}
         <div className="p-4 space-y-1 mt-4">
             <div className="px-4 py-2 text-xs font-bold text-gray-500 uppercase tracking-wider">Management</div>
             <SidebarItem id="overview" label="Dashboard" icon={LayoutDashboard} />
             <SidebarItem id="books" label="Manage Books" icon={BookOpen} />
             <SidebarItem id="loans" label="Circulation (Loans)" icon={BookMarked} />
             <SidebarItem id="users" label="Manage Users" icon={Users} />
             <SidebarItem id="reports" label="Issue Reports" icon={AlertCircle} />
             
             <div className="px-4 py-2 text-xs font-bold text-gray-500 uppercase tracking-wider mt-6">System</div>
             <SidebarItem id="settings" label="Settings" icon={Settings} />
         </div>

         {/* Logout Button */}
         <div className="absolute bottom-0 w-full p-4 border-t border-gray-700 bg-[#151a23]">
            <button 
              onClick={handleLogout} 
              className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors font-medium text-sm"
              >
                <LogOut className="w-4 h-4" /> Sign Out
            </button>
         </div>
      </aside>

      {/* --- MAIN CONTENT AREA --- */}
      <div className="flex-1 flex flex-col lg:ml-64 min-w-0 transition-all duration-300">
         
         {/* Top Header */}
         <header className="h-20 bg-white border-b border-gray-200 sticky top-0 z-20 px-8 flex items-center justify-between shadow-sm">
             <div className="flex items-center gap-4">
                 <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg"><Menu className="w-6 h-6"/></button>
                 <h1 className="text-xl font-bold text-gray-800 capitalize">{activeTab.replace('-', ' ')}</h1>
             </div>

             <div className="flex items-center gap-6">
                 {/* Admin Profile Display */}
                 <div className="flex items-center gap-3 pl-6 border-l border-gray-200">
                     <div className="text-right hidden md:block">
                         <p className="text-sm font-bold text-gray-800">Administrator</p>
                         <p className="text-xs text-gray-500">Super Admin</p>
                     </div>
                     <div className="w-10 h-10 rounded-full bg-[#8A2432] flex items-center justify-center text-white font-bold shadow-md">
                        A
                     </div>
                 </div>
             </div>
         </header>

         <DemoBanner role="admin" />

         {/* Content Body */}
         <main className="p-8">
            
            {/* TAB 1: OVERVIEW (Dashboard) */}
            {activeTab === 'overview' && (
                <div className="space-y-8 animate-fade-in">
                    
                    {/* Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <StatCard title="Total Books" value={stats.totalBooks} icon={BookOpen} color="bg-blue-500" />
                        <StatCard title="Total Students" value={stats.totalUsers} icon={Users} color="bg-green-500" />
                        <StatCard title="Active Loans" value={stats.activeLoans} icon={Clock} color="bg-orange-500" />
                    </div>

                    {/* Recent Activity Table */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                        {/* Search */}
                        <div className="p-6 border-b border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <h3 className="font-bold text-gray-900 text-lg">Recent Transactions</h3>
                            
                            {/* Input Search Bar */}
                            <div className="relative w-full md:w-72">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input 
                                    type="text" 
                                    placeholder="Search student, book..." 
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#8A2432] focus:bg-white transition-all"
                                />
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-gray-50 text-gray-500 font-bold uppercase text-xs">
                                    <tr>
                                        <th className="px-6 py-4">Student</th>
                                        <th className="px-6 py-4">Book Title</th>
                                        <th className="px-6 py-4">Action</th>
                                        <th className="px-6 py-4 text-right">Date</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {filteredTransactions.length > 0 ? filteredTransactions.map((item) => (
                                        <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4 font-medium text-gray-900">{item.user}</td>
                                            <td className="px-6 py-4 text-gray-600">{item.book}</td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                                                    item.status === 'BORROWED' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                                                }`}>
                                                    {item.status === 'BORROWED' ? <Clock className="w-3 h-3"/> : <CheckCircle className="w-3 h-3"/>}
                                                    {item.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right text-gray-500">
                                                {new Date(item.date).toLocaleDateString()}
                                            </td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan={4} className="px-6 py-8 text-center text-gray-500">No activity recorded yet.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 2: MANAGE BOOKS */}
            {activeTab === 'books' && (
                <ManageBooks />
            )}

            {/* TAB 3: CIRCULATION (LOANS) */}
            {activeTab === 'loans' && (
                <ManageLoans />
            )}

            {/* TAB 4: MANAGE USERS */}
            {activeTab === 'users' && (
                <ManageUsers />
            )}

            {/* TAB 5: REPORTS & STATS */}
            {activeTab === 'reports' && (
                <ReportsTab />
            )}

            {/* TAB 6: SYSTEM SETTINGS */}
            {activeTab === 'settings' && (
                <AdminSettings />
            )}

         </main>
      </div>
    </div>
  );
}