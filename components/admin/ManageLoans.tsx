"use client";

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Loader2, Search, Clock, CornerDownLeft, Filter, CheckCircle2, AlertCircle, Hourglass, Trash2, Calendar } from 'lucide-react';

// --- INTERFACES ---
interface Loan {
  id: string;
  student_name: string;
  email: string;
  book_title: string;
  cover: string;
  borrow_date: string;
  due_date: string;
  status: string;
}

interface Reservation {
  id: string;
  student_name: string;
  email: string;
  book_title: string;
  cover: string;
  reserved_at: string;
  status: string;
  position: number;
}

export default function ManageLoans() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  
  // State tìm kiếm & lọc
  const [searchTerm, setSearchTerm] = useState('');
  // Thêm trạng thái 'RESERVED' vào bộ lọc
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'ACTIVE' | 'OVERDUE' | 'RETURNED' | 'RESERVED'>('ALL');

  const [fineRate, setFineRate] = useState(5); 

  // --- FETCH DỮ LIỆU ---
  useEffect(() => {
    const initData = async () => {
        setLoading(true);
        try {
            // 1. Lấy danh sách Mượn (Loans)
            const loansRes = await fetch('/api/admin/loans');
            const loansData = await loansRes.json();
            if (Array.isArray(loansData)) setLoans(loansData);

            // 2. Lấy danh sách Đặt trước (Reservations)
            // ⚠️ Lưu ý: Bạn cần tạo API này hoặc dùng chung API loans nhưng filter
            const resRes = await fetch('/api/admin/reservations'); 
            const resData = await resRes.json();
            if (Array.isArray(resData)) setReservations(resData);

            // 3. Lấy cài đặt
            const settingsRes = await fetch('/api/admin/settings');
            const settingsData = await settingsRes.json();
            if (settingsData.finePerDay) setFineRate(settingsData.finePerDay);

        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };
    initData();
  }, []);

  // --- ACTIONS ---
  const calculateFine = (dueDate: string, status: string) => {
    if (status === 'RETURNED') return 0;
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    if (now <= due) return 0;
    const diffTime = now.getTime() - due.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)); 
    return diffDays * fineRate; 
  };

  const handleReturnBook = async (id: string, fine: number) => {
    const confirmMsg = fine > 0 ? `Collect a fine of $${fine}?` : "Confirm book return?";
    if (!confirm(confirmMsg)) return;
    
    setProcessingId(id);
    try {
      const res = await fetch('/api/admin/loans/return', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loanId: id })
      });
      if (res.ok) {
        setLoans(prev => prev.map(l => l.id === id ? { ...l, status: 'RETURNED' } : l));
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Could not mark this loan as returned.");
      }
    } catch (error) { alert("Error"); } 
    finally { setProcessingId(null); }
  };

  const handleCancelReservation = async (id: string) => {
      if(!confirm("Cancel this reservation?")) return;
      setProcessingId(id);
      try {
          const res = await fetch('/api/admin/reservations/cancel', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ reservationId: id })
          });
          if(res.ok) {
              setReservations(prev => prev.filter(r => r.id !== id));
          } else {
              const data = await res.json().catch(() => ({}));
              alert(data.error || "Could not cancel this reservation.");
          }
      } catch(e) { alert("Error"); }
      finally { setProcessingId(null); }
  }

  // --- FILTER LOGIC ---
  // Lọc Loans
  const filteredLoans = loans.filter(l => {
        const matchesSearch = l.student_name.toLowerCase().includes(searchTerm.toLowerCase()) || l.book_title.toLowerCase().includes(searchTerm.toLowerCase());
        if (filterStatus === 'ALL') return matchesSearch;
        if (filterStatus === 'RETURNED') return matchesSearch && l.status === 'RETURNED';
        const isOverdue = new Date().setHours(0, 0, 0, 0) > new Date(l.due_date).setHours(0, 0, 0, 0) && l.status === 'BORROWED';
        if (filterStatus === 'OVERDUE') return matchesSearch && isOverdue;
        if (filterStatus === 'ACTIVE') return matchesSearch && l.status === 'BORROWED' && !isOverdue;
        return false;
    }).sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime());

  // Lọc Reservations
  const filteredReservations = reservations.filter(r => 
      (r.student_name.toLowerCase().includes(searchTerm.toLowerCase()) || r.book_title.toLowerCase().includes(searchTerm.toLowerCase())) &&
      r.status === 'RESERVED'
  ).sort((a, b) => a.position - b.position); // Sắp xếp theo thứ tự hàng đợi

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#8A2432]"/></div>;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
            <h2 className="text-2xl font-bold text-gray-800">Circulation Management</h2>
            <p className="text-gray-500 text-sm mt-1">Current Fine Rate: <span className="font-bold text-[#8A2432]">${fineRate}/day</span></p>
        </div>
        <div className="relative w-full md:w-80">
            <input type="text" placeholder="Search..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:border-[#8A2432] outline-none text-sm"/>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4"/>
        </div>
      </div>

      {/* --- TABS --- */}
      <div className="flex gap-2 border-b border-gray-200 pb-1 overflow-x-auto">
         {[
            { id: 'ALL', label: 'All History', icon: null },
            { id: 'ACTIVE', label: 'Active Loans', icon: CheckCircle2 },
            { id: 'OVERDUE', label: 'Overdue', icon: AlertCircle },
            { id: 'RETURNED', label: 'Returned', icon: Clock },
            // TAB MỚI: RESERVATIONS
            { id: 'RESERVED', label: 'Reservations', icon: Hourglass } 
         ].map((tab) => (
             <button
                key={tab.id}
                onClick={() => setFilterStatus(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-t-lg border-b-2 transition-all whitespace-nowrap ${
                    filterStatus === tab.id ? 'border-[#8A2432] text-[#8A2432] bg-red-50/50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
             >
                {tab.icon && <tab.icon className="w-4 h-4"/>} {tab.label}
             </button>
         ))}
      </div>

      {/* --- MAIN TABLE AREA --- */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        
        {/* CASE 1: HIỂN THỊ BẢNG RESERVATIONS */}
        {filterStatus === 'RESERVED' ? (
            <table className="w-full text-left border-collapse">
                <thead>
                    <tr className="bg-orange-50 text-orange-800 text-xs uppercase tracking-wider border-b border-orange-100">
                        <th className="p-4 font-bold">Reserved Book</th>
                        <th className="p-4 font-bold">Student</th>
                        <th className="p-4 font-bold">Queue Position</th>
                        <th className="p-4 font-bold">Request Date</th>
                        <th className="p-4 font-bold text-right">Action</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                    {filteredReservations.length > 0 ? filteredReservations.map(res => (
                        <tr key={res.id} className="hover:bg-gray-50">
                            <td className="p-4 flex items-center gap-3">
                                <div className="w-10 h-14 bg-gray-200 rounded overflow-hidden relative border"><Image src={res.cover} alt="c" fill className="object-cover"/></div>
                                <span className="font-bold text-gray-900 text-sm">{res.book_title}</span>
                            </td>
                            <td className="p-4">
                                <p className="text-sm font-bold text-gray-800">{res.student_name}</p>
                                <p className="text-xs text-gray-500">{res.email}</p>
                            </td>
                            <td className="p-4">
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-bold">
                                    <Hourglass className="w-3 h-3"/> Position #{res.position}
                                </span>
                            </td>
                            <td className="p-4 text-sm text-gray-600">
                                {new Date(res.reserved_at).toLocaleDateString()}
                            </td>
                            <td className="p-4 text-right">
                                <button onClick={() => handleCancelReservation(res.id)} disabled={processingId === res.id} className="p-2 text-red-600 hover:bg-red-50 rounded-lg" title="Cancel Reservation">
                                    {processingId === res.id ? <Loader2 className="w-4 h-4 animate-spin"/> : <Trash2 className="w-4 h-4"/>}
                                </button>
                            </td>
                        </tr>
                    )) : (
                        <tr><td colSpan={5} className="p-10 text-center text-gray-500">No active reservations found.</td></tr>
                    )}
                </tbody>
            </table>

        ) : (
            /* CASE 2: HIỂN THỊ BẢNG LOANS (Mặc định) */
            <table className="w-full text-left border-collapse">
                <thead>
                    <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider border-b border-gray-100">
                        <th className="p-4 font-bold">Book Info</th>
                        <th className="p-4 font-bold">Student Borrowed</th>
                        <th className="p-4 font-bold">Due Date</th>
                        <th className="p-4 font-bold text-center">Fine</th>
                        <th className="p-4 font-bold text-right">Action</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                    {filteredLoans.length > 0 ? filteredLoans.map((loan) => {
                        const isOverdue = new Date().setHours(0, 0, 0, 0) > new Date(loan.due_date).setHours(0, 0, 0, 0) && loan.status === 'BORROWED';
                        const fineAmount = calculateFine(loan.due_date, loan.status);
                        return (
                            <tr key={loan.id} className={`transition-colors ${loan.status === 'RETURNED' ? 'bg-gray-50/30' : 'hover:bg-gray-50'}`}>
                                <td className="p-4 flex items-center gap-3">
                                    <div className="w-10 h-14 bg-gray-200 rounded overflow-hidden relative border"><Image src={loan.cover} alt="c" fill className="object-cover"/></div>
                                    <span className="font-bold text-gray-900 text-sm line-clamp-2 max-w-[180px]">{loan.book_title}</span>
                                </td>
                                <td className="p-4">
                                    <div className="flex flex-col">
                                        <span className="text-sm font-bold text-gray-800">{loan.student_name}</span>
                                        <span className="text-xs text-gray-500">{loan.email}</span>
                                        <span className="text-[10px] text-gray-400 mt-0.5">Borrowed: {new Date(loan.borrow_date).toLocaleDateString()}</span>
                                    </div>
                                </td>
                                <td className="p-4">
                                    <div className="flex flex-col gap-1">
                                        <span className={`inline-flex items-center gap-1 text-xs font-bold ${isOverdue ? 'text-red-600' : 'text-gray-600'}`}>
                                            <Clock className="w-3 h-3"/> {new Date(loan.due_date).toLocaleDateString()}
                                        </span>
                                        {loan.status === 'RETURNED' ? (
                                            <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full w-fit flex items-center gap-1"><CheckCircle2 className="w-3 h-3"/> Returned</span>
                                        ) : isOverdue ? (
                                            <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full w-fit animate-pulse flex items-center gap-1"><AlertCircle className="w-3 h-3"/> Overdue</span>
                                        ) : (
                                            <span className="text-[10px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full w-fit">Active</span>
                                        )}
                                    </div>
                                </td>
                                <td className="p-4 text-center">
                                    {fineAmount > 0 ? (
                                        <div className="inline-flex items-center gap-1 px-3 py-1 bg-red-50 border border-red-100 rounded-lg"><span className="text-sm font-bold text-red-700">${fineAmount}</span></div>
                                    ) : <span className="text-gray-300 text-xs">-</span>}
                                </td>
                                <td className="p-4 text-right">
                                    {loan.status === 'BORROWED' && (
                                        <button onClick={() => handleReturnBook(loan.id, fineAmount)} disabled={processingId === loan.id} className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-sm ${fineAmount > 0 ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-[#8A2432] hover:bg-[#6d1c27] text-white'}`}>
                                            {processingId === loan.id ? <Loader2 className="w-3 h-3 animate-spin"/> : <CornerDownLeft className="w-3 h-3"/>} {fineAmount > 0 ? 'Collect' : 'Return'}
                                        </button>
                                    )}
                                </td>
                            </tr>
                        );
                    }) : (
                        <tr><td colSpan={5} className="p-10 text-center text-gray-500">No records found.</td></tr>
                    )}
                </tbody>
            </table>
        )}
      </div>
    </div>
  );
}