'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { SpinnerIcon } from '@/components/ui/Icons';

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void signOut()}
      disabled={busy}
      className="btn-secondary px-3 py-1.5 text-[13px]"
    >
      {busy ? <SpinnerIcon className="h-3.5 w-3.5 animate-spin" /> : 'Sign out'}
    </button>
  );
}
