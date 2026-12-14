"use client";

import { useEffect, useState } from 'react';
import { Info } from 'lucide-react';

/** Thin notice shown only to visitors signed in through "Try the demo". */
export default function DemoBanner({ role }: { role: 'student' | 'admin' }) {
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    fetch('/api/auth/demo', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setIsDemo(!!data?.isDemo))
      .catch(() => {});
  }, []);

  if (!isDemo) return null;

  return (
    <div className="w-full bg-amber-50 border-b border-amber-200 text-amber-900 text-sm px-4 py-2 flex items-center justify-center gap-2 text-center">
      <Info className="w-4 h-4 shrink-0" />
      <span>
        {role === 'admin'
          ? 'Demo account: you can explore every admin screen, but changes are turned off. Other users’ emails are hidden.'
          : 'Demo account: try borrowing, renewing, reserving and the AI assistant. Your activity is cleared when the next demo starts.'}
      </span>
    </div>
  );
}
