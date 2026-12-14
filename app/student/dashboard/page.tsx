"use client";

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
    LayoutDashboard, Search, BookOpen, History, Settings, LogOut,
    Bell, Menu, X, Clock, Star, ChevronRight,
    Sparkles, TrendingUp, AlertCircle, BookMarked, Inbox, CheckCircle, MessageSquare, Loader2, Calendar, ThumbsUp
} from 'lucide-react';

// --- IMPORT CÁC COMPONENT CON ---
import CatalogTab from '@/components/student/CatalogTab';
import MyBookshelfTab from '@/components/student/MyBookshelfTab';
import HistoryTab from '@/components/student/historyTab';
import SettingsTab from '@/components/student/SettingsTab';
import AIChatWidget from '@/components/student/AIChatWidget';
import DemoBanner from '@/components/DemoBanner';

// Format date chuẩn local, tránh lỗi UTC
const formatDate = (d: Date) =>
  d.getFullYear() + "-" +
  String(d.getMonth() + 1).padStart(2, "0") + "-" +
  String(d.getDate()).padStart(2, "0");

// --- TYPES DEFINITION ---
interface Book {
    id: string;
    title: string;
    author: string;
    category: string;
    cover: string;
    availableCopies: number;
    description?: string;
}

interface Loan {
    id: string;
    dueDate: string;
    status: string;
    book: Book;
}

interface DashboardData {
    user: { name: string; avatar: string | null; email: string };
    stats: { borrowedCount: number; dueSoonCount: number; totalReadings: number; };
    activeLoans: Loan[];
    newArrivals: Book[];
    recommended: Book[];
    recommendReason?: string; // Lý do recommend (VD: "Because you like Technology")
}

interface Notification {
    id: number;
    title: string;
    message: string;
    type: string;
    reference_id: number;
    is_read: boolean;
    created_at: string;
}

interface ReportDetail {
    book_title: string;
    reason: string;
    admin_response: string;
    status: string;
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

export default function StudentDashboard() {
    const router = useRouter();

    // --- STATE QUẢN LÝ GIAO DIỆN ---
    const [activeTab, setActiveTab] = useState('overview');
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [greeting, setGreeting] = useState('Welcome back');
    const [loading, setLoading] = useState(true);

    // --- STATE DỮ LIỆU ---
    const [data, setData] = useState<DashboardData | null>(null);

    // --- STATE NOTIFICATIONS ---
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [showNotifDropdown, setShowNotifDropdown] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    // --- STATE MODAL REPORT (Xem chi tiết phản hồi) ---
    const [selectedReport, setSelectedReport] = useState<ReportDetail | null>(null);
    const [loadingReport, setLoadingReport] = useState(false);

    // --- STATE MODAL BOOK DETAIL (Xem & Mượn từ New Arrivals) ---
    const [viewingBook, setViewingBook] = useState<Book | null>(null);
    const [borrowStart, setBorrowStart] = useState('');
    const [borrowEnd, setBorrowEnd] = useState('');
    const [isBorrowingBook, setIsBorrowingBook] = useState(false);

    // --- 1. EFFECTS (Greeting, Fetch Data) ---
    useEffect(() => {
        const hour = new Date().getHours();
        if (hour < 12) setGreeting('Good Morning');
        else if (hour < 18) setGreeting('Good Afternoon');
        else setGreeting('Good Evening');
    }, []);

    const fetchData = async () => {
        try {
            const res = await fetch('/api/student/dashboard');
            if (res.status === 401) {
                router.push('/login');
                return;
            }
            const result = await res.json();
            setData(result);
        } catch (error) {
            console.error("Dashboard Error:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (activeTab === 'overview' && !data) {
            fetchData();
        } else if (activeTab === 'profile') {
            fetchData();
        }

        fetchNotifications();

        const interval = setInterval(() => {
            fetchNotifications();
        }, 30000);

        return () => clearInterval(interval);
    }, [router, activeTab]);

    // --- 2. HELPER FUNCTIONS ---
    const fetchNotifications = async () => {
        if (!data) return;

        try {
            const res = await fetch('/api/student/notifications');
            const serverNotifs = await res.json();

            let serverNotifications: Notification[] = [];
            if (Array.isArray(serverNotifs)) {
                serverNotifications = serverNotifs.map((n: any) => ({
                    ...n,
                    reference_id: Number(n.reference_id),
                }));
            }

            const today = new Date();
            const nextDay = new Date(today);
            nextDay.setDate(today.getDate() + 1);
            const nextDayStr = formatDate(nextDay);

            const dueSoonNotifs: Notification[] = data.activeLoans
                .filter(loan => formatDate(new Date(loan.dueDate)) === nextDayStr)
                .map((loan, index) => ({
                    id: 1000 + index,
                    title: 'Due Tomorrow',
                    message: `Book "${loan.book.title}" is due tomorrow`,
                    type: 'DUE_SOON',
                    reference_id: Number(loan.id),
                    is_read: false,
                    created_at: new Date().toISOString(),
                }));

            const allNotifications = [...dueSoonNotifs, ...serverNotifications];
            setNotifications(allNotifications);
            setUnreadCount(allNotifications.filter(n => !n.is_read).length);

        } catch (error) {
            console.error("Notification error:", error);
        }
    };

    useEffect(() => {
        if (!data) return;
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 30000);
        return () => clearInterval(interval);
    }, [data?.activeLoans.length]);

    const handleNotificationClick = async (notif: Notification) => {
        if (!notif.is_read) {
            try {
                await fetch('/api/student/notifications', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id: notif.id })
                });

                setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n));
                setUnreadCount(prev => Math.max(0, prev - 1));
            } catch (err) {
                console.error("Mark read error:", err);
            }
        }
        if (notif.type === 'REPORT_RESOLVED') {
            // Logic mở modal
        }
    };

    const openBookDetail = (book: Book) => {
        setViewingBook(book);
        const today = new Date().toISOString().split('T')[0];
        const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        setBorrowStart(today);
        setBorrowEnd(nextWeek);
    };

    const handleQuickBorrow = async () => {
        if (!viewingBook) return;
        setIsBorrowingBook(true);
        try {
            const res = await fetch('/api/books/borrow', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    bookId: viewingBook.id,
                    borrowDate: borrowStart,
                    dueDate: borrowEnd
                })
            });
            const result = await res.json();
            if (res.ok) {
                setViewingBook(null);
                setData(prev => prev ? {
                    ...prev,
                    activeLoans: [
                        ...prev.activeLoans,
                        {
                            id: result.loanId,
                            dueDate: borrowEnd,
                            status: 'ACTIVE',
                            book: viewingBook,
                        }
                    ],
                    stats: {
                        ...prev.stats,
                        borrowedCount: prev.stats.borrowedCount + 1,
                    }
                } : prev);
            } else {
                alert(result.error);
            }
        } catch (error) { alert("Error borrowing book"); }
        finally { setIsBorrowingBook(false); }
    };

    const handleLogout = async () => {
        try {
            await fetch('/api/auth/logout', { method: 'POST' });
            localStorage.removeItem('currentUser');
            window.location.href = '/login';
        } catch (error) {
            console.error("Logout failed:", error);
            router.push('/login');
        }
    };

    // --- 3. SUB-COMPONENTS (UI Helpers) ---

    const LoadingSkeleton = () => (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="flex flex-col items-center">
                <div className="w-16 h-16 border-4 border-[#8A2432] border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-[#8A2432] font-bold animate-pulse">Loading Your Library...</p>
            </div>
        </div>
    );

    const EmptyState = ({ icon: Icon, title, desc }: { icon: any, title: string, desc: string }) => (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center bg-white rounded-2xl border border-dashed border-gray-200">
            <div className="p-4 bg-gray-50 rounded-full mb-4">
                <Icon className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-gray-900 font-bold text-lg">{title}</h3>
            <p className="text-gray-500 text-sm mt-1 max-w-xs">{desc}</p>
        </div>
    );

    const SidebarItem = ({ id, icon: Icon, label }: { id: string, icon: any, label: string }) => (
        <button
            onClick={() => { setActiveTab(id); setIsMobileMenuOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 group font-medium ${activeTab === id
                ? 'bg-gradient-to-r from-[#8A2432] to-[#6d1c27] text-white shadow-lg shadow-red-900/20'
                : 'text-gray-500 hover:bg-white hover:text-[#8A2432] hover:shadow-sm'
                }`}
        >
            <Icon className={`w-5 h-5 transition-colors ${activeTab === id ? 'text-white' : 'text-gray-400 group-hover:text-[#8A2432]'}`} />
            <span>{label}</span>
            {activeTab === id && <div className="ml-auto w-1.5 h-1.5 bg-white rounded-full"></div>}
        </button>
    );

    const BookCard = ({ book, badge, badgeColor, onClick }: { book: Book, badge?: string, badgeColor?: string, onClick?: () => void }) => (
        <div
            onClick={onClick}
            className="group bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col overflow-hidden h-full cursor-pointer relative"
        >
            <div className="relative h-52 w-full bg-gray-100 overflow-hidden flex items-center justify-center">
                {book.cover ? (
                    <Image src={book.cover} alt={book.title} fill className="object-cover group-hover:scale-110 transition-transform duration-500" />
                ) : (
                    <BookOpen className="w-12 h-12 text-gray-300" />
                )}
                {badge && (
                    <div className={`absolute top-3 left-3 backdrop-blur-sm text-white text-[10px] font-bold px-2.5 py-1 rounded-lg shadow-md z-10 uppercase tracking-wide border border-white/20 ${badgeColor || 'bg-[#8A2432]/90'}`}>
                        {badge}
                    </div>
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[1px]">
                    <span className="bg-white text-[#8A2432] px-5 py-2.5 rounded-full text-xs font-bold shadow-lg transform scale-90 group-hover:scale-100 transition-transform">View Details</span>
                </div>
            </div>
            <div className="p-4 flex flex-col flex-1">
                <div className="flex justify-between items-start mb-1">
                    <span className="text-[10px] font-bold text-[#8A2432] bg-red-50 px-2 py-0.5 rounded uppercase tracking-wider">{book.category || 'General'}</span>
                    <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map(i => <Star key={i} className="w-2.5 h-2.5 text-yellow-400 fill-current" />)}
                    </div>
                </div>
                <h3 className="text-gray-900 font-bold text-sm leading-snug mb-1 line-clamp-2 group-hover:text-[#8A2432] transition-colors">
                    {book.title}
                </h3>
                <p className="text-gray-500 text-xs">{book.author}</p>
            </div>
        </div>
    );

    // --- 4. RENDER MAIN ---
    if (loading) return <LoadingSkeleton />;
    if (!data) return null;

    const hasAvatar = !!data.user.avatar && data.user.avatar.length > 5;

    return (
        <div className="min-h-screen bg-[#F8F9FC] font-sans flex text-gray-900 selection:bg-[#8A2432] selection:text-white">

            {/* --- SIDEBAR --- */}
            <aside className="hidden lg:flex flex-col w-72 bg-[#F8F9FC] border-r border-gray-200/60 fixed h-full z-30">
                <div className="h-24 flex items-center gap-3 px-8">
                    <div className="relative w-10 h-10 shadow-sm rounded-lg overflow-hidden bg-white p-0.5">
                        <Image src="/logo1.png" alt="Logo" fill className="object-contain" />
                    </div>
                    <div className="flex flex-col">
                        <span className="font-serif font-extrabold text-[#8A2432] text-xl tracking-wide">TROY</span>
                        <span className="text-[10px] font-bold text-gray-400 tracking-[0.2em] uppercase">University</span>
                    </div>
                </div>

                <div className="flex-1 px-4 space-y-1 overflow-y-auto custom-scrollbar">
                    <div className="px-4 py-2 text-xs font-bold text-gray-400 uppercase tracking-wider mt-2">Main Menu</div>
                    <SidebarItem id="overview" label="Dashboard" icon={LayoutDashboard} />
                    <SidebarItem id="catalog" label="Library Catalog" icon={Search} />
                    <SidebarItem id="loans" label="My Bookshelf" icon={BookMarked} />

                    <div className="px-4 py-2 text-xs font-bold text-gray-400 uppercase tracking-wider mt-6">Personal</div>
                    <SidebarItem id="history" label="Borrow History" icon={History} />
                    <SidebarItem id="profile" label="Settings" icon={Settings} />
                </div>
                <div className="p-4 border-t border-gray-200">
                    <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors font-medium text-sm">
                        <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                </div>
            </aside>

            {/* --- MOBILE SIDEBAR --- */}
            {isMobileMenuOpen && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden" onClick={() => setIsMobileMenuOpen(false)}></div>
            )}
            <aside className={`fixed top-0 left-0 bottom-0 w-72 bg-white z-50 transform transition-transform duration-300 lg:hidden shadow-2xl ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="h-20 flex items-center justify-between px-6 border-b border-gray-100">
                    <span className="font-serif font-bold text-[#8A2432] text-xl">TROY LIB</span>
                    <button onClick={() => setIsMobileMenuOpen(false)}><X className="w-6 h-6 text-gray-500" /></button>
                </div>
                <div className="p-4 space-y-1">
                    <SidebarItem id="overview" label="Dashboard" icon={LayoutDashboard} />
                    <SidebarItem id="catalog" label="Catalog" icon={Search} />
                    <SidebarItem id="loans" label="My Loans" icon={BookOpen} />
                </div>
            </aside>

            {/* --- MAIN CONTENT AREA --- */}
            <div className="flex-1 flex flex-col lg:ml-72 min-w-0 transition-all duration-300">
                <DemoBanner role="student" />

                {/* --- TOP HEADER --- */}
                <header className="h-20 bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-20 px-4 md:px-8 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button onClick={() => setIsMobileMenuOpen(true)} className="lg:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg"><Menu className="w-6 h-6" /></button>
                        <div className="hidden md:block">
                            <h1 className="text-xl font-bold text-gray-800 capitalize">
                                {activeTab === 'overview' ? 'Student Dashboard' : activeTab.replace('-', ' ')}
                            </h1>
                        </div>
                    </div>

                    <div className="flex items-center gap-4 md:gap-6">
                        {/* --- NOTIFICATION BELL --- */}
                        <div className="relative">
                            <button onClick={() => setShowNotifDropdown(!showNotifDropdown)} className="relative p-2 text-gray-600 hover:text-[#8A2432] hover:bg-red-50 rounded-xl transition">
                                <Bell className="w-5 h-5" />
                                {unreadCount > 0 && (
                                    <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
                                )}
                            </button>
                            {/* Dropdown */}
                            {showNotifDropdown && (
                                <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
                                    <div className="p-3 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
                                        <span className="text-xs font-bold text-gray-700">Notifications</span>
                                        <button onClick={() => { setNotifications(prev => prev.map(n => ({ ...n, is_read: true }))); setUnreadCount(0); }} className="text-[10px] text-[#8A2432] hover:underline">Mark all read</button>
                                    </div>
                                    <div className="max-h-80 overflow-y-auto">
                                        {notifications.length > 0 ? notifications.map(notif => (
                                            <div key={notif.id} onClick={() => handleNotificationClick(notif)} className={`p-3 border-b border-gray-50 cursor-pointer hover:bg-gray-50 flex gap-3 ${!notif.is_read ? 'bg-red-50/30' : ''}`}>
                                                <div className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${!notif.is_read ? 'bg-red-500' : 'bg-transparent'}`}></div>
                                                <div>
                                                    <p className={`text-xs ${!notif.is_read ? 'font-bold text-gray-900' : 'font-medium text-gray-600'}`}>{notif.title}</p>
                                                    <p className="text-[11px] text-gray-500 line-clamp-2 mt-0.5">{notif.message}</p>
                                                    <p className="text-[10px] text-gray-400 mt-1">{new Date(notif.created_at).toLocaleDateString()}</p>
                                                </div>
                                            </div>
                                        )) : (
                                            <div className="p-8 text-center text-gray-400 text-xs">No notifications</div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* User Info */}
                        <div className="flex items-center gap-3 pl-6 border-l border-gray-200">
                            <div className="text-right hidden md:block">
                                <p className="text-sm font-bold text-gray-800">{data.user.name}</p>
                                <p className="text-xs text-gray-500">{greeting}!</p>
                            </div>
                            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-red-100 to-red-50 p-0.5 shadow-sm overflow-hidden relative border border-gray-200">
                                {hasAvatar ? (
                                    <img src={data.user.avatar as string} alt={data.user.name} width={50} height={50} className="object-cover w-full h-full" />
                                ) : (
                                    <div className="w-full h-full rounded-full bg-[#8A2432] flex items-center justify-center text-white font-bold text-sm">{getInitials(data.user.name)}</div>
                                )}
                            </div>
                        </div>
                    </div>
                </header>

                {/* --- BODY CONTENT --- */}
                <div className="p-4 md:p-8 max-w-7xl mx-auto w-full animate-fade-in relative">

                    {/* TAB: OVERVIEW */}
                    {activeTab === 'overview' && (
                        <div className="space-y-8">

                            {/* Welcome Banner */}
                            <div className="relative rounded-3xl overflow-hidden bg-[#8A2432] text-white p-8 md:p-12 shadow-xl shadow-red-900/10">
                                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
                                <div className="absolute inset-0 bg-gradient-to-r from-slate-900/40 to-transparent"></div>
                                <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                                    <div>
                                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-bold mb-4 border border-white/20">
                                            <Sparkles className="w-3 h-3 text-yellow-300" /> Academic Session 2025
                                        </div>
                                        {(() => {
                                            const firstName = data?.user?.name ? data.user.name.split(' ')[0] : 'Student';
                                            return <h2 className="text-3xl md:text-4xl font-serif font-bold mb-2">{greeting}, {firstName}!</h2>;
                                        })()}
                                        <p className="text-red-100 max-w-lg">You have <strong className="text-white underline decoration-yellow-400 underline-offset-4">{data.stats.borrowedCount} active loans</strong>. Check your due dates to avoid penalties.</p>
                                    </div>
                                    <button onClick={() => setActiveTab('catalog')} className="bg-white text-[#8A2432] px-6 py-3 rounded-xl font-bold shadow-lg hover:shadow-xl hover:bg-gray-50 transition-all flex items-center gap-2">
                                        Browse Catalog <ChevronRight className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            {/* Stats Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between group hover:border-[#8A2432] transition-colors cursor-pointer" onClick={() => setActiveTab('loans')}>
                                    <div>
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Books Borrowed</p>
                                        <h3 className="text-3xl font-bold text-gray-900 group-hover:text-[#8A2432] transition-colors">{data.stats.borrowedCount}</h3>
                                    </div>
                                    <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-[#8A2432] group-hover:text-white transition-all">
                                        <BookOpen className="w-6 h-6" />
                                    </div>
                                </div>

                                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between group hover:border-yellow-500 transition-colors">
                                    <div>
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Due Soon</p>
                                        <h3 className="text-3xl font-bold text-gray-900">{data.stats.dueSoonCount}</h3>
                                    </div>
                                    <div className="w-12 h-12 rounded-xl bg-yellow-50 text-yellow-600 flex items-center justify-center">
                                        <AlertCircle className="w-6 h-6" />
                                    </div>
                                </div>

                                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between group hover:border-purple-500 transition-colors">
                                    <div>
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Total Readings</p>
                                        <h3 className="text-3xl font-bold text-gray-900">{data.stats.totalReadings || 0}</h3>
                                    </div>
                                    <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                                        <TrendingUp className="w-6 h-6" />
                                    </div>
                                </div>
                            </div>

                            {/* Active Loans */}
                            <div>
                                <div className="flex items-center justify-between mb-5">
                                    <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                        <span className="w-1.5 h-6 bg-[#8A2432] rounded-full"></span> Active Loans
                                    </h3>
                                    {data.activeLoans.length > 0 && <button onClick={() => setActiveTab('loans')} className="text-xs font-bold text-[#8A2432] hover:underline">View All</button>}
                                </div>
                                {data.activeLoans.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {data.activeLoans.map((loan) => (
                                            <div key={loan.id} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all flex gap-4">
                                                <div className="relative w-20 h-28 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0 shadow-sm">
                                                    <Image src={loan.book.cover || '/placeholder.jpg'} alt={loan.book.title} fill className="object-cover" />
                                                </div>
                                                <div className="flex-1 flex flex-col justify-between py-1">
                                                    <div>
                                                        <h4 className="font-bold text-gray-900 line-clamp-1">{loan.book.title}</h4>
                                                        <p className="text-xs text-gray-500">{loan.book.author}</p>
                                                    </div>
                                                    <div className="flex items-center gap-2 mt-2">
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-orange-50 text-orange-700 text-[10px] font-bold uppercase tracking-wide border border-orange-100">
                                                            <Clock className="w-3 h-3" /> Due: {new Date(loan.dueDate).toLocaleDateString()}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <EmptyState icon={BookOpen} title="No books borrowed" desc="You don't have any active loans. Explore the catalog to find your next read." />
                                )}
                            </div>

                            {/* --- RECOMMENDED BOOKS (MỚI) --- */}
                            <div>
                                <div className="flex items-center justify-between mb-5">
                                    <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                        <span className="w-1.5 h-6 bg-[#8A2432] rounded-full"></span> 
                                        {data.recommendReason || "Recommended For You"}
                                    </h3>
                                    {/* <button className="text-xs font-bold text-purple-600 hover:underline">See More</button> */}
                                </div>
                                {data.recommended && data.recommended.length > 0 ? (
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                                        {data.recommended.map(book => (
                                            <BookCard
                                                key={book.id}
                                                book={book}
                                                badge="Pick"
                                                badgeColor="bg-purple-600/90"
                                                onClick={() => openBookDetail(book)}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <EmptyState icon={ThumbsUp} title="No recommendations yet" desc="Start borrowing books to get personalized suggestions!" />
                                )}
                            </div>

                            {/* New Arrivals */}
                            <div>
                                <div className="flex items-center justify-between mb-5">
                                    <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                        <span className="w-1.5 h-6 bg-[#8A2432] rounded-full"></span> New Arrivals
                                    </h3>
                                    <button className="text-xs font-bold text-[#8A2432] hover:underline">View All</button>
                                </div>
                                {data.newArrivals.length > 0 ? (
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                                        {data.newArrivals.map(book => (
                                            <BookCard
                                                key={book.id}
                                                book={book}
                                                badge="New"
                                                onClick={() => openBookDetail(book)}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <EmptyState icon={Inbox} title="Catalog updating" desc="New books are being added to the system." />
                                )}
                            </div>
                        </div>
                    )}

                    {/* ... (Các tab khác giữ nguyên) ... */}
                    {activeTab === 'catalog' && (
                        <div className="animate-fade-in">
                            <CatalogTab onBorrowSuccess={() => {
                                const reloadData = async () => {
                                    try {
                                        const res = await fetch('/api/student/dashboard');
                                        const result = await res.json();
                                        setData(result);
                                    } catch (e) { console.error(e); }
                                };
                                reloadData();
                            }} />
                        </div>
                    )}

                    {activeTab === 'loans' && <div className="animate-fade-in"><MyBookshelfTab /></div>}
                    {activeTab === 'history' && <HistoryTab />}
                    {activeTab === 'profile' && <SettingsTab user={data.user} />}
                    <AIChatWidget />

                </div>
            </div>

            {/* ... (Modals giữ nguyên) ... */}
            {selectedReport && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                        <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-[#8A2432] text-white">
                            <h3 className="font-bold flex items-center gap-2"><CheckCircle className="w-5 h-5" /> Issue Resolved</h3>
                            <button onClick={() => setSelectedReport(null)} className="text-white/80 hover:text-white"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="text-xs font-bold text-gray-400 uppercase">Book Title</label>
                                <p className="font-bold text-gray-800 text-lg">{selectedReport.book_title}</p>
                            </div>
                            <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                                <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Your Report</label>
                                <p className="text-sm text-gray-600 italic">"{selectedReport.reason}"</p>
                            </div>
                            <div className="bg-green-50 p-4 rounded-lg border border-green-100">
                                <label className="text-xs font-bold text-green-700 uppercase mb-1 flex items-center gap-1">
                                    <MessageSquare className="w-3 h-3" /> Admin Response
                                </label>
                                <p className="text-sm text-gray-800 font-medium">
                                    {selectedReport.admin_response || "No response provided."}
                                </p>
                            </div>
                        </div>
                        <div className="p-4 border-t border-gray-100 flex justify-end">
                            <button onClick={() => setSelectedReport(null)} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-bold transition-colors">
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {viewingBook && (
                <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]">
                        <div className="md:w-2/5 bg-gray-100 relative h-64 md:h-auto min-h-[300px]">
                            {viewingBook.cover ? (
                                <Image src={viewingBook.cover} alt={viewingBook.title} fill className="object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-400"><BookOpen size={64} /></div>
                            )}
                            <button onClick={() => setViewingBook(null)} className="absolute top-4 left-4 md:hidden bg-white/80 p-2 rounded-full text-gray-800"><X size={20} /></button>
                        </div>
                        <div className="md:w-3/5 p-6 md:p-8 flex flex-col overflow-y-auto">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <span className="inline-block px-3 py-1 rounded-full bg-gray-100 text-gray-600 text-xs font-bold uppercase tracking-wider mb-2">
                                        {viewingBook.category}
                                    </span>
                                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">{viewingBook.title}</h2>
                                    <p className="text-gray-500 font-medium mt-1">{viewingBook.author}</p>
                                </div>
                                <button onClick={() => setViewingBook(null)} className="hidden md:block text-gray-400 hover:text-gray-600">
                                    <X className="w-6 h-6" />
                                </button>
                            </div>
                            <div className="prose prose-sm text-gray-600 mb-6">
                                <p>
                                    {viewingBook.description
                                        ? viewingBook.description
                                        : "This is one of our latest arrivals. Be among the first to read it!"}
                                </p>
                            </div>
                            <div className="border-t border-gray-100 my-4"></div>
                            <div className="space-y-4 mb-6">
                                <h3 className="font-bold text-gray-900 flex items-center gap-2">
                                    <Calendar className="w-4 h-4 text-[#8A2432]" /> Borrowing Period
                                </h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 mb-1">Start Date</label>
                                        <input readOnly
                                            type="date"
                                            value={borrowStart}
                                            onChange={(e) => setBorrowStart(e.target.value)}
                                            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#8A2432]"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 mb-1">Due Date</label>
                                        <input
                                            type="date"
                                            value={borrowEnd}
                                            onChange={(e) => setBorrowEnd(e.target.value)}
                                            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#8A2432]"
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="mt-auto flex items-center justify-between pt-4 border-t border-gray-100 gap-3">
                                <div className="flex items-center gap-2">
                                    <span className="relative flex h-2.5 w-2.5">
                                        {viewingBook.availableCopies > 0 && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>}
                                        <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${viewingBook.availableCopies > 0 ? 'bg-green-500' : 'bg-red-500'}`}></span>
                                    </span>
                                    <span className={`text-xs font-bold uppercase tracking-wide ${viewingBook.availableCopies > 0 ? 'text-green-700' : 'text-red-600'}`}>
                                        {viewingBook.availableCopies > 0 ? 'Available' : 'Out of Stock'}
                                    </span>
                                </div>
                                <div className="flex gap-3">
                                    <button onClick={() => setViewingBook(null)} className="px-6 py-3 rounded-xl font-bold text-sm border border-gray-200 text-gray-600 hover:bg-gray-50">
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleQuickBorrow}
                                        disabled={isBorrowingBook || viewingBook.availableCopies <= 0}
                                        className={`px-8 py-3 rounded-xl font-bold text-sm shadow-lg flex items-center gap-2 disabled:opacity-50 
                                            ${viewingBook.availableCopies > 0 ? 'bg-[#8A2432] text-white hover:bg-[#701a26]' : 'bg-gray-300 text-gray-600 cursor-not-allowed'}`}
                                    >
                                        {isBorrowingBook ? <Loader2 className="w-4 h-4 animate-spin" /> : <Clock className="w-4 h-4" />}
                                        {viewingBook.availableCopies > 0 ? 'Confirm Borrow' : 'Unavailable'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {loadingReport && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/30 backdrop-blur-sm">
                    <Loader2 className="w-8 h-8 text-white animate-spin" />
                </div>
            )}

        </div>
    );
}