"use client";

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { Search, Loader2, BookOpen, X, CheckCircle, AlertCircle, Calendar, Clock, Camera, ScanLine, ArrowRight } from 'lucide-react';

// Define Book interface
interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  cover: string;
  description?: string;
  availableCopies: number;
}

interface UserLoan {
  id: string;
  bookId: string;
  dueDate: string;
  status: string;
}

interface UserReservation {
  id: string;
  bookId: string;
  position: number;
  status: string;
  priorityExpiresAt?: string;
  bookTitle?: string;
  hasPriority?: boolean;
  startDate?: string;
  endDate?: string;
}

export default function CatalogTab({ onBorrowSuccess }: { onBorrowSuccess?: () => void }) {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  // Search State
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Modal State
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  
  // Date State for Borrowing/Reserving
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  
  // State đặc biệt cho việc đặt trước khi hết hàng
  const [nextAvailableDate, setNextAvailableDate] = useState<string>(''); 
  const [isReserveMode, setIsReserveMode] = useState(false); // Toggle hiển thị chọn ngày đặt trước

  // Loading States
  const [isBorrowing, setIsBorrowing] = useState(false);
  const [isRenewing, setIsRenewing] = useState(false);
  const [isReserving, setIsReserving] = useState(false);
  const [toast, setToast] = useState<{ msg: string, type: 'success' | 'error' } | null>(null);

  // User Data State
  const [userLoans, setUserLoans] = useState<UserLoan[]>([]);
  const [userBookLoan, setUserBookLoan] = useState<UserLoan | null>(null);
  const [userReservations, setUserReservations] = useState<UserReservation[]>([]);
  const [userBookReservation, setUserBookReservation] = useState<UserReservation | null>(null);

  const categories = ["All", "Medical", "Technology", "Business", "Self-help", "Fiction"];

  useEffect(() => {
    setMounted(true);
    const timer = setTimeout(() => { fetchBooks(); }, 400);
    return () => clearTimeout(timer);
  }, [search, category]);

  // --- API CALLS ---
  const fetchBooks = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/books/search?q=${search}&cat=${category}`);
      const data = await res.json();
      setBooks(data);
    } catch (error) { console.error(error); } finally { setLoading(false); }
  };

  const fetchUserLoans = async () => {
    try {
      const res = await fetch('/api/student/loans');
      const data = await res.json();
      setUserLoans(data);
    } catch (error) { console.error(error); }
  };

  const fetchUserReservations = async () => {
    try {
      const res = await fetch('/api/books/reserve');
      const data = await res.json();
      
      // ⚠️ KIỂM TRA DỮ LIỆU: Chỉ set state nếu data là Array
      if (Array.isArray(data)) {
          setUserReservations(data);
      } else {
          console.warn("API reserve returned non-array:", data);
          setUserReservations([]); // Nếu lỗi hoặc object, set về mảng rỗng để tránh crash
      }
    } catch (error) {
      console.error("Error fetching user reservations:", error);
      setUserReservations([]); // Luôn fallback về mảng rỗng khi catch lỗi
    }
  };
  
  const fetchNextAvailability = async (bookId: string) => {
      try {
          // Gọi API thật chúng ta vừa tạo ở Bước 1
          const res = await fetch(`/api/books/check-availability?bookId=${bookId}`);
          const data = await res.json();
          
          if (data.nextAvailableDate) {
              return data.nextAvailableDate;
          }
          
          // Fallback nếu lỗi: Trả về ngày mai
          const tomorrow = new Date();
          tomorrow.setDate(tomorrow.getDate() + 1);
          return tomorrow.toISOString().split('T')[0];

      } catch (error) {
          console.error("Error fetching availability:", error);
          return new Date().toISOString().split('T')[0];
      }
  };

  useEffect(() => {
    fetchUserLoans();
    fetchUserReservations();
  }, []);

  // --- HANDLERS ---
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setToast({ msg: "Image too large", type: 'error' });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = async () => analyzeImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const analyzeImage = async (base64: string) => {
    setIsAnalyzing(true);
    try {
      const res = await fetch('/api/ai/image-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64 })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSearch(data.result);
      setToast({ msg: "Book identified!", type: 'success' });
    } catch (error) { setToast({ msg: "AI Search failed", type: 'error' }); } 
    finally { setIsAnalyzing(false); setTimeout(() => setToast(null), 3000); }
  };

  // --- OPEN MODAL LOGIC ---
  const openBookDetails = async (book: Book) => {
    setSelectedBook(book);
    setIsReserveMode(false); // Reset mode

    const userLoan = userLoans.find(loan => loan.bookId === book.id && loan.status === 'BORROWED');
    setUserBookLoan(userLoan || null);

    const userReservation = userReservations?.find(res => res.bookId === book.id && res.status === 'RESERVED');
    setUserBookReservation(userReservation || null);

    // Setup dates
    const today = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 7);

    if (userLoan) {
      // Nếu đang mượn -> Setup renew date
      const currentDueDate = new Date(userLoan.dueDate);
      const renewDate = new Date(currentDueDate);
      renewDate.setDate(renewDate.getDate() + 7);
      setNewDueDate(renewDate.toISOString().split('T')[0]);
    } else {
      // Mặc định cho Borrow
      setStartDate(today.toISOString().split('T')[0]);
      setEndDate(nextWeek.toISOString().split('T')[0]);
    }

    // Nếu sách hết hàng -> Tìm ngày trả sớm nhất để setup cho Reservation
    if (book.availableCopies === 0) {
        const nextDateStr = await fetchNextAvailability(book.id);
        setNextAvailableDate(nextDateStr);
        
        // Nếu sách hết hàng, ngày bắt đầu đặt trước phải là ngày trả + 1
        const availableDate = new Date(nextDateStr);
        availableDate.setDate(availableDate.getDate() + 1);
        
        // Cập nhật state ngày để hiển thị trong form Reserve nếu user bấm Reserve
        // Nhưng chưa set ngay vào startDate chính, chỉ lưu vào biến tạm hoặc logic UI
    }
  };

  const closeBookDetails = () => {
    setSelectedBook(null);
    setUserBookLoan(null);
    setUserBookReservation(null);
    setIsBorrowing(false);
    setIsRenewing(false);
    setIsReserving(false);
    setIsReserveMode(false);
  };

  // --- ACTION BUTTON HANDLERS ---
  
  // 1. Chuyển sang chế độ chọn ngày đặt trước
  const initReservation = () => {
      setIsReserveMode(true);
      
      let minStartStr = new Date().toISOString().split('T')[0];

      // LOGIC QUAN TRỌNG: Nếu hết hàng, ngày bắt đầu phải sau ngày trả 1 ngày
      if (selectedBook && selectedBook.availableCopies === 0 && nextAvailableDate) {
          const nextAvail = new Date(nextAvailableDate);
          nextAvail.setDate(nextAvail.getDate() + 1); // +1 ngày
          minStartStr = nextAvail.toISOString().split('T')[0];
      }

      setStartDate(minStartStr);
      
      // Mặc định mượn 7 ngày từ ngày bắt đầu
      const defaultEnd = new Date(minStartStr);
      defaultEnd.setDate(defaultEnd.getDate() + 7);
      setEndDate(defaultEnd.toISOString().split('T')[0]);
  };

  const handleBorrow = async () => {
    if (!selectedBook) return;
    setIsBorrowing(true);
    try {
      const res = await fetch('/api/books/borrow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookId: selectedBook.id, borrowDate: startDate, dueDate: endDate }),
       
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      
      setToast({ msg: `Borrowed: ${selectedBook.title}`, type: 'success' });
      fetchBooks(); fetchUserLoans(); fetchUserReservations();
      if (onBorrowSuccess) onBorrowSuccess();
      closeBookDetails();
    } catch (e: any) { setToast({ msg: e.message, type: 'error' }); } 
    finally { setIsBorrowing(false); setTimeout(() => setToast(null), 3000); }
  };

  const handleRenew = async () => {
    if (!userBookLoan) return;
    setIsRenewing(true);
    try {
      const res = await fetch('/api/books/renew', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loanId: userBookLoan.id, newDueDate: newDueDate }),

      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);

      setToast({ msg: `Renewed: ${selectedBook?.title}`, type: 'success' });
      fetchUserLoans();
      if (onBorrowSuccess) onBorrowSuccess();
      closeBookDetails();
    } catch (e: any) { setToast({ msg: e.message, type: 'error' }); }
    finally { setIsRenewing(false); setTimeout(() => setToast(null), 3000); }
  };

  const handleReserveConfirm = async () => {
    if (!selectedBook) return;
    setIsReserving(true);
    try {
      const res = await fetch('/api/books/reserve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Gửi thêm startDate và endDate để backend lock lịch
        body: JSON.stringify({ 
            bookId: selectedBook.id,
            startDate: startDate,
            endDate: endDate
        })
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);

      setToast({ msg: `Reserved #${result.data.position}. Start: ${startDate}`, type: 'success' });
      fetchUserReservations();
      if (onBorrowSuccess) onBorrowSuccess();
      setTimeout(() => closeBookDetails(), 500);
    } catch (e: any) { setToast({ msg: e.message, type: 'error' }); }
    finally { setIsReserving(false); setTimeout(() => setToast(null), 5000); }
  };

  // --- MODAL CONTENT ---
  const modalContent = selectedBook ? (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]">
        
        {/* Left: Image */}
        <div className="md:w-2/5 bg-gray-100 relative h-64 md:h-auto min-h-[300px]">
          {selectedBook.cover ? <Image src={selectedBook.cover} alt={selectedBook.title} fill className="object-cover" /> : <BookOpen size={64} className="text-gray-300 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"/>}
          <button onClick={closeBookDetails} className="absolute top-4 left-4 md:hidden bg-white/80 p-2 rounded-full text-gray-800"><X size={20} /></button>
        </div>

        {/* Right: Info */}
        <div className="md:w-3/5 p-6 md:p-8 flex flex-col overflow-y-auto">
          <div className="flex justify-between items-start mb-4">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-gray-100 text-gray-600 text-xs font-bold uppercase tracking-wider mb-2">{selectedBook.category}</span>
              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">{selectedBook.title}</h2>
              <p className="text-gray-500 font-medium mt-1 mb-3">{selectedBook.author}</p>
              
              <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border ${selectedBook.availableCopies > 0 ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                  {selectedBook.availableCopies > 0 ? <><CheckCircle className="w-3 h-3"/> {selectedBook.availableCopies} COPIES AVAILABLE</> : <><AlertCircle className="w-3 h-3"/> OUT OF STOCK</>}
              </div>
            </div>
            <button onClick={closeBookDetails} className="hidden md:block text-gray-400 hover:text-gray-600"><X className="w-6 h-6" /></button>
          </div>

          <div className="prose prose-sm text-gray-600 mb-6">
            <p>{selectedBook.description || "No description available."}</p>
          </div>
          <div className="border-t border-gray-100 my-4"></div>

          {/* --- LOGIC HIỂN THỊ FORM --- */}
          {userBookLoan ? (
            /* CASE 1: ĐANG MƯỢN SÁCH -> HIỆN FORM RENEW */
            <div className="space-y-4 mb-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-sm text-blue-800"><strong>Current Loan:</strong> Due on {new Date(userBookLoan.dueDate).toLocaleDateString()}</p>
              </div>
              <h3 className="font-bold text-gray-900 flex items-center gap-2"><Calendar className="w-4 h-4 text-[#8A2432]" /> Renew Book</h3>
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">New Due Date</label>
                <input type="date" value={newDueDate} onChange={(e) => setNewDueDate(e.target.value)} className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#8A2432]" />
              </div>
            </div>

          ) : userBookReservation ? (
            /* CASE 2: ĐÃ ĐẶT TRƯỚC -> HIỆN TRẠNG THÁI */
            <div className="space-y-4 mb-6">
              {userBookReservation.hasPriority ? (
                <div className="bg-green-50 border-2 border-green-400 rounded-lg p-4">
                  <p className="text-green-800 font-bold mb-1">🎉 You have PRIORITY!</p>
                  <p className="text-sm text-green-700">Please borrow before {new Date(userBookReservation.priorityExpiresAt!).toLocaleString()}</p>
                </div>
              ) : (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <p className="text-sm text-amber-800 font-bold">Reservation Confirmed</p>
                  <p className="text-xs text-amber-700 mt-1">Position in queue: <strong>#{userBookReservation.position}</strong></p>
                  {userBookReservation.startDate && (
                      <p className="text-xs text-amber-700 mt-1">Requested: {userBookReservation.startDate} to {userBookReservation.endDate}</p>
                  )}
                </div>
              )}
            </div>

          ) : isReserveMode ? (
            /* CASE 3: CHẾ ĐỘ ĐẶT TRƯỚC (RESERVE MODE) -> HIỆN DATE PICKER ĐẶC BIỆT */
            <div className="space-y-4 mb-6 animate-fade-in">
                {selectedBook.availableCopies === 0 && (
                    <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 flex gap-2 items-start">
                        <Clock className="w-4 h-4 text-orange-600 mt-0.5 shrink-0"/>
                        <div>
                            <p className="text-sm text-orange-800 font-bold">Book is currently borrowed.</p>
                            <p className="text-xs text-orange-700">
                                Earliest available date is <strong>{nextAvailableDate}</strong>. 
                                <br/>You can only start reservation from <strong>{new Date(new Date(nextAvailableDate).getTime() + 86400000).toLocaleDateString()}</strong>.
                            </p>
                            <p className="text-[10px] text-orange-600 mt-1 italic">*Current borrower will not be able to renew.</p>
                        </div>
                    </div>
                )}

                <h3 className="font-bold text-gray-900 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-orange-600" /> Select Reservation Dates
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">Start Date</label>
                    <input 
                        type="date" 
                        value={startDate} 
                        // Logic min date: Nếu hết hàng, min = nextAvailableDate + 1
                        min={selectedBook.availableCopies === 0 && nextAvailableDate 
                            ? new Date(new Date(nextAvailableDate).getTime() + 86400000).toISOString().split('T')[0]
                            : new Date().toISOString().split('T')[0]
                        }
                        onChange={(e) => setStartDate(e.target.value)} 
                        className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:border-orange-500 outline-none" 
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">End Date</label>
                    <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:border-orange-500 outline-none" />
                  </div>
                </div>
            </div>

          ) : selectedBook.availableCopies > 0 ? (
            /* CASE 4: SÁCH CÒN HÀNG -> HIỆN FORM MƯỢN BÌNH THƯỜNG */
            <div className="space-y-4 mb-6">
              <h3 className="font-bold text-gray-900 flex items-center gap-2"><Calendar className="w-4 h-4 text-[#8A2432]" /> Borrowing Period</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Start Date</label>
                  <input type="date" readOnly disabled value={startDate} className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Due Date</label>
                  <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:border-[#8A2432] outline-none" />
                </div>
              </div>
            </div>

          ) : (
            /* CASE 5: HẾT HÀNG & CHƯA BẤM RESERVE -> HIỆN THÔNG BÁO */
            <div className="space-y-4 mb-6">
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-center">
                    <p className="text-gray-500 text-sm">This book is currently unavailable.</p>
                    <p className="text-gray-400 text-xs mt-1">Click "Reserve" to queue for it.</p>
                </div>
            </div>
          )}

          {/* --- FOOTER ACTIONS --- */}
          <div className="mt-auto flex items-center justify-between pt-4 border-t border-gray-100 gap-3">
             {/* Status Badge */}
            <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${selectedBook.availableCopies > 0 ? 'bg-green-500' : 'bg-red-500'}`}></span>
                </span>
                <span className={`text-xs font-bold uppercase ${selectedBook.availableCopies > 0 ? 'text-green-700' : 'text-red-600'}`}>
                    {selectedBook.availableCopies > 0 ? 'Available' : 'Out of Stock'}
                </span>
            </div>

            <div className="flex gap-3">
                <button onClick={closeBookDetails} className="px-4 py-2 rounded-xl font-bold text-sm border border-gray-200 text-gray-600 hover:bg-gray-50">Cancel</button>

                {userBookLoan ? (
                    <button onClick={handleRenew} disabled={isRenewing} className="px-6 py-2 rounded-xl font-bold text-sm bg-[#8A2432] text-white hover:bg-[#701a26] flex gap-2">
                       {isRenewing ? <Loader2 className="w-4 h-4 animate-spin"/> : <Clock className="w-4 h-4"/>} Renew
                    </button>
                ) : userBookReservation && userBookReservation.hasPriority ? (
                    <button onClick={handleBorrow} disabled={isBorrowing} className="px-6 py-2 rounded-xl font-bold text-sm bg-green-600 text-white hover:bg-green-700 flex gap-2 animate-pulse">
                       {isBorrowing ? <Loader2 className="w-4 h-4 animate-spin"/> : <CheckCircle className="w-4 h-4"/>} Confirm
                    </button>
                ) : userBookReservation ? (
                    <button disabled className="px-6 py-2 rounded-xl font-bold text-sm bg-amber-100 text-amber-700 cursor-not-allowed">Queued</button>
                ) : isReserveMode ? (
                    // Nút xác nhận khi đang ở trong Reserve Mode
                    <button onClick={handleReserveConfirm} disabled={isReserving} className="px-6 py-2 rounded-xl font-bold text-sm bg-orange-600 text-white hover:bg-orange-700 flex gap-2 shadow-lg">
                       {isReserving ? <Loader2 className="w-4 h-4 animate-spin"/> : <CheckCircle className="w-4 h-4"/>} Confirm Reservation
                    </button>
                ) : selectedBook.availableCopies > 0 ? (
                    <button onClick={handleBorrow} disabled={isBorrowing} className="px-6 py-2 rounded-xl font-bold text-sm bg-[#8A2432] text-white hover:bg-[#701a26] flex gap-2 shadow-lg">
                       {isBorrowing ? <Loader2 className="w-4 h-4 animate-spin"/> : <Clock className="w-4 h-4"/>} Borrow
                    </button>
                ) : (
                    // Nút kích hoạt Reserve Mode
                    <button onClick={initReservation} className="px-6 py-2 rounded-xl font-bold text-sm bg-orange-600 text-white hover:bg-orange-700 flex gap-2 shadow-lg">
                       <Clock className="w-4 h-4"/> Reserve
                    </button>
                )}
            </div>
          </div>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <div className="space-y-6 animate-fade-in relative min-h-screen">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-24 right-1/2 translate-x-1/2 md:translate-x-0 md:right-10 z-[100] px-4 py-3 rounded-lg shadow-xl flex items-center gap-2 text-sm font-bold animate-slide-in ${toast.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {toast.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {toast.msg}
        </div>
      )}

      {/* Render Modal via Portal */}
      {mounted && createPortal(modalContent, document.body)}

      {/* Main Content (Filter & Grid) */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col lg:flex-row gap-4 justify-between items-center sticky top-24 z-10">
         <div className="relative w-full lg:w-96 group">
            <input type="text" placeholder={isAnalyzing ? "AI is analyzing..." : "Search title, author..."} className="w-full pl-10 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:border-[#8A2432] outline-none" value={search} onChange={(e) => setSearch(e.target.value)} disabled={isAnalyzing} />
            {isAnalyzing ? <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A2432] w-5 h-5 animate-spin" /> : <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />}
            <button onClick={() => fileInputRef.current?.click()} className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-[#8A2432]"><Camera className="w-5 h-5" /></button>
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
         </div>
         <div className="flex gap-2 overflow-x-auto w-full lg:w-auto custom-scrollbar">
            {categories.map(cat => (
                <button key={cat} onClick={() => setCategory(cat)} className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap border ${category === cat ? 'bg-[#8A2432] text-white border-[#8A2432]' : 'bg-white text-gray-600'}`}>{cat}</button>
            ))}
         </div>
      </div>

      {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 text-[#8A2432] animate-spin" /></div>
      ) : books.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {books.map((book) => (
                  <div key={book.id} onClick={() => openBookDetails(book)} className="group bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col overflow-hidden h-full cursor-pointer">
                      <div className="relative h-56 w-full bg-gray-100 overflow-hidden flex items-center justify-center">
                          {book.cover ? <Image src={book.cover} alt={book.title} fill className="object-cover group-hover:scale-110 transition-transform duration-500"/> : <BookOpen className="w-12 h-12 text-gray-300" />}
                          <div className="absolute top-2 right-2">
                              <span className={`text-[10px] font-bold px-2 py-1 rounded shadow-sm backdrop-blur-md ${book.availableCopies > 0 ? 'bg-green-100/90 text-green-700' : 'bg-red-100/90 text-red-700'}`}>
                                  {book.availableCopies > 0 ? `${book.availableCopies} Available` : 'Out of Stock'}
                              </span>
                          </div>
                      </div>
                      <div className="p-5 flex flex-col flex-1">
                          <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">{book.category || 'General'}</div>
                          <h3 className="text-gray-900 font-bold text-lg leading-tight mb-1 line-clamp-2 group-hover:text-[#8A2432] transition-colors">{book.title}</h3>
                          <p className="text-gray-500 text-sm mb-4">{book.author}</p>
                          <div className="mt-auto pt-4 border-t border-gray-50 flex gap-2">
                             <span className="w-full text-center py-2 rounded-lg bg-gray-50 text-xs font-bold text-gray-600 group-hover:bg-[#8A2432] group-hover:text-white transition-colors">View Details & Borrow</span>
                          </div>
                      </div>
                  </div>
              ))}
          </div>
      ) : (
          <div className="py-24 text-center bg-white rounded-2xl border border-dashed border-gray-200"><h3 className="font-bold text-gray-900">No books found</h3></div>
      )}
    </div>
  );
}