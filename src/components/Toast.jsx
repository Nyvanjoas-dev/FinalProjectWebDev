import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Toast() {
  const { toast, clearToast } = useApp();

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(clearToast, 4500);
    return () => clearTimeout(timer);
  }, [toast, clearToast]);

  if (!toast) return null;

  const Icon = toast.tone === 'error' ? AlertCircle : CheckCircle2;
  return (
    <div className={`toast toast-${toast.tone || 'success'}`} role="status">
      <Icon size={18} />
      <span className="toast-message">{toast.message}</span>
      <button type="button" className="toast-close" onClick={clearToast} aria-label="Dismiss notification">
        <X size={15} />
      </button>
    </div>
  );
}
