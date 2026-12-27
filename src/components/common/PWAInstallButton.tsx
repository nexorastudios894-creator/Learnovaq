import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { Modal } from './Modal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return { isInstallable: !!deferredPrompt, isInstalled, isIOS, install };
}

export const PWAInstallButton: React.FC<{ variant?: 'light' | 'dark' }> = ({ variant = 'light' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  const cls =
    variant === 'dark'
      ? 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white border border-white/25 rounded-md hover:bg-white/10 transition-colors whitespace-nowrap shrink-0'
      : 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0B1F3A] border border-slate-300 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0';

  if (isInstallable) {
    return (
      <button type="button" onClick={install} className={cls}>
        <Download className="w-3.5 h-3.5" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button type="button" onClick={() => setShowIOSGuide(true)} className={cls}>
          <Download className="w-3.5 h-3.5" />
          Install App
        </button>
        <Modal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} title="Install LEARNOVAQ on iPhone or iPad">
          <p className="text-sm text-slate-600 leading-relaxed">
            Install LEARNOVAQ for faster launch and offline access to downloaded study materials:
          </p>
          <ol className="mt-4 space-y-2 text-sm text-slate-700 list-decimal pl-5">
            <li>Tap the Share button in the Safari toolbar.</li>
            <li>Scroll down and tap Add to Home Screen.</li>
            <li>Confirm by tapping Add.</li>
          </ol>
          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="px-4 py-2 text-sm font-medium text-white bg-[#0B1F3A] rounded-md hover:bg-[#122B4E]"
            >
              Done
            </button>
          </div>
        </Modal>
      </>
    );
  }

  return null;
};
