"use client";

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Loader2, AlertCircle, CheckCircle, Clock, MessageSquare, Check } from 'lucide-react';

interface Report {
  id: number;
  reason: string;
  status: string; // 'PENDING' | 'RESOLVED'
  created_at: string;
  book_title: string;
  cover: string;
  student_name: string;
  email: string;
}

export default function ReportsTab() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);

  // Fetch dữ liệu
  const fetchReports = async () => {
    try {
      const res = await fetch('/api/admin/reports');
      const data = await res.json();
      setReports(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  // Xử lý nút "Resolve"
  const handleResolve = async (id: number) => {
    setProcessingId(id);
    try {
      const res = await fetch('/api/admin/reports', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId: id, status: 'RESOLVED' })
      });
      
      if (res.ok) {
        // Cập nhật UI ngay lập tức
        setReports(prev => prev.map(r => r.id === id ? { ...r, status: 'RESOLVED' } : r));
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Failed to update status");
      }
    } catch (error) {
      alert("Failed to update status");
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#8A2432]"/></div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">Issue Reports</h2>
        <span className="bg-red-50 text-red-700 px-3 py-1 rounded-full text-xs font-bold">
            {reports.filter(r => r.status === 'PENDING').length} Pending
        </span>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider border-b border-gray-100">
              <th className="p-4 font-bold">Book & Student</th>
              <th className="p-4 font-bold">Issue Description</th>
              <th className="p-4 font-bold">Date Reported</th>
              <th className="p-4 font-bold">Status</th>
              <th className="p-4 font-bold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {reports.length > 0 ? (
              reports.map((report) => (
                <tr key={report.id} className="hover:bg-gray-50/50 transition-colors">
                  {/* Cột 1: Thông tin sách và user */}
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-14 bg-gray-200 rounded overflow-hidden flex-shrink-0 relative">
                             {report.cover && <Image src={report.cover} alt="cover" fill className="object-cover"/>}
                        </div>
                        <div>
                            <p className="font-bold text-gray-900 text-sm line-clamp-1">{report.book_title}</p>
                            <p className="text-xs text-gray-500">{report.student_name}</p>
                            <p className="text-[10px] text-gray-400">{report.email}</p>
                        </div>
                    </div>
                  </td>

                  {/* Cột 2: Lý do */}
                  <td className="p-4 max-w-xs">
                    <div className="flex items-start gap-2">
                        <MessageSquare className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0"/>
                        <p className="text-sm text-gray-700 italic">"{report.reason}"</p>
                    </div>
                  </td>

                  {/* Cột 3: Ngày */}
                  <td className="p-4 text-sm text-gray-500">
                    {new Date(report.created_at).toLocaleDateString()}
                    <br/>
                    <span className="text-xs text-gray-400">{new Date(report.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                  </td>

                  {/* Cột 4: Trạng thái */}
                  <td className="p-4">
                    {report.status === 'PENDING' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700">
                            <Clock className="w-3 h-3"/> Pending
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700">
                            <CheckCircle className="w-3 h-3"/> Resolved
                        </span>
                    )}
                  </td>

                  {/* Cột 5: Hành động */}
                  <td className="p-4 text-right">
                    {report.status === 'PENDING' && (
                        <button 
                            onClick={() => handleResolve(report.id)}
                            disabled={processingId === report.id}
                            className="inline-flex items-center gap-2 bg-white border border-gray-200 hover:bg-[#8A2432] hover:text-white hover:border-[#8A2432] text-gray-600 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm"
                        >
                            {processingId === report.id ? <Loader2 className="w-3 h-3 animate-spin"/> : <Check className="w-3 h-3"/>}
                            Mark Resolved
                        </button>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="p-8 text-center text-gray-500">
                    <div className="flex flex-col items-center gap-2">
                        <CheckCircle className="w-8 h-8 text-gray-300"/>
                        <p>No issues reported yet.</p>
                    </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}