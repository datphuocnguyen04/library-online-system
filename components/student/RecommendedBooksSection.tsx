import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { BookOpen, Sparkles, Loader2 } from 'lucide-react';

interface Book {
    bookId: string;
    title: string;
    author: string;
    category: string;
    reason: string;
    availableCopies: number;
}

interface RecommendedBooksProps {
    onBookClick?: (book: any) => void;
}

export default function RecommendedBooksSection({ onBookClick }: RecommendedBooksProps) {
    const [recommendations, setRecommendations] = useState<Book[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchRecommendations();
    }, []);

    const fetchRecommendations = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await fetch('/api/ai/recommendations?limit=4');
            if (!res.ok) throw new Error('Failed to fetch recommendations');
            
            const data = await res.json();
            setRecommendations(data.recommendations || []);
        } catch (err: any) {
            setError(err.message || 'Could not load recommendations');
            console.error('Recommendations Error:', err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 text-[#8A2432] animate-spin" />
                <span className="ml-2 text-gray-500 text-sm">Loading personalized recommendations...</span>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-sm text-red-700">⚠️ {error}</p>
                <button 
                    onClick={fetchRecommendations}
                    className="mt-2 text-xs font-bold text-red-700 hover:underline"
                >
                    Try Again
                </button>
            </div>
        );
    }

    if (recommendations.length === 0) {
        return (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
                <Sparkles className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                <p className="text-sm text-blue-800 font-medium">Borrow more books to get personalized recommendations!</p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {recommendations.map((book) => (
                <div
                    key={book.bookId}
                    className="group bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col overflow-hidden cursor-pointer"
                    onClick={() => onBookClick?.({ 
                        id: book.bookId, 
                        title: book.title, 
                        author: book.author,
                        category: book.category,
                        availableCopies: book.availableCopies
                    })}
                >
                    <div className="relative h-40 w-full bg-gradient-to-br from-[#8A2432] to-[#5a1820] flex items-center justify-center overflow-hidden">
                        <BookOpen className="w-12 h-12 text-white/40" />
                        <div className="absolute top-2 right-2 bg-orange-500 text-white px-2 py-1 rounded-full text-xs font-bold">
                            ✨ Recommended
                        </div>
                    </div>

                    <div className="p-3 flex flex-col flex-1">
                        <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">{book.category}</div>
                        <h4 className="text-gray-900 font-bold text-sm leading-tight mb-1 line-clamp-2 group-hover:text-[#8A2432] transition-colors">
                            {book.title}
                        </h4>
                        <p className="text-gray-500 text-xs mb-2">{book.author}</p>

                        {/* Reason */}
                        <p className="text-xs text-gray-600 italic mb-3 flex-1 line-clamp-2">
                            💡 {book.reason}
                        </p>

                        {/* Availability */}
                        <div className="text-xs font-semibold text-green-700 bg-green-50 px-2 py-1 rounded">
                            {book.availableCopies > 0 ? `${book.availableCopies} Available` : 'Out of Stock'}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}
