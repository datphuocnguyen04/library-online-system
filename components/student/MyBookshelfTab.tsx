"use client";

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Clock, Loader2, RotateCcw, AlertCircle, BookOpen, CheckCircle, Calendar, MessageSquare, X, Send } from 'lucide-react';

interface Book {
  title: string;
  author: string;
  category: string;
  cover: string;
}

interface Loan {
  id: string;
  borrowDate: string;
  dueDate: string;
  status: string;
  book: Book;
}

export default function MyBookshelfTab() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  
  // State quản lý Modal
  const [activeModal, setActiveModal] = useState<'renew' | 'report' | null>(null);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  
  // State dữ liệu Form
  const [newDueDate, setNewDueDate] = useState('');
  const [reportReason, setReportReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch dữ liệu
  const fetchLoans = async () => {
    try {
      const res = await fetch('/api/student/loans');
      const data = await res.json();
      setLoans(data);
    } catch (error) {
      console.error("Error fetching loans:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLoans();
  }, []);

  // --- ACTIONS HANDLERS ---

  const openRenewModal = (loan: Loan) => {
    setSelectedLoan(loan);
    // Mặc định gợi ý ngày trả cũ + 7 ngày
    const suggestDate = new Date(new Date(loan.dueDate).getTime() + 7 * 24 * 60 * 60 * 1000);
    setNewDueDate(suggestDate.toISOString().split('T')[0]);
    setActiveModal('renew');
  };

  const openReportModal = (loan: Loan) => {
    setSelectedLoan(loan);
    setReportReason('');
    setActiveModal('report');
  };

  const closeModal = () => {
    setActiveModal(null);
    setSelectedLoan(null);
    setIsSubmitting(false);
  };

  // --- SUBMIT LOGIC ---

  const submitRenew = async () => {
    if (!selectedLoan || !newDueDate) return;
    setIsSubmitting(true);
    
    try {
        const res = await fetch('/api/books/renew', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                loanId: selectedLoan.id,
                newDueDate: newDueDate // Gửi ngày mới lên server
            })
        });
        const result = await res.json();
        
        if (res.ok) {
            alert("Renew success: " + result.message);
            fetchLoans();
            closeModal();
        } else {
            alert(result.error);
        }
    } catch (error) {
        alert("Server connection error");
    } finally {
        setIsSubmitting(false);
    }
  };

  const submitReport = async () => {
    if (!selectedLoan || !reportReason.trim()) return;
    setIsSubmitting(true);

    try {
        const res = await fetch('/api/student/reports', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                loanId: selectedLoan.id,
                reason: reportReason 
            })
        });
        
        if (res.ok) {
            alert("Report submitted successfully. The librarian will contact you.");
            closeModal();
        } else {
            alert("Failed to submit report.");
        }
    } catch (error) {
        alert("Server error");
    } finally {
        setIsSubmitting(false);
    }
  };

  // Helper tính ngày
  const getDaysLeft = (dueDate: string) => {
    const diff = new Date(dueDate).getTime() - new Date().getTime();
    return Math.ceil(diff / (1000 * 3600 * 24));
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 text-[#8A2432] animate-spin"/></div>;

  return (
    <div className="space-y-6 animate-fade-in relative">
      
      <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">My Bookshelf</h2>
          <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
              {loans.length} Items Borrowed
          </span>
      </div>

      {loans.length > 0 ? (
        <div className="grid grid-cols-1 gap-4">
            {loans.map((loan) => {
                const daysLeft = getDaysLeft(loan.dueDate);
                const isOverdue = daysLeft < 0;
                const isDueSoon = daysLeft >= 0 && daysLeft <= 3;

                return (
                    <div key={loan.id} className={`bg-white p-5 rounded-xl border shadow-sm flex flex-col md:flex-row gap-6 transition-all hover:shadow-md ${isOverdue ? 'border-red-200 bg-red-50/30' : 'border-gray-100'}`}>
                        {/* Book Cover */}
                        <div className="relative w-24 h-36 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0 shadow-sm mx-auto md:mx-0">
                            <Image src={loan.book.cover} alt={loan.book.title} fill className="object-cover"/>
                        </div>

                        {/* Info */}
                        <div className="flex-1 flex flex-col justify-between text-center md:text-left">
                            <div>
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-2">
                                    <span className="text-[10px] font-bold text-[#8A2432] uppercase tracking-wider bg-red-50 px-2 py-1 rounded w-fit mx-auto md:mx-0">
                                        {loan.book.category}
                                    </span>
                                    {isOverdue ? (
                                        <span className="flex items-center gap-1 text-red-600 text-xs font-bold bg-red-100 px-2 py-1 rounded justify-center md:justify-start">
                                            <AlertCircle className="w-3 h-3"/> Overdue by {Math.abs(daysLeft)} days
                                        </span>
                                    ) : isDueSoon ? (
                                        <span className="flex items-center gap-1 text-orange-600 text-xs font-bold bg-orange-100 px-2 py-1 rounded justify-center md:justify-start">
                                            <Clock className="w-3 h-3"/> Due in {daysLeft} days
                                        </span>
                                    ) : (
                                        <span className="flex items-center gap-1 text-green-600 text-xs font-bold bg-green-100 px-2 py-1 rounded justify-center md:justify-start">
                                            <CheckCircle className="w-3 h-3"/> On Time
                                        </span>
                                    )}
                                </div>
                                <h3 className="text-lg font-bold text-gray-900">{loan.book.title}</h3>
                                <p className="text-gray-500 text-sm mb-4">{loan.book.author}</p>
                            </div>

                            <div className="grid grid-cols-2 gap-4 text-xs text-gray-500 border-t border-gray-100 pt-3">
                                <div>
                                    <p className="uppercase font-bold text-gray-400 mb-1">Borrowed On</p>
                                    <div className="flex items-center justify-center md:justify-start gap-1 font-medium text-gray-700">
                                        <Calendar className="w-3 h-3"/> {new Date(loan.borrowDate).toLocaleDateString()}
                                    </div>
                                </div>
                                <div>
                                    <p className="uppercase font-bold text-gray-400 mb-1">Due Date</p>
                                    <div className={`flex items-center justify-center md:justify-start gap-1 font-medium ${isOverdue ? 'text-red-600' : 'text-gray-700'}`}>
                                        <Clock className="w-3 h-3"/> {new Date(loan.dueDate).toLocaleDateString()}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-col justify-center gap-3 border-t md:border-t-0 md:border-l border-gray-100 pt-4 md:pt-0 md:pl-6 w-full md:w-48">
                            <button 
                                onClick={() => openRenewModal(loan)}
                                className="w-full bg-[#8A2432] text-white py-2.5 rounded-lg text-sm font-bold shadow-md hover:bg-[#6d1c27] transition-all flex items-center justify-center gap-2"
                            >
                                <RotateCcw className="w-4 h-4"/> Renew Loan
                            </button>
                            <button 
                                onClick={() => openReportModal(loan)}
                                className="w-full border border-gray-200 text-gray-600 py-2.5 rounded-lg text-sm font-bold hover:bg-gray-50 transition-all flex items-center justify-center gap-2"
                            >
                                <AlertCircle className="w-4 h-4"/> Report Issue
                            </button>
                        </div>
                    </div>
                );
            })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-dashed border-gray-200">
            <div className="p-4 bg-gray-50 rounded-full mb-4"><BookOpen className="w-8 h-8 text-gray-300"/></div>
            <h3 className="text-gray-900 font-bold">Your bookshelf is empty</h3>
            <p className="text-gray-500 text-sm mt-1">You haven't borrowed any books yet.</p>
        </div>
      )}

      {/* --- MODALS --- */}
      {activeModal && selectedLoan && (
         <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
                
                {/* Header Modal */}
                <div className="flex justify-between items-center p-5 border-b border-gray-100">
                    <h3 className="text-lg font-bold text-gray-900">
                        {activeModal === 'renew' ? 'Renew Book Loan' : 'Report an Issue'}
                    </h3>
                    <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                
                {/* Body Modal */}
                <div className="p-5">
                    <div className="flex items-center gap-3 mb-4 bg-gray-50 p-3 rounded-lg">
                        <div className="relative w-10 h-14 bg-gray-200 rounded flex-shrink-0 overflow-hidden">
                             <Image src={selectedLoan.book.cover} alt="cover" fill className="object-cover"/>
                        </div>
                        <div>
                            <p className="text-sm font-bold text-gray-900 line-clamp-1">{selectedLoan.book.title}</p>
                            <p className="text-xs text-gray-500">Current Due Date: <span className="font-medium text-[#8A2432]">{new Date(selectedLoan.dueDate).toLocaleDateString()}</span></p>
                        </div>
                    </div>

                    {activeModal === 'renew' ? (
                        <div className="space-y-3">
                            <label className="block text-xs font-bold text-gray-600">Select New Due Date</label>
                            <input 
                                type="date" 
                                value={newDueDate}
                                min={new Date().toISOString().split('T')[0]} // Không được chọn ngày quá khứ
                                onChange={(e) => setNewDueDate(e.target.value)}
                                className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:border-[#8A2432] focus:ring-1 focus:ring-[#8A2432] outline-none text-sm"
                            />
                            <p className="text-[10px] text-gray-400 italic">Note: Max renewal period is usually 14 days.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <label className="block text-xs font-bold text-gray-600">Describe the issue</label>
                            <textarea 
                                value={reportReason}
                                onChange={(e) => setReportReason(e.target.value)}
                                placeholder="E.g., Book is damaged, pages missing, lost book..."
                                className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:border-[#8A2432] focus:ring-1 focus:ring-[#8A2432] outline-none text-sm min-h-[100px]"
                            />
                        </div>
                    )}
                </div>

                {/* Footer Modal */}
                <div className="p-5 border-t border-gray-100 flex gap-3">
                    <button onClick={closeModal} className="flex-1 py-2.5 rounded-lg text-sm font-bold border border-gray-200 text-gray-600 hover:bg-gray-50">
                        Cancel
                    </button>
                    <button 
                        onClick={activeModal === 'renew' ? submitRenew : submitReport}
                        disabled={isSubmitting || (activeModal === 'report' && !reportReason.trim())}
                        className="flex-1 py-2.5 rounded-lg text-sm font-bold bg-[#8A2432] text-white hover:bg-[#6d1c27] flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin"/> : (activeModal === 'renew' ? <CheckCircle className="w-4 h-4"/> : <Send className="w-4 h-4"/>)}
                        {activeModal === 'renew' ? 'Confirm Renew' : 'Submit Report'}
                    </button>
                </div>
            </div>
         </div>
      )}
    </div>
  );
}