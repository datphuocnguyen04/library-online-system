"use client";

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Search, Plus, Edit, Trash2, X, Save, Loader2, User, Shield, GraduationCap, Lock } from 'lucide-react';
import { encryptPasswords } from "@/lib/encryptPasswords";

interface UserData {
  id: string;
  name: string;
  email: string;
  role: string;
  studentId?: string;
  avatar?: string;
}

export default function ManageUsers() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserData | null>(null);
  
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', role: 'student', studentId: ''
  });
  const [submitting, setSubmitting] = useState(false);

  // --- FETCH DATA ---
  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users?q=${search}`);
      const data = await res.json();
      setUsers(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => fetchUsers(), 500);
    return () => clearTimeout(timer);
  }, [search]);

  // --- HANDLERS ---
  const openModal = (user?: UserData) => {
    if (user) {
      setEditingUser(user);
      // Khi edit, password để trống (nếu nhập thì mới đổi)
      setFormData({
        name: user.name, email: user.email, password: '', 
        role: user.role, studentId: user.studentId || ''
      });
    } else {
      setEditingUser(null);
      setFormData({ name: '', email: '', password: '', role: 'student', studentId: '' });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const url = editingUser ? `/api/admin/users/${editingUser.id}` : '/api/admin/users';
      const method = editingUser ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        // Password is encrypted in the browser (lib/encryptPasswords.ts); empty = unchanged
        body: JSON.stringify(await (async () => {
          const { challenge, fields } = await encryptPasswords({ password: formData.password || '' });
          return { ...formData, ...fields, challenge };
        })())
      });
      
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      
      setIsModalOpen(false);
      fetchUsers(); 
      alert(editingUser ? 'Updated successfully!' : 'Account created successfully!');
    } catch (error: any) {
      alert(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this account? This will also delete its borrowing history.')) return;
    try {
      const res = await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      fetchUsers();
      alert(data.message);
    } catch (error: any) {
      alert(error.message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-200">
         <div className="relative w-full sm:w-96">
            <input 
               type="text" placeholder="Search users by name, email..." 
               className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#8A2432] outline-none"
               value={search} onChange={e => setSearch(e.target.value)}
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4"/>
         </div>
         <button onClick={() => openModal()} className="bg-[#8A2432] text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-[#6d1c27] transition-colors w-full sm:w-auto justify-center">
            <Plus className="w-4 h-4" /> Add User
         </button>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
         <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
               <thead className="bg-gray-50 text-gray-500 font-bold uppercase text-xs border-b border-gray-200">
                  <tr>
                     <th className="px-6 py-4">Profile</th>
                     <th className="px-6 py-4">Role</th>
                     <th className="px-6 py-4">Student ID</th>
                     <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-gray-100">
                  {loading ? (
                     <tr><td colSpan={4} className="p-8 text-center"><Loader2 className="w-8 h-8 text-[#8A2432] animate-spin mx-auto"/></td></tr>
                  ) : users.length === 0 ? (
                     <tr><td colSpan={4} className="p-8 text-center text-gray-500">No users found.</td></tr>
                  ) : (
                     users.map(user => (
                        <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                           <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                 <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden border border-gray-200">
                                    <img src={user.avatar || '/avatar/default.jpg'} alt={user.name} width={40} height={40} className="object-cover w-full h-full"/>
                                 </div>
                                 <div>
                                    <p className="font-bold text-gray-900">{user.name}</p>
                                    <p className="text-xs text-gray-500">{user.email}</p>
                                 </div>
                              </div>
                           </td>
                           <td className="px-6 py-4">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold capitalize ${
                                  user.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                              }`}>
                                  {user.role === 'admin' ? <Shield className="w-3 h-3"/> : <GraduationCap className="w-3 h-3"/>}
                                  {user.role}
                              </span>
                           </td>
                           <td className="px-6 py-4 text-gray-600 font-mono text-xs">
                              {user.studentId || '-'}
                           </td>
                           <td className="px-6 py-4 text-right space-x-2">
                              <button onClick={() => openModal(user)} className="p-2 text-blue-600 hover:bg-blue-50 rounded"><Edit className="w-4 h-4"/></button>
                              {user.role !== 'admin' && (
                                 <button onClick={() => handleDelete(user.id)} className="p-2 text-red-600 hover:bg-red-50 rounded">
                                       <Trash2 className="w-4 h-4"/>
                                 </button>
                              )}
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
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
               <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4">
                  <h3 className="text-xl font-bold text-gray-900">{editingUser ? 'Edit User' : 'Create New User'}</h3>
                  <button onClick={() => setIsModalOpen(false)}><X className="w-6 h-6 text-gray-400 hover:text-gray-600"/></button>
               </div>
               
               <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                     <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Full Name</label>
                     <input required type="text" className="w-full px-4 py-2 border rounded-lg focus:border-[#8A2432] outline-none" 
                        value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="John Doe" />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                     <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Email</label>
                        <input required type="email" className="w-full px-4 py-2 border rounded-lg focus:border-[#8A2432] outline-none" 
                           value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                     </div>
                     <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Role</label>
                        <select className="w-full px-4 py-2 border rounded-lg focus:border-[#8A2432] bg-white outline-none"
                           value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})}>
                           <option value="student">Student</option>
                           <option value="admin">Admin</option>
                        </select>
                     </div>
                  </div>

                  {formData.role === 'student' && (
                      <div>
                         <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Student ID</label>
                         <input type="text" className="w-full px-4 py-2 border rounded-lg focus:border-[#8A2432] outline-none" 
                            value={formData.studentId} onChange={e => setFormData({...formData, studentId: e.target.value})} placeholder="ST..." />
                      </div>
                  )}

                  <div className="border-t border-gray-100 pt-4 mt-2">
                     <label className="block text-xs font-bold text-gray-500 uppercase mb-1 flex items-center gap-1">
                        <Lock className="w-3 h-3"/> {editingUser ? 'New Password (Optional)' : 'Password'}
                     </label>
                     <input 
                        type="password" 
                        required={!editingUser} // Bắt buộc nếu tạo mới
                        className="w-full px-4 py-2 border rounded-lg focus:border-[#8A2432] outline-none" 
                        value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} 
                        placeholder={editingUser ? "Leave blank to keep current" : "Enter password"}
                     />
                  </div>

                  <div className="pt-6 flex justify-end gap-3">
                     <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 font-bold hover:bg-gray-100 rounded-lg text-sm">Cancel</button>
                     <button type="submit" disabled={submitting} className="bg-[#8A2432] text-white px-6 py-2 rounded-lg font-bold hover:bg-[#6d1c27] flex items-center gap-2 text-sm shadow-md">
                        {submitting && <Loader2 className="w-4 h-4 animate-spin"/>} 
                        {editingUser ? 'Update User' : 'Create User'}
                     </button>
                  </div>
               </form>
            </div>
         </div>
      )}

    </div>
  );
}