"use client";

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Loader2, Calendar, CheckCircle, Clock, AlertCircle, BookOpen, Layers, XCircle, Hourglass } from 'lucide-react';

// --- INTERFACES ---

// Interface cho Lịch sử mượn (Loans)
interface Book {
  title: string;
  author: string;
  cover: string;
}

interface HistoryItem {
  id: string;
  borrowDate: string;
  dueDate: string;
  returnDate: string | null;
  status: string;
  book: Book; // Loan API thường trả về object book lồng bên trong
}

// Interface cho Lịch sử đặt (Reservations) - Khớp với API GET mới cập nhật
interface ReservationItem {
  id: string;
  status: string; // RESERVED, CANCELLED, FULFILLED
  position: number;
  reservedAt: string;
  priorityExpiresAt?: string;
  
  // Dữ liệu sách (API trả về dạng phẳng)
  bookTitle: string;
  bookAuthor: string;
  bookCover: string;
  
  // Ngày đặt
  startDate?: string;
  endDate?: string;
}

export default function HistoryTab() {
  const [activeSubTab, setActiveSubTab] = useState<'loans' | 'reservations'>('loans');
  
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [reservations, setReservations] = useState<ReservationItem[]>([]);
  
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // 1. Fetch Loan History
        const resHistory = await fetch('/api/student/history');
        const historyData = await resHistory.json();
        setHistory(Array.isArray(historyData) ? historyData : []);

        // 2. Fetch Reservations
        const resReserve = await fetch('/api/books/reserve');
        const reserveData = await resReserve.json();
        setReservations(Array.isArray(reserveData) ? reserveData : []);

      } catch (error) {
        console.error("Failed to load data", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // --- SUB-COMPONENT: RENDER LOANS ---
  const renderLoans = () => {
    if (history.length === 0) return <EmptyState text="You haven't borrowed any books yet." />;

    return (
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden animate-fade-in">
        {/* Header Desktop */}
        <div className="hidden md:grid grid-cols-12 gap-4 p-4 bg-gray-50 border-b border-gray-100 text-xs font-bold text-gray-500 uppercase tracking-wider">
            <div className="col-span-5">Book Details</div>
            <div className="col-span-3">Dates</div>
            <div className="col-span-2">Status</div>
            <div className="col-span-2 text-right">Loan ID</div>
        </div>

        <div className="divide-y divide-gray-100">
            {history.map((item) => {
              const isReturned = item.status === 'RETURNED';
              const isOverdue = !isReturned && new Date(item.dueDate) < new Date(); 

              return (
                <div key={item.id} className="p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center hover:bg-gray-50 transition-colors group">
                  {/* Book Info */}
                  <div className="col-span-1 md:col-span-5 flex gap-4">
                    <div className="relative w-12 h-16 bg-gray-200 rounded overflow-hidden flex-shrink-0 border border-gray-200">
                       <Image src={item.book?.cover || '/placeholder.jpg'} alt={item.book?.title || 'Book'} fill className="object-cover"/>
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 line-clamp-1">{item.book?.title}</h4>
                      <p className="text-xs text-gray-500">{item.book?.author}</p>
                    </div>
                  </div>

                  {/* Dates */}
                  <div className="col-span-1 md:col-span-3 text-sm space-y-1">
                    <div className="flex items-center gap-2 text-gray-600">
                       <Calendar className="w-3 h-3 text-gray-400" /> 
                       <span className="text-xs">Borrowed: {new Date(item.borrowDate).toLocaleDateString()}</span>
                    </div>
                    <div className={`flex items-center gap-2 ${isReturned ? 'text-gray-400 line-through' : 'text-gray-900 font-medium'}`}>
                       <Clock className="w-3 h-3" /> 
                       <span className="text-xs">Due: {new Date(item.dueDate).toLocaleDateString()}</span>
                    </div>
                    {item.returnDate && (
                        <div className="flex items-center gap-2 text-green-600 font-medium">
                            <CheckCircle className="w-3 h-3" /> 
                            <span className="text-xs">Returned: {new Date(item.returnDate).toLocaleDateString()}</span>
                        </div>
                    )}
                  </div>

                  {/* Status */}
                  <div className="col-span-1 md:col-span-2">
                    {isReturned ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-50 text-green-700 text-xs font-bold border border-green-100">
                            <CheckCircle className="w-3 h-3" /> Returned
                        </span>
                    ) : isOverdue ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-700 text-xs font-bold border border-red-100 animate-pulse">
                            <AlertCircle className="w-3 h-3" /> Overdue
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold border border-blue-100">
                            <Clock className="w-3 h-3" /> Active
                        </span>
                    )}
                  </div>
                   <div className="col-span-1 md:col-span-2 text-right">
                      <span className="text-xs font-mono text-gray-400">#{item.id.slice(0, 8)}</span>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    );
  };

  // --- SUB-COMPONENT: RENDER RESERVATIONS ---
  const renderReservations = () => {
      if (reservations.length === 0) return <EmptyState text="You haven't reserved any books." />;

      return (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden animate-fade-in">
             {/* Header Desktop */}
            <div className="hidden md:grid grid-cols-12 gap-4 p-4 bg-gray-50 border-b border-gray-100 text-xs font-bold text-gray-500 uppercase tracking-wider">
                <div className="col-span-5">Reserved Book</div>
                <div className="col-span-3">Request Dates</div>
                <div className="col-span-2">Queue Status</div>
                <div className="col-span-2 text-right">Reserve Date</div>
            </div>

            <div className="divide-y divide-gray-100">
                {reservations.map((item) => {
                    const isCompleted = item.status === 'FULFILLED' || item.status === 'CANCELLED';
                    const title = item.bookTitle || 'Unknown Title';
                    const cover = item.bookCover || '/placeholder.jpg';
                    const author = item.bookAuthor || 'Library Collection';
                    
                    // Format Date Helper
                    const formatDate = (d?: string) => d ? new Date(d).toLocaleDateString() : 'N/A';

                    return (
                        <div key={item.id} className="p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center hover:bg-gray-50 transition-colors">
                            {/* Book Info */}
                            <div className="col-span-1 md:col-span-5 flex gap-4">
                                <div className="relative w-12 h-16 bg-gray-200 rounded overflow-hidden flex-shrink-0 opacity-80 border border-gray-200">
                                    <Image src={cover} alt={title} fill className="object-cover"/>
                                </div>
                                <div>
                                    <h4 className="font-bold text-gray-900 line-clamp-1">{title}</h4>
                                    <p className="text-xs text-gray-500">{author}</p>
                                </div>
                            </div>

                             {/* Dates Requested */}
                             <div className="col-span-1 md:col-span-3 text-sm space-y-1">
                                {item.startDate ? (
                                    <>
                                        <div className="flex items-center gap-2 text-gray-600">
                                            <span className="text-[10px] font-bold text-gray-400 w-8">FROM</span>
                                            <span className="text-xs font-medium">{formatDate(item.startDate)}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-gray-600">
                                            <span className="text-[10px] font-bold text-gray-400 w-8">TO</span>
                                            <span className="text-xs font-medium">{formatDate(item.endDate)}</span>
                                        </div>
                                    </>
                                ) : (
                                    <span className="text-xs text-gray-400 italic">No specific dates</span>
                                )}
                            </div>

                            {/* Status */}
                            <div className="col-span-1 md:col-span-2">
                                {item.status === 'RESERVED' ? (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold border border-amber-100">
                                        <Hourglass className="w-3 h-3" /> Queue #{item.position}
                                    </span>
                                ) : item.status === 'CANCELLED' ? (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-100 text-gray-500 text-xs font-bold border border-gray-200">
                                        <XCircle className="w-3 h-3" /> Cancelled
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-50 text-green-700 text-xs font-bold border border-green-100">
                                        <CheckCircle className="w-3 h-3" /> Fulfilled
                                    </span>
                                )}
                            </div>
                            
                            {/* Reserve Date */}
                            <div className="col-span-1 md:col-span-2 text-right">
                                <span className="text-xs text-gray-500">{new Date(item.reservedAt).toLocaleDateString()}</span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
      );
  };

  const EmptyState = ({ text }: { text: string }) => (
    <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-dashed border-gray-200 animate-fade-in">
        <div className="p-4 bg-gray-50 rounded-full mb-4"><BookOpen className="w-8 h-8 text-gray-300"/></div>
        <h3 className="text-gray-900 font-bold">No records found</h3>
        <p className="text-gray-500 text-sm mt-1">{text}</p>
    </div>
  );

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 text-[#8A2432] animate-spin"/></div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
         <h2 className="text-2xl font-bold text-gray-900">Your History</h2>
         
         {/* Sub-Tabs Switcher */}
         <div className="flex bg-white p-1 rounded-xl border border-gray-200 shadow-sm self-start md:self-auto">
             <button 
                onClick={() => setActiveSubTab('loans')}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeSubTab === 'loans' ? 'bg-[#8A2432] text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
             >
                 <Layers className="w-4 h-4"/> Loan History
             </button>
             <button 
                onClick={() => setActiveSubTab('reservations')}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeSubTab === 'reservations' ? 'bg-[#8A2432] text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
             >
                 <Clock className="w-4 h-4"/> Reservations
             </button>
         </div>
      </div>

      {/* Content Area */}
      {activeSubTab === 'loans' ? renderLoans() : renderReservations()}
    </div>
  );
}