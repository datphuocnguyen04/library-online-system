"use client";

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { User, Menu, MapPin, Phone, Mail, Award, Users, BookOpen, Clock, CheckCircle, ArrowRight, Target, Lightbulb } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white font-sans flex flex-col">
      
      {/* --- HEADER / NAVBAR --- */}
      <header className="bg-white/90 backdrop-blur-md sticky top-0 z-50 border-b border-gray-200 shadow-sm transition-all duration-300">
        <div className="container mx-auto px-4 h-20 flex items-center justify-between">
          
          {/* Logo Branding */}
          <Link href="/" className="flex items-center gap-3 cursor-pointer group">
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
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-10 text-sm font-semibold text-gray-600">
            <Link href="/" className="hover:text-[#8A2432] transition-colors">Home</Link>
            <Link href="/about" className="text-[#8A2432] relative after:content-[''] after:absolute after:-bottom-1 after:left-0 after:w-full after:h-0.5 after:bg-[#8A2432]">About</Link>
            <Link href="/support" className="hover:text-[#8A2432] transition-colors">Support</Link>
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

      {/* --- HERO SECTION (About) --- */}
      <section className="relative h-[450px] flex items-center justify-center overflow-hidden">
         <div className="absolute inset-0 z-0">
             <Image 
               src="https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?q=80&w=2670&auto=format&fit=crop"
               alt="Library Interior"
               fill
               className="object-cover"
               priority
             />
             {/* Gradient Overlay matching HomePage */}
             <div className="absolute inset-0 bg-gradient-to-r from-slate-900/90 to-[#8A2432]/80 mix-blend-multiply"></div>
         </div>
         
         <div className="relative z-10 text-center text-white px-4 animate-fade-in-up">
             <span className="inline-block px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-white text-xs font-bold tracking-widest uppercase mb-4 backdrop-blur-sm">
                Established 1887
             </span>
             <h1 className="text-4xl md:text-6xl font-serif font-bold mb-6 drop-shadow-md">About Our Library</h1>
             <p className="text-lg md:text-xl text-slate-200 max-w-2xl mx-auto font-light leading-relaxed">
               The heart of Troy University's academic excellence, fostering innovation, research, and lifelong learning for our global community.
             </p>
         </div>
      </section>

      {/* --- MISSION & VISION SECTION --- */}
      <section className="py-24 container mx-auto px-4">
        <div className="flex flex-col lg:flex-row gap-16 items-center">
            {/* Text Content */}
            <div className="flex-1 space-y-8">
                <div>
                    <h2 className="text-3xl md:text-4xl font-serif font-bold text-slate-900 leading-tight mb-4">
                        Empowering the Leaders of <br/><span className="text-[#8A2432]">Tomorrow</span> Through Knowledge
                    </h2>
                    <div className="h-1 w-20 bg-[#8A2432] rounded-full"></div>
                </div>
                
                <p className="text-gray-600 text-lg leading-relaxed">
                    The Troy University Library System is dedicated to providing access to information, resources, and services that support the university's mission of excellence in teaching, research, and service. We strive to create an environment where intellectual curiosity thrives.
                </p>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    {[
                        'Supporting world-class research', 
                        'Collaborative learning spaces', 
                        'Digital access anytime, anywhere',
                        'Expert research assistance'
                    ].map((item, idx) => (
                        <div key={idx} className="flex items-center gap-3">
                            <div className="p-1 rounded-full bg-red-50">
                                <CheckCircle className="w-5 h-5 text-[#8A2432]" />
                            </div>
                            <span className="text-gray-700 font-medium">{item}</span>
                        </div>
                    ))}
                </div>
            </div>
            
            {/* Image/Visual Content */}
            <div className="flex-1 relative">
                <div className="relative aspect-square w-full max-w-md mx-auto">
                    {/* Main Image */}
                    <div className="absolute inset-0 bg-gray-200 rounded-2xl overflow-hidden shadow-2xl transform rotate-3 transition-transform hover:rotate-0 duration-500">
                        <Image 
                           src="https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&q=80&w=1000"
                           alt="Students studying"
                           fill
                           className="object-cover"
                        />
                    </div>
                    {/* Floating Card */}
                    <div className="absolute -bottom-6 -left-6 bg-white p-6 rounded-xl shadow-xl border border-gray-100 max-w-xs animate-bounce-slow hidden sm:block">
                        <div className="flex items-center gap-4 mb-3">
                            <div className="p-3 bg-red-50 rounded-full text-[#8A2432]">
                                <Target className="w-6 h-6" />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-bold uppercase">Our Goal</p>
                                <p className="font-bold text-gray-900">Academic Success</p>
                            </div>
                        </div>
                        <p className="text-sm text-gray-500">Providing the tools for every student to achieve their full potential.</p>
                    </div>
                </div>
            </div>
        </div>
      </section>

      {/* --- STATS SECTION --- */}
      <section className="py-20 bg-[#8A2432] text-white relative overflow-hidden">
        {/* Pattern Overlay */}
        <div className="absolute inset-0 opacity-10" style={{backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '30px 30px'}}></div>
        
        <div className="container mx-auto px-4 relative z-10">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
                {[
                    { icon: BookOpen, val: "500k+", label: "Books & E-books" },
                    { icon: Users, val: "20k+", label: "Students Served" },
                    { icon: Award, val: "#1", label: "Research Center" },
                    { icon: Clock, val: "24/7", label: "Digital Access" },
                ].map((stat, idx) => (
                    <div key={idx} className="p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm hover:bg-white/10 transition-colors group">
                        <stat.icon className="w-10 h-10 mx-auto mb-4 text-red-200 group-hover:scale-110 transition-transform" />
                        <div className="text-3xl md:text-4xl font-bold mb-1">{stat.val}</div>
                        <div className="text-sm text-red-100 uppercase tracking-wide font-medium">{stat.label}</div>
                    </div>
                ))}
            </div>
        </div>
      </section>

      {/* --- LEADERSHIP / TEAM SECTION --- */}
      <section className="py-24 bg-gray-50">
          <div className="container mx-auto px-4">
              <div className="text-center max-w-3xl mx-auto mb-16">
                  <h2 className="text-3xl md:text-4xl font-serif font-bold text-slate-900 mb-4">Meet Our Librarians</h2>
                  <p className="text-gray-500 text-lg">
                      Our dedicated team of professionals is here to assist you with your research and academic needs.
                  </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {[
                      { name: "Dr. Sarah Johnson", role: "Head Librarian", img: "photo-1573496359142-b8d87734a5a2" },
                      { name: "Michael Chen", role: "Research Specialist", img: "photo-1472099645785-5658abf4ff4e" },
                      { name: "Emily Davis", role: "Digital Archivist", img: "photo-1580489944761-15a19d654956" }
                  ].map((member, idx) => (
                      <div key={idx} className="group bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100">
                          <div className="relative h-64 bg-gray-200">
                              <Image 
                                src={`https://images.unsplash.com/${member.img}?auto=format&fit=crop&q=80&w=400`}
                                alt={member.name}
                                fill
                                className="object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-6">
                                  <div className="text-white">
                                      <p className="font-bold">Contact:</p>
                                      <p className="text-sm opacity-90">{member.name.split(' ')[1].toLowerCase()}@troy.edu</p>
                                  </div>
                              </div>
                          </div>
                          <div className="p-6 text-center">
                              <h3 className="text-xl font-bold text-gray-900 mb-1">{member.name}</h3>
                              <p className="text-[#8A2432] font-medium text-sm tracking-wide uppercase">{member.role}</p>
                          </div>
                      </div>
                  ))}
              </div>
          </div>
      </section>

      {/* --- CTA SECTION --- */}
      <section className="py-20 container mx-auto px-4">
         <div className="bg-slate-900 rounded-3xl p-10 md:p-16 relative overflow-hidden text-center md:text-left flex flex-col md:flex-row items-center justify-between gap-10">
             {/* Background Blob */}
             <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-[#8A2432] rounded-full blur-3xl opacity-20"></div>
             
             <div className="relative z-10 max-w-xl">
                 <h2 className="text-3xl md:text-4xl font-serif font-bold text-white mb-4">Have Questions?</h2>
                 <p className="text-slate-300 text-lg">
                     Whether you need help finding a book or accessing digital archives, our support team is available 24/7.
                 </p>
             </div>
             <div className="relative z-10">
                 <button className="px-8 py-4 bg-white text-slate-900 font-bold rounded-full hover:bg-gray-100 transition-colors shadow-lg flex items-center gap-2 group">
                     Contact Support
                     <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                 </button>
             </div>
         </div>
      </section>

      {/* --- FOOTER --- */}
      <footer className="bg-[#1a202c] text-white border-t border-white/10 mt-auto">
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
                       <div className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center hover:bg-[#8A2432] transition-colors cursor-pointer"><Mail className="w-4 h-4"/></div>
                       <div className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center hover:bg-[#8A2432] transition-colors cursor-pointer"><Phone className="w-4 h-4"/></div>
                    </div>
                </div>
                
                {/* Quick Links */}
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

    </div>
  );
}