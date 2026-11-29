import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useRealtime } from '../../context/RealtimeContext';

export function ConnectionBanner() {
  const [online, setOnline] = useState(navigator.onLine);
  const { connected, degraded } = useRealtime();

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (online) {
    if (connected || degraded) return null;
    return (
      <div className="border-b border-warning/20 bg-warning-50 px-4 py-1.5 text-center text-xs font-medium text-warning-700" role="status">
        Live updates are reconnecting. You can still refresh this page for the latest status.
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-2 border-b border-danger/20 bg-danger-50 px-4 py-2 text-center text-xs font-medium text-danger-700" role="alert">
      <WifiOff className="h-3.5 w-3.5" aria-hidden />
      You are offline. Emergency calls still require a network connection.
    </div>
  );
}
