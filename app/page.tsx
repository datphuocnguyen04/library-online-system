"use client";

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Search, Book, User, Menu, ArrowRight, BookOpen, Clock, Star, MapPin, Phone, Mail } from 'lucide-react';

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState('');

  // Mock Data: Sách nổi bật
  const featuredBooks = [
    { id: 1, title: "Clean Architecture", author: "Robert C. Martin", category: "Software Engineering", cover: "https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&q=80&w=400" },
    { id: 2, title: "The Design of Everyday Things", author: "Don Norman", category: "Design", cover: "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&q=80&w=400" },
    { id: 3, title: "Sapiens: A Brief History", author: "Yuval Noah Harari", category: "History", cover: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=400" },
    { id: 4, title: "Deep Work", author: "Cal Newport", category: "Productivity", cover: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=400" },
  ];

  return (
    <main className="flex-1 flex flex-col min-h-screen font-sans">
      
      {/* --- HEADER / NAVBAR --- */}
      <header className="bg-white/90 backdrop-blur-md sticky top-0 z-50 border-b border-gray-200 shadow-sm transition-all duration-300">
        <div className="container mx-auto px-4 h-20 flex items-center justify-between">
          
          {/* Logo Branding */}
          <div className="flex items-center gap-3 cursor-pointer group">
            <div className="relative w-12 h-12 transition-transform group-hover:scale-105">
              <Image 
                src="/logo1.png"
                alt="Troy University Logo"
                fill
                className="object-contain"
                priority
              />
            </div>
            <div className="flex flex-col justify-center leading-none h-full">
              <span className="text-2xl font-serif font-extrabold text-[#8A2432] tracking-wide group-hover:text-[#6d1c27] transition-colors">TROY</span>
              <span className="text-[10px] font-bold text-gray-500 tracking-[0.25em] uppercase mt-0.5">University Library</span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-10 text-sm font-semibold text-gray-600">
            <a href="#" className="text-[#8A2432] relative after:content-[''] after:absolute after:-bottom-1 after:left-0 after:w-full after:h-0.5 after:bg-[#8A2432]">Home</a>
            <a href="/about" className="hover:text-[#8A2432] transition-colors">About</a>
            <a href="/support" className="hover:text-[#8A2432] transition-colors">Support</a>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-4">
            <Link 
              href="/login" 
              className="hidden md:flex items-center gap-2 px-5 py-2.5 bg-[#8A2432] text-white text-sm font-bold rounded-full hover:bg-[#6d1c27] transition-all shadow-lg shadow-red-900/20 active:scale-95"
            >
              <User className="w-4 h-4" />
              <span>Student Login</span>
            </Link>
            <button className="md:hidden p-2 text-gray-700 hover:bg-gray-100 rounded-lg">
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>

      {/* --- HERO SECTION --- */}
      <section className="relative h-[600px] w-full flex items-center justify-center overflow-hidden">
        {/* Background Banner */}
        <div className="absolute inset-0 z-0">
            <Image 
              src="/logo.png"
              alt="Troy Library Banner"
              fill
              className="object-cover transform hover:scale-105 transition-transform duration-[20s]" // Hiệu ứng zoom siêu chậm
              priority
            />
            {/* Lớp phủ Gradient đẹp mắt */}
            <div className="absolute inset-0 bg-gradient-to-b from-slate-900/90 via-slate-900/80 to-slate-900/90 mix-blend-multiply"></div>
        </div>

        {/* Central Search Card */}
        <div className="relative z-10 w-full max-w-4xl px-4 animate-fade-in-up">
          <div className="flex flex-col items-center text-center">
            
            {/* Badge */}
            <span className="px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-white text-xs font-bold tracking-widest uppercase mb-6 backdrop-blur-sm">
              Welcome to Knowledge Center
            </span>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif font-bold text-white mb-6 drop-shadow-lg leading-tight">
              Empowering Your <br className="hidden md:block"/> <span className="text-red-400">Academic Journey</span>
            </h1>
            
            <p className="text-slate-300 text-lg mb-10 max-w-2xl font-light">
              Access millions of books, peer-reviewed articles, and digital resources anytime, anywhere.
            </p>

            {/* Search Component */}
            <div className="w-full max-w-2xl bg-white rounded-2xl p-2 shadow-2xl flex flex-col md:flex-row items-center gap-2 transform transition-all hover:scale-[1.01]">
               <div className="flex-1 flex items-center px-4 w-full h-14">
                  <Search className="w-6 h-6 text-gray-400 mr-3" />
                  <input 
                    type="text" 
                    placeholder="Search titles, authors, ISBNs..." 
                    className="flex-1 bg-transparent border-none outline-none text-gray-800 placeholder:text-gray-400 text-lg"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
               </div>
               <button className="w-full md:w-auto h-12 md:h-14 px-8 bg-[#8A2432] hover:bg-[#6d1c27] text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2 text-lg">
                  Search
               </button>
            </div>

            {/* Quick Stats */}
            <div className="mt-12 flex flex-wrap justify-center gap-8 md:gap-16 text-white/80">
               <div className="flex flex-col items-center gap-1 group cursor-pointer">
                  <div className="p-3 bg-white/10 rounded-full group-hover:bg-[#8A2432] transition-colors backdrop-blur-sm">
                    <BookOpen className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-sm font-medium mt-2">Physical Books</span>
               </div>
               <div className="flex flex-col items-center gap-1 group cursor-pointer">
                  <div className="p-3 bg-white/10 rounded-full group-hover:bg-[#8A2432] transition-colors backdrop-blur-sm">
                    <Clock className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-sm font-medium mt-2">24/7 Access</span>
               </div>
               <div className="flex flex-col items-center gap-1 group cursor-pointer">
                  <div className="p-3 bg-white/10 rounded-full group-hover:bg-[#8A2432] transition-colors backdrop-blur-sm">
                    <Star className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-sm font-medium mt-2">Top Journals</span>
               </div>
            </div>

          </div>
        </div>
      </section>

      {/* --- FEATURED SECTION --- */}
      <section className="py-24 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-end justify-between mb-12 gap-4">
            <div>
              <h2 className="text-3xl font-serif font-bold text-slate-900 border-l-4 border-[#8A2432] pl-4">
                New Arrivals
              </h2>
              <p className="text-gray-500 mt-2 pl-5 text-lg">Check out the latest additions to our collection.</p>
            </div>
            <a href="/login" className="group flex items-center gap-2 text-[#8A2432] font-bold hover:underline decoration-2 underline-offset-4">
              View Full Catalog 
              <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {featuredBooks.map((book) => (
              <div key={book.id} className="group bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 overflow-hidden flex flex-col h-full">
                {/* Book Cover Container */}
                <div className="relative aspect-[3/4] overflow-hidden bg-gray-200">
                  <Image 
                    src={book.cover} 
                    alt={book.title}
                    fill
                    className="object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  {/* Hover Overlay Button */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                    <button className="px-6 py-3 bg-white text-[#8A2432] font-bold rounded-full transform translate-y-4 group-hover:translate-y-0 transition-all duration-300 shadow-lg">
                      View Details
                    </button>
                  </div>
                </div>
                
                {/* Content */}
                <div className="p-5 flex flex-col flex-1">
                  <div className="text-xs font-bold text-[#8A2432] uppercase tracking-wider mb-2">{book.category}</div>
                  <h3 className="font-bold text-slate-900 text-lg leading-snug mb-1 line-clamp-2 group-hover:text-[#8A2432] transition-colors">
                    {book.title}
                  </h3>
                  <p className="text-slate-500 text-sm mb-4">{book.author}</p>
                  
                  <div className="mt-auto pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400 font-medium">
                     <span className="flex items-center gap-1"><Book className="w-3 h-3" /> Hardcover</span>
                     <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Available</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <footer className="bg-[#1a202c] text-white border-t border-white/10">
        <div className="container mx-auto px-4 py-16">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
                
                {/* Brand Info */}
                <div className="space-y-6">
                    <div className="flex items-center gap-2">
                        <div className="relative w-8 h-8">
                           <Image src="/logo1.png" alt="Logo" fill className="object-contain"/>
                        </div>
                        <span className="text-xl font-serif font-bold tracking-wide">TROY UNIVERSITY</span>
                    </div>
                    <p className="text-gray-400 text-sm leading-relaxed">
                        The Troy University Libraries serve as the intellectual center of the university, providing resources and services to support learning, teaching, and research.
                    </p>
                    <div className="flex gap-4">
                       {/* Social Icons Placeholder */}
                       <div className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center hover:bg-[#8A2432] transition-colors cursor-pointer"><Mail className="w-4 h-4"/></div>
                       <div className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center hover:bg-[#8A2432] transition-colors cursor-pointer"><Phone className="w-4 h-4"/></div>
                    </div>
                </div>
                
                {/* Links */}
                <div>
                    <h4 className="font-bold text-lg mb-6 text-white">Quick Links</h4>
                    <ul className="space-y-3 text-gray-400 text-sm">
                        <li><a href="#" className="hover:text-[#8A2432] transition-colors flex items-center gap-2"><ArrowRight className="w-3 h-3"/> Library Catalog</a></li>
                        <li><a href="#" className="hover:text-[#8A2432] transition-colors flex items-center gap-2"><ArrowRight className="w-3 h-3"/> Databases A-Z</a></li>
                        <li><a href="#" className="hover:text-[#8A2432] transition-colors flex items-center gap-2"><ArrowRight className="w-3 h-3"/> Course Reserves</a></li>
                        <li><a href="#" className="hover:text-[#8A2432] transition-colors flex items-center gap-2"><ArrowRight className="w-3 h-3"/> Interlibrary Loan</a></li>
                    </ul>
                </div>

                {/* Contact */}
                <div>
                     <h4 className="font-bold text-lg mb-6 text-white">Contact Us</h4>
                     <ul className="space-y-4 text-gray-400 text-sm">
                        <li className="flex items-start gap-3">
                           <MapPin className="w-5 h-5 text-[#8A2432] shrink-0" />
                           <span>University Avenue,<br/>Troy, AL 36082</span>
                        </li>
                        <li className="flex items-center gap-3">
                           <Phone className="w-5 h-5 text-[#8A2432] shrink-0" />
                           <span>1-800-414-5756</span>
                        </li>
                        <li className="flex items-center gap-3">
                           <Mail className="w-5 h-5 text-[#8A2432] shrink-0" />
                           <span>library@troy.edu</span>
                        </li>
                    </ul>
                </div>

                 {/* Hours */}
                 <div>
                     <h4 className="font-bold text-lg mb-6 text-white">Library Hours</h4>
                     <ul className="space-y-3 text-gray-400 text-sm">
                        <li className="flex justify-between border-b border-white/10 pb-2">
                           <span>Mon - Thu</span>
                           <span className="text-white">7:30 AM - 12:00 AM</span>
                        </li>
                        <li className="flex justify-between border-b border-white/10 pb-2">
                           <span>Friday</span>
                           <span className="text-white">7:30 AM - 5:00 PM</span>
                        </li>
                        <li className="flex justify-between border-b border-white/10 pb-2">
                           <span>Saturday</span>
                           <span className="text-white">10:00 AM - 6:00 PM</span>
                        </li>
                        <li className="flex justify-between">
                           <span>Sunday</span>
                           <span className="text-white">2:00 PM - 12:00 AM</span>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
        <div className="bg-black/40 py-6 text-center text-xs text-gray-500 border-t border-white/5">
            &copy; <span suppressHydrationWarning>{new Date().getFullYear()}</span> Troy University. All Rights Reserved. Privacy Policy | Accessibility
        </div>
      </footer>

    </main>
  );
}