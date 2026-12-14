'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Vendor, MaterialLine, PurchaseOrder } from '@/domain/types';

export type ActiveTab = 
  | 'dashboard'
  | 'actions'
  | 'pos'
  | 'po-detail'
  | 'material-detail'
  | 'vendors'
  | 'vendor-detail'
  | 'concerns'
  | 'reports'
  | 'settings'
  | 'performance'
  | 'communication'
  | 'audit'
  | 'vendor-home';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface AppContextType {
  isAuthenticated: boolean;
  currentUser: User;
  setCurrentUser: (user: User) => void;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  selectedVendorId: string | null;
  setSelectedVendorId: (id: string | null) => void;
  selectedMaterialLineId: string | null;
  setSelectedMaterialLineId: (id: string | null) => void;
  selectedPoId: string | null;
  setSelectedPoId: (id: string | null) => void;
  refreshTrigger: number;
  triggerRefresh: () => void;
  isImportModalOpen: boolean;
  setIsImportModalOpen: (open: boolean) => void;
  notification: { message: string; type: 'success' | 'error' | 'info' } | null;
  showNotification: (message: string, type?: 'success' | 'error' | 'info') => void;
  navigateToVendor: (vendorId: string) => void;
  navigateToMaterial: (materialLineId: string) => void;
  navigateToPo: (poId: string) => void;
  resetDatabase: () => Promise<void>;

  // PWA State & Capabilities
  isOnline: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  promptInstall: () => void;
  isInstallModalOpen: boolean;
  setIsInstallModalOpen: (open: boolean) => void;
  isOfflineModalOpen: boolean;
  setIsOfflineModalOpen: (open: boolean) => void;
  swRegistration: ServiceWorkerRegistration | null;
  hasSwUpdate: boolean;
  updateApp: () => void;

  // Modals & Navigation
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  isSearchModalOpen: boolean;
  setIsSearchModalOpen: (open: boolean) => void;
  isChatbotOpen: boolean;
  setIsChatbotOpen: (open: boolean) => void;
  logout: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<User>({
    id: 'user-abb-ops',
    name: 'Elena Rostova',
    email: 'elena.rostova@ch.abb.com',
    role: 'ABB_OPERATIONS',
    department: 'Robotics Global Sourcing',
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [selectedVendorId, setSelectedVendorId] = useState<string | null>(null);
  const [selectedMaterialLineId, setSelectedMaterialLineId] = useState<string | null>(null);
  const [selectedPoId, setSelectedPoId] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Master Spec Modals
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(true);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);

  // PWA States
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstallable, setIsInstallable] = useState<boolean>(false);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState<boolean>(false);
  const [isOfflineModalOpen, setIsOfflineModalOpen] = useState<boolean>(false);
  const [swRegistration, setSwRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [hasSwUpdate, setHasSwUpdate] = useState<boolean>(false);

  const triggerRefresh = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  const showNotification = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  }, []);

  // PWA: Service Worker Registration & Lifecycle
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Check initial online status
    setIsOnline(navigator.onLine);

    const handleOnline = () => {
      setIsOnline(true);
      showNotification('Network connection restored. Enterprise telemetry online.', 'info');
    };

    const handleOffline = () => {
      setIsOnline(false);
      showNotification('Network offline. Transactions paused to safeguard ERP integrity.', 'error');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Check if already running in standalone display mode
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      document.referrer.includes('android-app://');

    if (isStandalone) {
      setIsInstalled(true);
      setIsInstallable(false);
    }

    // Capture beforeinstallprompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsInstallable(true);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setIsInstallable(false);
      setDeferredPrompt(null);
      showNotification('ABB PO Command Center successfully installed as a native app!', 'success');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Register Service Worker
    const registerSW = () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker
          .register('/sw.js')
          .then((reg) => {
            setSwRegistration(reg);
            console.log('[PWA] Service Worker registered successfully with scope:', reg.scope);

            // Listen for waiting worker (update available)
            if (reg.waiting) {
              setHasSwUpdate(true);
            }

            reg.addEventListener('updatefound', () => {
              const newWorker = reg.installing;
              if (newWorker) {
                newWorker.addEventListener('statechange', () => {
                  if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    setHasSwUpdate(true);
                    showNotification('New ABB PO Command Center update available. Reload to apply.', 'info');
                  }
                });
              }
            });
          })
          .catch((err) => {
            console.warn('[PWA] Service Worker registration info:', err);
          });
      }
    };

    if (document.readyState === 'complete') {
      registerSW();
    } else {
      window.addEventListener('load', registerSW);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [showNotification]);

  // Trigger Install flow
  const promptInstall = useCallback(() => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choiceResult) => {
        if (choiceResult.outcome === 'accepted') {
          console.log('[PWA] User accepted installation prompt');
          setIsInstalled(true);
          setIsInstallable(false);
        } else {
          console.log('[PWA] User dismissed installation prompt');
        }
        setDeferredPrompt(null);
      });
    } else {
      // If browser doesn't support direct programmatic prompt (e.g. iOS Safari or desktop browser), show guidance modal
      setIsInstallModalOpen(true);
    }
  }, [deferredPrompt]);

  const updateApp = useCallback(() => {
    if (swRegistration && swRegistration.waiting) {
      swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
      window.location.reload();
    }
  }, [swRegistration]);

  // When switching between ABB and Vendor roles, adjust the default tab appropriately
  const handleSetCurrentUser = useCallback((user: User) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    if (user.role === 'VENDOR_REPRESENTATIVE') {
      setActiveTab('vendor-home');
      setSelectedVendorId(user.vendorId || 'vendor-xyz');
    } else {
      setActiveTab('dashboard');
    }
  }, []);

  const navigateToVendor = useCallback((vendorId: string) => {
    setSelectedVendorId(vendorId);
    setActiveTab('vendor-detail');
  }, []);

  const navigateToMaterial = useCallback((materialLineId: string) => {
    setSelectedMaterialLineId(materialLineId);
    setActiveTab('material-detail');
  }, []);

  const navigateToPo = useCallback((poId: string) => {
    setSelectedPoId(poId);
    setActiveTab('po-detail');
  }, []);

  const resetDatabase = useCallback(async () => {
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        showNotification('Database successfully restored to original demo seeds.', 'success');
        triggerRefresh();
        setActiveTab('dashboard');
      }
    } catch {
      showNotification('Failed to reset database.', 'error');
    }
  }, [showNotification, triggerRefresh]);

  const logout = useCallback(() => {
    setIsAuthModalOpen(true);
    showNotification('Logged out of session. Select user or authenticate to proceed.', 'info');
  }, [showNotification]);

  return (
    <AppContext.Provider
      value={{
        isAuthenticated,
        currentUser,
        setCurrentUser: handleSetCurrentUser,
        activeTab,
        setActiveTab,
        selectedVendorId,
        setSelectedVendorId,
        selectedMaterialLineId,
        setSelectedMaterialLineId,
        selectedPoId,
        setSelectedPoId,
        refreshTrigger,
        triggerRefresh,
        isImportModalOpen,
        setIsImportModalOpen,
        notification,
        showNotification,
        navigateToVendor,
        navigateToMaterial,
        navigateToPo,
        resetDatabase,

        // PWA
        isOnline,
        isInstallable,
        isInstalled,
        promptInstall,
        isInstallModalOpen,
        setIsInstallModalOpen,
        isOfflineModalOpen,
        setIsOfflineModalOpen,
        swRegistration,
        hasSwUpdate,
        updateApp,

        // Modals & Navigation
        isAuthModalOpen,
        setIsAuthModalOpen,
        isSearchModalOpen,
        setIsSearchModalOpen,
        isChatbotOpen,
        setIsChatbotOpen,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
