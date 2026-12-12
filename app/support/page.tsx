"use client";

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { User, Menu, MapPin, Phone, Mail, MessageSquare, HelpCircle, FileText, Send, CheckCircle, ArrowRight } from 'lucide-react';

export default function ContactPage() {
   const [formStatus, setFormStatus] = useState<'idle' | 'sending' | 'success'>('idle');

   const [firstName, setFirstName] = useState("");
   const [lastName, setLastName] = useState("");
   const [email, setEmail] = useState("");
   const [subject, setSubject] = useState("General Inquiry");
   const [message, setMessage] = useState("");

   const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setFormStatus("sending");

      try {
         const res = await fetch("/api/send-mail", {
            method: "POST",
            headers: {
               "Content-Type": "application/json",
            },
            body: JSON.stringify({
               firstName,
               lastName,
               email,
               subject,
               message,
            }),
         });


         const data = await res.json();

         if (data.success) {
            setFormStatus("success");
         } else {
            alert("Error sending message.");
            setFormStatus("idle");
         }
      } catch (err) {
         alert("Server error.");
         setFormStatus("idle");
      }
   };


   return (
      <div className="min-h-screen bg-gray-50 font-sans flex flex-col">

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
                  <Link href="/about" className="hover:text-[#8A2432] transition-colors">About</Link>
                  {/* Mục Contact đang Active */}
                  <Link href="/contact" className="text-[#8A2432] relative after:content-[''] after:absolute after:-bottom-1 after:left-0 after:w-full after:h-0.5 after:bg-[#8A2432]">Support</Link>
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

         {/* --- HERO SECTION (Compact) --- */}
         <section className="bg-[#8A2432] py-16 text-center text-white relative overflow-hidden">
            {/* Decorative Circles */}
            <div className="absolute top-0 left-0 w-64 h-64 bg-white opacity-5 rounded-full -translate-x-1/2 -translate-y-1/2"></div>
            <div className="absolute bottom-0 right-0 w-96 h-96 bg-white opacity-5 rounded-full translate-x-1/3 translate-y-1/3"></div>

            <div className="container mx-auto px-4 relative z-10">
               <h1 className="text-4xl font-serif font-bold mb-4">Support & Contact</h1>
               <p className="text-red-100 text-lg max-w-2xl mx-auto">
                  Need help finding a resource or have a question about your account? We are here to assist you.
               </p>
            </div>
         </section>

         {/* --- MAIN CONTENT --- */}
         <div className="container mx-auto px-4 -mt-8 relative z-20 pb-20">

            {/* Contact Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
               <div className="bg-white p-8 rounded-xl shadow-md border border-gray-100 text-center hover:-translate-y-1 transition-transform duration-300">
                  <div className="w-14 h-14 bg-red-50 text-[#8A2432] rounded-full flex items-center justify-center mx-auto mb-4">
                     <Phone className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-gray-900 text-lg mb-2">Call Us</h3>
                  <p className="text-gray-500 text-sm mb-1">Mon-Fri from 8am to 5pm</p>
                  <a href="tel:+18004145756" className="text-[#8A2432] font-bold text-lg hover:underline">1-800-414-5756</a>
               </div>

               <div className="bg-white p-8 rounded-xl shadow-md border border-gray-100 text-center hover:-translate-y-1 transition-transform duration-300">
                  <div className="w-14 h-14 bg-red-50 text-[#8A2432] rounded-full flex items-center justify-center mx-auto mb-4">
                     <Mail className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-gray-900 text-lg mb-2">Email Support</h3>
                  <p className="text-gray-500 text-sm mb-1">We usually reply within 24 hours</p>
                  <a href="mailto:library@troy.edu" className="text-[#8A2432] font-bold text-lg hover:underline">library@troy.edu</a>
               </div>

               <div className="bg-white p-8 rounded-xl shadow-md border border-gray-100 text-center hover:-translate-y-1 transition-transform duration-300">
                  <div className="w-14 h-14 bg-red-50 text-[#8A2432] rounded-full flex items-center justify-center mx-auto mb-4">
                     <MapPin className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-gray-900 text-lg mb-2">Visit Us</h3>
                  <p className="text-gray-500 text-sm mb-1">University Avenue</p>
                  <span className="text-gray-900 font-bold">Troy, AL 36082</span>
               </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">

               {/* --- LEFT: FAQ SECTION --- */}
               <div>
                  <div className="flex items-center gap-2 mb-6">
                     <HelpCircle className="w-6 h-6 text-[#8A2432]" />
                     <h2 className="text-2xl font-serif font-bold text-gray-900">Frequently Asked Questions</h2>
                  </div>

                  <div className="space-y-4">
                     {[
                        { q: "How do I renew my borrowed books online?", a: "Log in to your student account, go to 'My Loans', and click the 'Renew' button next to the item." },
                        { q: "Can I access journals from off-campus?", a: "Yes. Use your Troy student ID and password to log in via the 'Databases' tab." },
                        { q: "What are the library opening hours during finals?", a: "During finals week, the library is open 24/7. Standard hours apply otherwise." },
                        { q: "How do I reserve a study room?", a: "Study rooms can be booked through the 'Services' menu on the homepage or at the front desk." },
                     ].map((item, idx) => (
                        <details key={idx} className="group bg-white rounded-lg border border-gray-200 overflow-hidden">
                           <summary className="flex justify-between items-center font-medium cursor-pointer list-none p-4 text-gray-800 hover:bg-gray-50 transition-colors">
                              <span>{item.q}</span>
                              <span className="transition group-open:rotate-180">
                                 <svg fill="none" height="24" shapeRendering="geometricPrecision" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" viewBox="0 0 24 24" width="24"><path d="M6 9l6 6 6-6"></path></svg>
                              </span>
                           </summary>
                           <p className="text-gray-600 mt-0 px-4 pb-4 text-sm leading-relaxed border-t border-gray-100 pt-3">
                              {item.a}
                           </p>
                        </details>
                     ))}
                  </div>

                  {/* Ask a Librarian Callout */}
                  <div className="mt-8 p-6 bg-blue-50 rounded-xl border border-blue-100 flex items-start gap-4">
                     <MessageSquare className="w-6 h-6 text-blue-600 mt-1 shrink-0" />
                     <div>
                        <h4 className="font-bold text-blue-900">Need Real-time Help?</h4>
                        <p className="text-sm text-blue-700 mt-1 mb-3">Our librarians are available for live chat during business hours.</p>
                        <button className="text-xs font-bold bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors">Start Live Chat</button>
                     </div>
                  </div>
               </div>

               {/* --- RIGHT: CONTACT FORM --- */}
               <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100">
                  <div className="mb-6">
                     <h2 className="text-2xl font-serif font-bold text-gray-900">Send us a Message</h2>
                     <p className="text-gray-500 text-sm mt-1">Fill out the form below and we'll get back to you shortly.</p>
                  </div>

                  {formStatus === 'success' ? (
                     <div className="h-64 flex flex-col items-center justify-center text-center animate-fade-in">
                        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
                           <CheckCircle className="w-8 h-8" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900">Message Sent!</h3>
                        <p className="text-gray-500 mt-2">Thank you for contacting us. We will reply to your email soon.</p>
                        <button onClick={() => setFormStatus('idle')} className="mt-6 text-[#8A2432] font-medium hover:underline">Send another message</button>
                     </div>
                  ) : (
                     <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="grid grid-cols-2 gap-4">
                           <div className="space-y-2">
                              <label className="text-sm font-medium text-gray-700">First Name</label>
                              <input
                                 type="text"
                                 required
                                 value={firstName}
                                 onChange={(e) => setFirstName(e.target.value)}
                                 className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:border-[#8A2432] focus:ring-1 focus:ring-[#8A2432]"
                                 placeholder="John"
                              />

                           </div>
                           <div className="space-y-2">
                              <label className="text-sm font-medium text-gray-700">Last Name</label>
                              <input
                                 type="text"
                                 required
                                 value={lastName}
                                 onChange={(e) => setLastName(e.target.value)}
                                 className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:border-[#8A2432] focus:ring-1 focus:ring-[#8A2432]"
                                 placeholder="Doe"
                              />

                           </div>
                        </div>

                        <div className="space-y-2">
                           <label className="text-sm font-medium text-gray-700">Email Address</label>
                           <input
                              type="email"
                              required
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:border-[#8A2432] focus:ring-1 focus:ring-[#8A2432]"
                              placeholder="student@troy.edu"
                           />

                        </div>

                        <div className="space-y-2">
                           <label className="text-sm font-medium text-gray-700">Subject</label>
                           <select
                              value={subject}
                              onChange={(e) => setSubject(e.target.value)}
                              className="w-full px-4 py-2 rounded-lg border border-gray-300"
                           >
                              <option>General Inquiry</option>
                              <option>Research Assistance</option>
                              <option>Account Issue</option>
                              <option>Technical Support</option>
                           </select>

                        </div>

                        <div className="space-y-2">
                           <label className="text-sm font-medium text-gray-700">Message</label>
                           <textarea
                              required
                              rows={4}
                              value={message}
                              onChange={(e) => setMessage(e.target.value)}
                              className="w-full px-4 py-2 rounded-lg border border-gray-300"
                              placeholder="How can we help you today?"
                           ></textarea>

                        </div>

                        <button
                           type="submit"
                           disabled={formStatus === 'sending'}
                           className="w-full bg-[#8A2432] hover:bg-[#6d1c27] text-white font-bold py-3 rounded-lg transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                           {formStatus === 'sending' ? (
                              <span>Sending...</span>
                           ) : (
                              <>
                                 <Send className="w-4 h-4" /> Send Message
                              </>
                           )}
                        </button>
                     </form>
                  )}
               </div>
            </div>
         </div>

         {/* --- FOOTER (Giống hệt các trang khác) --- */}
         <footer className="bg-[#1a202c] text-white border-t border-white/10 mt-auto">
            <div className="container mx-auto px-4 py-16">
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">

                  {/* Brand Info */}
                  <div className="space-y-6">
                     <div className="flex items-center gap-2">
                        <div className="relative w-8 h-8">
                           <Image src="/logo1.png" alt="Logo" fill className="object-contain brightness-0 invert" />
                        </div>
                        <span className="text-xl font-serif font-bold tracking-wide">TROY UNIVERSITY</span>
                     </div>
                     <p className="text-gray-400 text-sm leading-relaxed">
                        The Troy University Libraries serve as the intellectual center of the university, providing resources and services to support learning, teaching, and research.
                     </p>
                  </div>

                  {/* Links */}
                  <div>
                     <h4 className="font-bold text-lg mb-6 text-white">Quick Links</h4>
                     <ul className="space-y-3 text-gray-400 text-sm">
                        <li><Link href="/" className="hover:text-[#8A2432] transition-colors flex items-center gap-2"><ArrowRight className="w-3 h-3" /> Library Catalog</Link></li>
                        <li><Link href="/about" className="hover:text-[#8A2432] transition-colors flex items-center gap-2"><ArrowRight className="w-3 h-3" /> About Us</Link></li>
                        <li><Link href="/contact" className="hover:text-[#8A2432] transition-colors flex items-center gap-2"><ArrowRight className="w-3 h-3" /> Contact Support</Link></li>
                     </ul>
                  </div>

                  {/* Contact */}
                  <div>
                     <h4 className="font-bold text-lg mb-6 text-white">Contact Us</h4>
                     <ul className="space-y-4 text-gray-400 text-sm">
                        <li className="flex items-start gap-3">
                           <MapPin className="w-5 h-5 text-[#8A2432] shrink-0" />
                           <span>University Avenue,<br />Troy, AL 36082</span>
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