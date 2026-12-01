import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'jbconx.crm.pwaPromptDismissed';

const wasDismissed = (): boolean => {
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
};

/**
 * Optional "Install JBConX CRM" card for the web app (Progressive Web App "Add to Home Screen").
 * The CRM is a web application and never requires installation; this only appears when the browser itself offers
 * installation (beforeinstallprompt, Chromium browsers), and never once the app is already installed.
 * - Phones: sits just above the bottom navigation bar; larger screens: a small card in the bottom-right corner,
 *   above the development-only mock-mode pill, so it never covers page actions or navigation.
 * - Dismissing hides it for the rest of the browser session.
 */
export const PWAInstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    const standalone = typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches;
    if (standalone || wasDismissed()) return;
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowPrompt(true);
    };
    const installed = () => setShowPrompt(false);
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', installed);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installed);
    };
  }, []);

  const dismiss = () => {
    setShowPrompt(false);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* storage unavailable */
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setShowPrompt(false);
    setDeferredPrompt(null);
  };

  if (!showPrompt) return null;

  return (
    <div
      role="dialog"
      aria-label="Install JBConX CRM"
      className="fixed z-[45] left-3 right-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:left-auto md:right-6 md:bottom-16 md:w-80 bg-white border border-slate-200 rounded-xl p-3 shadow-raised flex items-center gap-3 animate-slide-up"
    >
      <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-50 flex-shrink-0 flex items-center justify-center p-1 border border-slate-200">
        <img src="/icon-512.webp" alt="" className="w-full h-full object-contain" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-slate-900">Install JBConX CRM</p>
        <p className="text-[11px] text-slate-500 truncate">Add it to your home screen for quick access</p>
      </div>
      <button onClick={() => void handleInstall()} className="btn btn-primary btn-sm flex-shrink-0">
        <Download className="w-3.5 h-3.5" />
        <span>Install</span>
      </button>
      <button onClick={dismiss} aria-label="Dismiss install prompt" className="icon-btn w-8 h-8 flex-shrink-0">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
