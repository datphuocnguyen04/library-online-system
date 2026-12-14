"use client";

import React, { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import { Search, Plus, Edit, Trash2, X, Save, Loader2, BookOpen, Upload, Image as ImageIcon, Camera, ScanLine } from 'lucide-react';

interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  cover: string;
  description: string;
  totalCopies: number;
  availableCopies: number;
}

export default function ManageBooks() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search State
  const [search, setSearch] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const searchFileRef = useRef<HTMLInputElement>(null); // Ref riêng cho nút tìm kiếm ảnh

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  
  // Form State
  const [formData, setFormData] = useState({
    title: '', author: '', category: '', cover: '', description: '', totalCopies: 1
  });
  const [submitting, setSubmitting] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null); // Ref riêng cho nút upload bìa sách

  // --- FETCH DATA ---
  const fetchBooks = async () => {
    setLoading(true);
    try {
      // SỬA: Thêm dấu backtick (`) bao quanh chuỗi URL
      const res = await fetch(`/api/admin/books?q=${search}`);
      const data = await res.json();
      setBooks(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => fetchBooks(), 500);
    return () => clearTimeout(timer);
  }, [search]);

  // --- HANDLE VISUAL SEARCH (AI) ---
  const handleSearchImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        if (file.size > 2 * 1024 * 1024) {
            alert("Image is too large (max 2MB)");
            return;
        }
        const reader = new FileReader();
        reader.onloadend = async () => {
            await analyzeSearchImage(reader.result as string);
        };
        reader.readAsDataURL(file);
    }
  };

  const analyzeSearchImage = async (base64: string) => {
      setIsAnalyzing(true);
      try {
          // Gọi lại API AI mà chúng ta đã viết cho Student
          const res = await fetch('/api/ai/image-search', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ imageBase64: base64 })
          });
          const data = await res.json();

          if (!res.ok) throw new Error(data.error);

          // AI trả về tên sách -> Điền vào ô search
          setSearch(data.result);
          
      } catch (error: any) {
          alert("Could not recognize the book. Please try again.");
      } finally {
          setIsAnalyzing(false);
      }
  };

  // --- HANDLE FORM COVER UPLOAD ---
  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("File is too large! Please choose an image under 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, cover: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  // --- MODAL & SUBMIT HANDLERS ---
  const openModal = (book?: Book) => {
    if (book) {
      setEditingBook(book);
      setFormData({
        title: book.title, 
        author: book.author, 
        category: book.category || '',
        cover: book.cover || '', 
        description: book.description || '',
        totalCopies: book.totalCopies
      });
    } else {
      setEditingBook(null);
      setFormData({ title: '', author: '', category: '', cover: '', description: '', totalCopies: 1 });
    }
    setIsModalOpen(true);
  };

 const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setSubmitting(true);

  try {
    // Không cho để trống Category
    if (!formData.category || formData.category.trim() === "") {
      alert("Please choose a category!"); 
      setSubmitting(false);
      return;
    }

    // Nếu đang edit → validate số lượng hợp lệ
    if (editingBook) {
      const oldTotal = editingBook.totalCopies;
      const oldAvailable = editingBook.availableCopies;
      const currentBorrowed = oldTotal - oldAvailable;

      if (formData.totalCopies < currentBorrowed) {
        // SỬA: Thêm backtick (`) cho chuỗi alert
        alert(`Cannot reduce the number of copies to ${formData.totalCopies}!\n${currentBorrowed} copies are currently borrowed.`);
        setSubmitting(false);
        return;
      }
    }

    // SỬA: Thêm backtick (`) cho chuỗi URL
    const url = editingBook
      ? `/api/admin/books/${editingBook.id}`
      : "/api/admin/books";
    const method = editingBook ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    const data = await res.json();

    if (!res.ok) throw new Error(data.error || "Unknown error");

    setIsModalOpen(false);
    fetchBooks();
    alert(editingBook ? "Updated successfully!" : "Book added successfully!");
  } catch (err: any) {
    alert(err.message);
  } finally {
    setSubmitting(false);
  }
};


  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this book?')) return;
    try {
      // SỬA: Thêm backtick (`) cho chuỗi URL
      const res = await fetch(`/api/admin/books/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      fetchBooks();
      alert(data.message);
    } catch (error: any) {
      alert(error.message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-200">
         
         {/* Search Input with Camera */}
         <div className="relative w-full sm:w-96 group">
            <input 
               type="text" 
               placeholder={isAnalyzing ? "AI is analyzing..." : "Search title, author, or scan cover..."}
               className="w-full pl-10 pr-12 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#8A2432] outline-none transition-all disabled:bg-gray-100"
               value={search} onChange={e => setSearch(e.target.value)}
               disabled={isAnalyzing}
            />
            
            {/* Search Icon / Loader */}
            {isAnalyzing ? (
                <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A2432] w-4 h-4 animate-spin"/>
            ) : (
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4"/>
            )}

            {/* Camera Button */}
            <button 
                onClick={() => searchFileRef.current?.click()}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-[#8A2432] hover:bg-gray-100 rounded-md transition-colors"
                title="Scan Book Cover"
                disabled={isAnalyzing}
            >
                {isAnalyzing ? <ScanLine className="w-4 h-4 animate-pulse text-[#8A2432]"/> : <Camera className="w-4 h-4"/>}
            </button>
            <input 
                type="file" 
                ref={searchFileRef} 
                className="hidden" 
                accept="image/*"
                onChange={handleSearchImageUpload}
            />
         </div>

         <button onClick={() => openModal()} className="bg-[#8A2432] text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-[#6d1c27] transition-colors w-full sm:w-auto justify-center">
            <Plus className="w-4 h-4" /> Add New Book
         </button>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
         <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
               <thead className="bg-gray-50 text-gray-500 font-bold uppercase text-xs border-b border-gray-200">
                  <tr>
                     <th className="px-6 py-4">Book Info</th>
                     <th className="px-6 py-4">Category</th>
                     <th className="px-6 py-4 text-center">Stock</th>
                     <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-gray-100">
                  {loading ? (
                     <tr><td colSpan={4} className="p-8 text-center"><Loader2 className="w-8 h-8 text-[#8A2432] animate-spin mx-auto"/></td></tr>
                  ) : books.length === 0 ? (
                     <tr><td colSpan={4} className="p-8 text-center text-gray-500">No books found.</td></tr>
                  ) : (
                     books.map(book => (
                        <tr key={book.id} className="hover:bg-gray-50 transition-colors">
                           <td className="px-6 py-4">
                              <div className="flex items-center gap-4">
                                 <div className="relative w-10 h-14 bg-gray-200 rounded overflow-hidden flex-shrink-0 border border-gray-200">
                                    <Image src={book.cover || '/placeholder.jpg'} alt={book.title} fill className="object-cover"/>
                                 </div>
                                 <div>
                                    <p className="font-bold text-gray-900 line-clamp-1 max-w-[200px]" title={book.title}>{book.title}</p>
                                    <p className="text-xs text-gray-500">{book.author}</p>
                                 </div>
                              </div>
                           </td>
                           <td className="px-6 py-4"><span className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs font-bold">{book.category}</span></td>
                           <td className="px-6 py-4 text-center">
                              <span className={`font-bold ${book.availableCopies > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                 {book.availableCopies}
                              </span> 
                              <span className="text-gray-400"> / {book.totalCopies}</span>
                           </td>
                           <td className="px-6 py-4 text-right space-x-2">
                              <button onClick={() => openModal(book)} className="p-2 text-blue-600 hover:bg-blue-50 rounded"><Edit className="w-4 h-4"/></button>
                              <button onClick={() => handleDelete(book.id)} className="p-2 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
                           </td>
                        </tr>
                     ))
                  )}
               </tbody>
            </table>
         </div>
      </div>

      {/* --- MODAL FORM --- */}
      {isModalOpen && (
         <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col md:flex-row h-[90vh] md:h-auto">
               
               {/* Left: Image Upload Preview (Cho Modal) */}
               <div className="w-full md:w-2/5 bg-gray-50 p-6 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-gray-100">
                  <div className="relative w-32 h-48 bg-white border-2 border-dashed border-gray-300 rounded-lg overflow-hidden mb-4 shadow-sm flex items-center justify-center group hover:border-[#8A2432] transition-colors">
                      {formData.cover ? (
                          <img src={formData.cover} alt="Cover Preview" className="w-full h-full object-cover" />
                      ) : (
                          <div className="text-center p-2">
                              <ImageIcon className="w-8 h-8 text-gray-300 mx-auto mb-1" />
                              <span className="text-xs text-gray-400">No Cover</span>
                          </div>
                      )}
                      
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button 
                            type="button"
                            onClick={() => coverInputRef.current?.click()}
                            className="bg-white text-gray-800 p-2 rounded-full shadow-lg hover:scale-110 transition-transform"
                          >
                              <Edit className="w-4 h-4" />
                          </button>
                      </div>
                  </div>

                  <input 
                    type="file" 
                    ref={coverInputRef} 
                    className="hidden" 
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleCoverChange}
                  />

                  <div className="flex flex-col gap-2 w-full">
                      <button 
                        type="button"
                        onClick={() => coverInputRef.current?.click()}
                        className="flex items-center justify-center gap-2 w-full py-2 bg-white border border-gray-300 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                          <Upload className="w-3 h-3" /> Upload Image
                      </button>
                      <input 
                        type="text" 
                        placeholder="Or paste URL..." 
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:border-[#8A2432] outline-none bg-white"
                        value={formData.cover}
                        onChange={e => setFormData({...formData, cover: e.target.value})}
                      />
                  </div>
               </div>

               {/* Right: Info Form */}
               <div className="w-full md:w-3/5 p-6 md:p-8 flex flex-col h-full overflow-y-auto">
                   <div className="flex justify-between items-center mb-6">
                      <h3 className="text-xl font-bold text-gray-900">{editingBook ? 'Edit Book' : 'Add New Book'}</h3>
                      <button onClick={() => setIsModalOpen(false)}><X className="w-6 h-6 text-gray-400 hover:text-gray-600"/></button>
                   </div>
                   
                   <form onSubmit={handleSubmit} className="space-y-4 flex-1">
                      <div>
                         <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Title</label>
                         <input required type="text" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:border-[#8A2432] outline-none" 
                            value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                         <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Author</label>
                            <input required type="text" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:border-[#8A2432] outline-none" 
                               value={formData.author} onChange={e => setFormData({...formData, author: e.target.value})} />
                         </div>
                         <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Category</label>
                            <select 
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:border-[#8A2432] outline-none bg-white"
                                value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}
                            >
                                <option value="">Select...</option>
                                <option value="Technology">Technology</option>
                                <option value="Medical">Medical</option>
                                <option value="Business">Business</option>
                                <option value="Self-help">Self-help</option>
                                <option value="Fiction">Fiction</option>
                            </select>
                         </div>
                      </div>

                      <div>
                         <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Description</label>
                         <textarea 
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:border-[#8A2432] outline-none h-24 text-sm resize-none"
                            placeholder="Brief summary..."
                            value={formData.description}
                            onChange={e => setFormData({...formData, description: e.target.value})}
                         />
                      </div>

                      <div>
                         <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Total Copies</label>
                         <input required type="number" min="1" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:border-[#8A2432] outline-none" 
                            value={formData.totalCopies} onChange={e => setFormData({...formData, totalCopies: parseInt(e.target.value)})} />
                      </div>

                      <div className="pt-4 flex justify-end gap-3 border-t border-gray-100 mt-auto">
                         <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 font-bold hover:bg-gray-100 rounded-lg text-sm">Cancel</button>
                         <button type="submit" disabled={submitting} className="bg-[#8A2432] text-white px-6 py-2 rounded-lg font-bold hover:bg-[#6d1c27] flex items-center gap-2 text-sm shadow-md">
                            {submitting && <Loader2 className="w-4 h-4 animate-spin"/>} 
                            {editingBook ? 'Update' : 'Save'}
                         </button>
                      </div>
                   </form>
               </div>
            </div>
         </div>
      )}

    </div>
  );
}