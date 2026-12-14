'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import {
  LayoutDashboard,
  Boxes,
  FileText,
  AlertTriangle,
  Building2,
  Download,
  Wifi,
  WifiOff,
  Sparkles,
} from 'lucide-react';

export function MobileBottomNav() {
  const {
    activeTab,
    setActiveTab,
    currentUser,
    isOnline,
    isInstallable,
    isInstalled,
    setIsInstallModalOpen,
    setIsOfflineModalOpen,
  } = useApp();

  const isVendor = currentUser.role === 'VENDOR_REPRESENTATIVE';

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E2E5E9] px-2 shadow-elevated"
      style={{ paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom, 0px))', paddingTop: '0.4rem' }}
      aria-label="Mobile Bottom Navigation"
    >
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {/* 1. Dashboard / Portal Home */}
        <button
          onClick={() => setActiveTab(isVendor ? 'vendor-home' : 'dashboard')}
          className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-md transition-colors min-h-[44px] ${
            activeTab === 'dashboard' || activeTab === 'vendor-home'
              ? 'text-[#FF000F] font-bold'
              : 'text-[#626B76] hover:text-[#17191D]'
          }`}
        >
          <LayoutDashboard className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] tracking-tight">{isVendor ? 'Portal' : 'Command'}</span>
        </button>

        {/* 2. Purchase Orders */}
        <button
          onClick={() => setActiveTab('pos')}
          className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-md transition-colors min-h-[44px] ${
            activeTab === 'pos' || activeTab === 'po-detail'
              ? 'text-[#FF000F] font-bold'
              : 'text-[#626B76] hover:text-[#17191D]'
          }`}
        >
          <FileText className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] tracking-tight">POs</span>
        </button>

        {/* 3. Exceptions & Approvals */}
        <button
          onClick={() => setActiveTab('concerns')}
          className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-md transition-colors min-h-[44px] ${
            activeTab === 'concerns'
              ? 'text-[#FF000F] font-bold'
              : 'text-[#626B76] hover:text-[#17191D]'
          }`}
        >
          <AlertTriangle className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] tracking-tight">Exceptions</span>
        </button>

        {/* 4. My Actions (ABB) / Communication (Vendor) */}
        {isVendor ? (
          <button
            onClick={() => setActiveTab('communication')}
            className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-md transition-colors min-h-[44px] ${
              activeTab === 'communication'
                ? 'text-[#FF000F] font-bold'
                : 'text-[#626B76] hover:text-[#17191D]'
            }`}
          >
            <Boxes className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Messages</span>
          </button>
        ) : (
          <button
            onClick={() => setActiveTab('actions')}
            className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-md transition-colors min-h-[44px] ${
              activeTab === 'actions'
                ? 'text-[#FF000F] font-bold'
                : 'text-[#626B76] hover:text-[#17191D]'
            }`}
          >
            <Building2 className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Actions</span>
          </button>
        )}

        {/* 5. PWA Install / Offline Status */}
        <button
          onClick={() => {
            if (!isOnline) {
              setIsOfflineModalOpen(true);
            } else {
              setIsInstallModalOpen(true);
            }
          }}
          className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-md transition-colors min-h-[44px] ${
            !isOnline
              ? 'text-[#B7791F] font-bold'
              : isInstallable
              ? 'text-[#FF000F] font-bold'
              : 'text-[#626B76] hover:text-[#17191D]'
          }`}
        >
          {!isOnline ? (
            <WifiOff className="w-5 h-5 mb-0.5 text-[#B7791F]" />
          ) : isInstallable ? (
            <Download className="w-5 h-5 mb-0.5 text-[#FF000F]" />
          ) : (
            <Wifi className="w-5 h-5 mb-0.5 text-[#16834A]" />
          )}
          <span className="text-[10px] tracking-tight">
            {!isOnline ? 'Offline' : isInstalled ? 'Installed' : 'PWA App'}
          </span>
        </button>
      </div>
    </nav>
  );
}
