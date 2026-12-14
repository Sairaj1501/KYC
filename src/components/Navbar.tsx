'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { AppNotification } from '@/domain/types';
import {
  Boxes,
  Building2,
  FileSpreadsheet,
  FileText,
  AlertTriangle,
  History,
  RotateCcw,
  UserCheck,
  Layers,
  Menu,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
  Download,
  Wifi,
  WifiOff,
  Sparkles,
  Bell,
  Check,
} from 'lucide-react';

export function Navbar() {
  const {
    currentUser,
    activeTab,
    setActiveTab,
    setIsImportModalOpen,
    resetDatabase,
    notification,
    showNotification,
    isOnline,
    isInstallable,
    isInstalled,
    promptInstall,
    setIsInstallModalOpen,
    setIsOfflineModalOpen,
    setIsAuthModalOpen,
    hasSwUpdate,
    updateApp,
    refreshTrigger,
  } = useApp();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notificationsList, setNotificationsList] = useState<AppNotification[]>([]);

  // Fetch real in-app notifications
  useEffect(() => {
    fetch(`/api/notifications?userId=${currentUser.id}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          setNotificationsList(res.data);
        }
      })
      .catch((err) => console.error('Error fetching notifications:', err));
  }, [currentUser.id, refreshTrigger]);

  const unreadCount = notificationsList.filter((n) => !n.isRead).length;

  const handleMarkAsRead = async (notifId: string, linkTab?: string) => {
    try {
      await fetch(`/api/notifications/${notifId}/read`, { method: 'POST' });
      setNotificationsList((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, isRead: true } : n))
      );
      if (linkTab) {
        setActiveTab(linkTab as typeof activeTab);
        setIsNotifOpen(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    const unread = notificationsList.filter((n) => !n.isRead);
    await Promise.all(
      unread.map((n) => fetch(`/api/notifications/${n.id}/read`, { method: 'POST' }))
    );
    setNotificationsList((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const isAbbUser = currentUser.role !== 'VENDOR_REPRESENTATIVE';

  const handleNavClick = (tab: typeof activeTab) => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E2E5E9] shadow-subtle">
      {/* PWA Update Banner if new version cached */}
      {hasSwUpdate && (
        <div className="bg-[#17191D] text-white px-4 py-2 text-xs flex items-center justify-between border-b border-[#202124]">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-[#FF000F] animate-pulse" />
            <span className="font-semibold">New ABB PO Command Center release cached and ready!</span>
          </div>
          <button
            onClick={updateApp}
            className="px-2.5 py-1 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white text-[11px] font-bold shadow-2xs transition"
          >
            Apply & Reload
          </button>
        </div>
      )}

      {/* Top Telemetry & Persona Strip */}
      <div className="px-4 lg:px-6 py-1.5 bg-[#F8F9FA] border-b border-[#E2E5E9] flex flex-wrap items-center justify-between text-xs text-[#626B76]">
        {/* Left: System Status & PWA Network State */}
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setIsOfflineModalOpen(true)}
            className="flex items-center space-x-1.5 font-mono text-[11px] hover:text-[#17191D] transition-colors"
            title="Click to inspect offline telemetry guardrails"
          >
            {isOnline ? (
              <>
                <span className="w-2 h-2 rounded-full bg-[#16834A] animate-pulse"></span>
                <span className="font-semibold text-[#17191D]">SAP S/4HANA GATEWAY</span>
                <span className="text-[#94A3B8]">·</span>
                <span className="text-[#16834A] font-medium hidden sm:inline">ONLINE & SYNCED</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-[#B7791F] animate-ping"></span>
                <span className="font-semibold text-[#B7791F]">OFFLINE MODE</span>
                <span className="text-[#94A3B8]">·</span>
                <span className="text-[#B7791F] font-medium hidden sm:inline">DATA SYNC PAUSED</span>
              </>
            )}
          </button>

          <span className="hidden sm:inline text-[#CBD5E1]">|</span>
          <span className="hidden md:inline text-[11px] text-[#626B76]">
            Industrial PO Portfolio & Lifecycle Verification
          </span>
        </div>

        {/* Right: Persona Switcher, PWA Status & Demo Control */}
        <div className="flex items-center space-x-2.5 mt-1 sm:mt-0">
          {/* PWA Badge or Trigger */}
          {isInstalled ? (
            <span
              onClick={() => setIsInstallModalOpen(true)}
              className="cursor-pointer hidden sm:inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-[#EBF7EE] text-[#16834A] border border-[#BCE3C8] text-[10px] font-mono font-semibold"
              title="Running in Standalone Progressive Web App Mode"
            >
              <CheckCircle2 className="w-3 h-3 text-[#16834A]" />
              <span>PWA STANDALONE</span>
            </span>
          ) : (
            <button
              onClick={() => setIsInstallModalOpen(true)}
              className="hidden sm:inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-white hover:bg-[#F5F6F8] text-[#17191D] border border-[#CBD5E1] hover:border-[#FF000F] text-[10px] font-bold transition-colors shadow-2xs"
              title="Install ABB PO Command Center as an App"
            >
              <Download className="w-3 h-3 text-[#FF000F]" />
              <span>INSTALL APP</span>
            </button>
          )}

          <div>
            <button
              onClick={() => setIsAuthModalOpen(true)}
              className="flex items-center space-x-2 px-2.5 py-1 rounded bg-white hover:bg-[#F5F6F8] text-[#17191D] border border-[#E2E5E9] hover:border-[#CBD5E1] transition shadow-xs text-xs font-medium"
              title="Sign in to another workspace"
            >
              <div className="w-5 h-5 rounded-full bg-[#17191D] text-white flex items-center justify-center font-bold text-[10px]">
                {currentUser.name.charAt(0)}
              </div>
              <span className="font-semibold text-[#17191D]">{currentUser.name}</span>
              <span
                className={`text-[9.5px] px-1.5 py-0.5 rounded font-mono font-bold tracking-tight ${
                  currentUser.role === 'VENDOR_REPRESENTATIVE'
                    ? 'bg-[#EBF5FB] text-[#0058A8] border border-[#BAE6FD]'
                    : currentUser.role === 'ABB_QUALITY'
                    ? 'bg-[#F5F3FF] text-[#7C3AED] border border-[#DDD6FE]'
                    : 'bg-[#FFF5F5] text-[#FF000F] border border-[#FECACA]'
                }`}
              >
                {currentUser.role === 'VENDOR_REPRESENTATIVE'
                  ? 'SUPPLIER'
                  : currentUser.role === 'ABB_QUALITY'
                  ? 'ABB QUALITY'
                  : 'ABB OPERATIONS'}
              </span>
            </button>
          </div>

          <button
            onClick={resetDatabase}
            className="p-1 rounded text-[#626B76] hover:text-[#17191D] hover:bg-[#E2E5E9] transition"
            title="Reset database to initial demo state"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Industrial Brand & Architectural Navigation Bar */}
      <div className="px-4 lg:px-6 py-2.5 flex items-center justify-between">
        {/* Left: ABB Logo & Title */}
        <div className="flex items-center space-x-4 sm:space-x-8">
          <div
            onClick={() => setActiveTab(isAbbUser ? 'dashboard' : 'vendor-home')}
            className="flex items-center space-x-3 cursor-pointer group"
          >
            {/* Authentic ABB Red Square Brand Mark */}
            <div className="w-8 h-8 rounded-sm bg-[#FF000F] text-white flex items-center justify-center font-black tracking-tighter text-sm select-none shadow-xs group-hover:bg-[#D9000D] transition-colors">
              ABB
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="font-black text-sm tracking-tight text-[#17191D]">
                  PO Command Center
                </span>
                <span className="text-[9px] font-mono px-1.5 py-0.2 bg-[#17191D] text-white rounded font-bold tracking-wider">
                  PWA
                </span>
              </div>
              <div className="text-[10px] text-[#626B76] font-medium tracking-wide">
                {isAbbUser ? 'Operations Command' : 'Supplier Extranet Portal'}
              </div>
            </div>
          </div>

          {/* Architectural Desktop Navigation Tabs */}
          <nav className="hidden xl:flex items-center space-x-0.5 border-l border-[#E2E5E9] pl-4 h-8 overflow-x-auto">
            {isAbbUser ? (
              <>
                <button
                  onClick={() => handleNavClick('dashboard')}
                  className={`h-full px-2.5 py-1 text-xs font-semibold flex items-center space-x-1.5 transition border-b-2 whitespace-nowrap ${
                    activeTab === 'dashboard'
                      ? 'border-[#FF000F] text-[#17191D] bg-[#FFF5F5]/50'
                      : 'border-transparent text-[#626B76] hover:text-[#17191D] hover:bg-[#F8F9FA]'
                  }`}
                >
                  <Layers className={`w-3.5 h-3.5 ${activeTab === 'dashboard' ? 'text-[#FF000F]' : 'text-[#626B76]'}`} />
                  <span>Dashboard</span>
                </button>

                <button
                  onClick={() => handleNavClick('actions')}
                  className={`h-full px-2.5 py-1 text-xs font-semibold flex items-center space-x-1.5 transition border-b-2 whitespace-nowrap ${
                    activeTab === 'actions'
                      ? 'border-[#FF000F] text-[#17191D] bg-[#FFF5F5]/50'
                      : 'border-transparent text-[#626B76] hover:text-[#17191D] hover:bg-[#F8F9FA]'
                  }`}
                >
                  <UserCheck className={`w-3.5 h-3.5 ${activeTab === 'actions' ? 'text-[#FF000F]' : 'text-[#626B76]'}`} />
                  <span>My Actions</span>
                </button>

                <button
                  onClick={() => handleNavClick('pos')}
                  className={`h-full px-2.5 py-1 text-xs font-semibold flex items-center space-x-1.5 transition border-b-2 whitespace-nowrap ${
                    activeTab === 'pos' || activeTab === 'po-detail'
                      ? 'border-[#FF000F] text-[#17191D] bg-[#FFF5F5]/50'
                      : 'border-transparent text-[#626B76] hover:text-[#17191D] hover:bg-[#F8F9FA]'
                  }`}
                >
                  <FileText className={`w-3.5 h-3.5 ${activeTab === 'pos' || activeTab === 'po-detail' ? 'text-[#FF000F]' : 'text-[#626B76]'}`} />
                  <span>Orders</span>
                </button>

                <button
                  onClick={() => handleNavClick('concerns')}
                  className={`h-full px-2.5 py-1 text-xs font-semibold flex items-center space-x-1.5 transition border-b-2 whitespace-nowrap ${
                    activeTab === 'concerns'
                      ? 'border-[#FF000F] text-[#17191D] bg-[#FFF5F5]/50'
                      : 'border-transparent text-[#626B76] hover:text-[#17191D] hover:bg-[#F8F9FA]'
                  }`}
                >
                  <AlertTriangle className={`w-3.5 h-3.5 ${activeTab === 'concerns' ? 'text-[#FF000F]' : 'text-[#626B76]'}`} />
                  <span>Concerns</span>
                </button>

                <button
                  onClick={() => handleNavClick('performance')}
                  className={`h-full px-2.5 py-1 text-xs font-semibold flex items-center space-x-1.5 transition border-b-2 whitespace-nowrap ${
                    activeTab === 'performance'
                      ? 'border-[#FF000F] text-[#17191D] bg-[#FFF5F5]/50'
                      : 'border-transparent text-[#626B76] hover:text-[#17191D] hover:bg-[#F8F9FA]'
                  }`}
                >
                  <Building2 className={`w-3.5 h-3.5 ${activeTab === 'performance' ? 'text-[#FF000F]' : 'text-[#626B76]'}`} />
                  <span>Vendor Performance</span>
                </button>

                <button
                  onClick={() => handleNavClick('communication')}
                  className={`h-full px-2.5 py-1 text-xs font-semibold flex items-center space-x-1.5 transition border-b-2 whitespace-nowrap ${
                    activeTab === 'communication'
                      ? 'border-[#FF000F] text-[#17191D] bg-[#FFF5F5]/50'
                      : 'border-transparent text-[#626B76] hover:text-[#17191D] hover:bg-[#F8F9FA]'
                  }`}
                >
                  <Boxes className={`w-3.5 h-3.5 ${activeTab === 'communication' ? 'text-[#FF000F]' : 'text-[#626B76]'}`} />
                  <span>Communication</span>
                </button>

                <button
                  onClick={() => handleNavClick('reports')}
                  className={`h-full px-2.5 py-1 text-xs font-semibold flex items-center space-x-1.5 transition border-b-2 whitespace-nowrap ${
                    activeTab === 'reports'
                      ? 'border-[#FF000F] text-[#17191D] bg-[#FFF5F5]/50'
                      : 'border-transparent text-[#626B76] hover:text-[#17191D] hover:bg-[#F8F9FA]'
                  }`}
                >
                  <FileSpreadsheet className={`w-3.5 h-3.5 ${activeTab === 'reports' ? 'text-[#FF000F]' : 'text-[#626B76]'}`} />
                  <span>Reports</span>
                </button>

                <button
                  onClick={() => handleNavClick('settings')}
                  className={`h-full px-2.5 py-1 text-xs font-semibold flex items-center space-x-1.5 transition border-b-2 whitespace-nowrap ${
                    activeTab === 'settings'
                      ? 'border-[#FF000F] text-[#17191D] bg-[#FFF5F5]/50'
                      : 'border-transparent text-[#626B76] hover:text-[#17191D] hover:bg-[#F8F9FA]'
                  }`}
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${activeTab === 'settings' ? 'text-[#FF000F]' : 'text-[#626B76]'}`} />
                  <span>Settings</span>
                </button>

                <button
                  onClick={() => handleNavClick('audit')}
                  className={`h-full px-2.5 py-1 text-xs font-semibold flex items-center space-x-1.5 transition border-b-2 whitespace-nowrap ${
                    activeTab === 'audit'
                      ? 'border-[#FF000F] text-[#17191D] bg-[#FFF5F5]/50'
                      : 'border-transparent text-[#626B76] hover:text-[#17191D] hover:bg-[#F8F9FA]'
                  }`}
                >
                  <History className={`w-3.5 h-3.5 ${activeTab === 'audit' ? 'text-[#FF000F]' : 'text-[#626B76]'}`} />
                  <span>Audit</span>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => handleNavClick('vendor-home')}
                  className={`h-full px-3 py-1 text-xs font-semibold flex items-center space-x-1.5 transition border-b-2 whitespace-nowrap ${
                    activeTab === 'vendor-home'
                      ? 'border-[#FF000F] text-[#17191D] bg-[#FFF5F5]/50'
                      : 'border-transparent text-[#626B76] hover:text-[#17191D] hover:bg-[#F8F9FA]'
                  }`}
                >
                  <Boxes className={`w-3.5 h-3.5 ${activeTab === 'vendor-home' ? 'text-[#FF000F]' : 'text-[#626B76]'}`} />
                  <span>My Deliveries</span>
                </button>

                <button
                  onClick={() => handleNavClick('pos')}
                  className={`h-full px-3 py-1 text-xs font-semibold flex items-center space-x-1.5 transition border-b-2 whitespace-nowrap ${
                    activeTab === 'pos' || activeTab === 'po-detail'
                      ? 'border-[#FF000F] text-[#17191D] bg-[#FFF5F5]/50'
                      : 'border-transparent text-[#626B76] hover:text-[#17191D] hover:bg-[#F8F9FA]'
                  }`}
                >
                  <FileText className={`w-3.5 h-3.5 ${activeTab === 'pos' || activeTab === 'po-detail' ? 'text-[#FF000F]' : 'text-[#626B76]'}`} />
                  <span>My Orders</span>
                </button>

                <button
                  onClick={() => handleNavClick('concerns')}
                  className={`h-full px-3 py-1 text-xs font-semibold flex items-center space-x-1.5 transition border-b-2 whitespace-nowrap ${
                    activeTab === 'concerns'
                      ? 'border-[#FF000F] text-[#17191D] bg-[#FFF5F5]/50'
                      : 'border-transparent text-[#626B76] hover:text-[#17191D] hover:bg-[#F8F9FA]'
                  }`}
                >
                  <AlertTriangle className={`w-3.5 h-3.5 ${activeTab === 'concerns' ? 'text-[#FF000F]' : 'text-[#626B76]'}`} />
                  <span>Raise & Track Concerns</span>
                </button>

                <button
                  onClick={() => handleNavClick('communication')}
                  className={`h-full px-3 py-1 text-xs font-semibold flex items-center space-x-1.5 transition border-b-2 whitespace-nowrap ${
                    activeTab === 'communication'
                      ? 'border-[#FF000F] text-[#17191D] bg-[#FFF5F5]/50'
                      : 'border-transparent text-[#626B76] hover:text-[#17191D] hover:bg-[#F8F9FA]'
                  }`}
                >
                  <Boxes className={`w-3.5 h-3.5 ${activeTab === 'communication' ? 'text-[#FF000F]' : 'text-[#626B76]'}`} />
                  <span>Direct Communication</span>
                </button>
              </>
            )}
          </nav>
        </div>

        {/* Primary Action Button, Search, Chatbot & Mobile Menu Toggle */}
        <div className="flex items-center space-x-2">
          {/* Universal Search Trigger */}
          <button
            onClick={() => useApp().setIsSearchModalOpen(true)}
            className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-md bg-[#F5F6F8] hover:bg-[#EDF0F3] text-[#626B76] hover:text-[#17191D] border border-[#E2E5E9] text-xs transition shadow-2xs"
            title="Search POs, Vendors, Materials, or Concerns (Ctrl+K)"
          >
            <span className="text-[12px]">🔍</span>
            <span className="hidden lg:inline text-[11px] font-medium text-[#626B76]">Universal Search...</span>
            <kbd className="hidden sm:inline px-1 py-0.2 rounded bg-white border border-[#CBD5E1] text-[9px] font-mono text-[#94A3B8]">
              ⌘K
            </kbd>
          </button>

          {/* Chatbot Grounded Assistant Trigger */}
          <button
            onClick={() => useApp().setIsChatbotOpen(true)}
            className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-md bg-[#FFF5F5] hover:bg-[#FEE2E2] text-[#FF000F] border border-[#FECACA] text-xs font-bold transition shadow-2xs"
            title="Ask ABB KYC Grounded Assistant"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FF000F]" />
            <span className="hidden sm:inline text-[11px]">Assistant</span>
          </button>

          {/* In-App Notifications Bell with Unread Badge & Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="relative p-1.5 rounded-md bg-[#F5F6F8] hover:bg-[#EDF0F3] text-[#17191D] border border-[#E2E5E9] hover:border-[#CBD5E1] transition shadow-2xs"
              title="Operational Notifications & Reminders"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4 text-[#17191D]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FF000F] text-white font-mono text-[9px] font-bold flex items-center justify-center animate-pulse">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {isNotifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#E2E5E9] rounded-lg shadow-elevated py-2 z-50 animate-in fade-in-50 duration-100 abb-indicator-top">
                <div className="px-3 py-2 border-b border-[#E2E5E9] flex items-center justify-between bg-[#F8F9FA]">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-xs font-bold text-[#17191D] uppercase tracking-wider font-mono">
                      Notifications ({unreadCount} unread)
                    </span>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-[10px] text-[#0058A8] hover:underline font-semibold"
                    >
                      Mark all as read
                    </button>
                  )}
                </div>

                <div className="divide-y divide-[#EDF0F3] max-h-80 overflow-y-auto">
                  {notificationsList.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#626B76]">
                      No notifications at this time.
                    </div>
                  ) : (
                    notificationsList.map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => handleMarkAsRead(notif.id, notif.linkTab)}
                        className={`p-3 text-xs cursor-pointer hover:bg-[#F8FAFC] transition flex items-start space-x-2.5 ${
                          !notif.isRead ? 'bg-[#FFF5F5]/40 border-l-2 border-l-[#FF000F]' : 'border-l-2 border-l-transparent'
                        }`}
                      >
                        <div className="mt-0.5">
                          {notif.type === 'CRITICAL' ? (
                            <AlertCircle className="w-4 h-4 text-[#D92D20]" />
                          ) : notif.type === 'WARNING' ? (
                            <AlertTriangle className="w-4 h-4 text-[#B7791F]" />
                          ) : notif.type === 'SUCCESS' ? (
                            <CheckCircle2 className="w-4 h-4 text-[#16834A]" />
                          ) : (
                            <Info className="w-4 h-4 text-[#0058A8]" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-[#17191D] truncate">{notif.title}</span>
                            <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-[#F1F5F9] text-[#475569] font-bold">
                              {notif.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#626B76] mt-0.5 line-clamp-2 leading-relaxed">
                            {notif.message}
                          </p>
                          <div className="text-[9.5px] text-[#94A3B8] font-mono mt-1">
                            {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {isAbbUser && (
            <button
              onClick={() => setIsImportModalOpen(true)}
              className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 rounded bg-[#17191D] hover:bg-[#202124] text-white text-xs font-semibold shadow-xs transition active:scale-95 border border-[#17191D]"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#16834A]" />
              <span className="hidden xl:inline">Excel Import</span>
            </button>
          )}

          {/* Auth Switcher / Login */}
          <button
            onClick={() => setIsAuthModalOpen(true)}
            className="flex items-center space-x-1 px-2.5 py-1.5 rounded bg-white hover:bg-[#F5F6F8] text-[#17191D] border border-[#CBD5E1] hover:border-[#17191D] text-xs font-semibold transition"
            title="Access Control & Login"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#626B76]" />
            <span className="hidden md:inline text-[11px]">Login</span>
          </button>

          {activeTab === 'material-detail' && (
            <button
              onClick={() => setActiveTab(isAbbUser ? 'dashboard' : 'vendor-home')}
              className="text-xs text-[#626B76] hover:text-[#17191D] px-2 py-1 rounded bg-[#F8F9FA] hover:bg-[#EDF0F3] border border-[#E2E5E9] font-medium transition"
            >
              Back
            </button>
          )}

          {/* Mobile hamburger button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="xl:hidden p-1.5 rounded text-[#626B76] hover:text-[#17191D] hover:bg-[#F5F6F8]"
            aria-label="Toggle navigation menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="xl:hidden bg-white border-t border-[#E2E5E9] px-4 py-3 space-y-1 shadow-elevated animate-in slide-in-from-top-2 max-h-[80vh] overflow-y-auto">
          {isAbbUser ? (
            <>
              <button
                onClick={() => handleNavClick('dashboard')}
                className={`w-full text-left px-3 py-2 rounded text-xs font-semibold flex items-center space-x-2 ${
                  activeTab === 'dashboard'
                    ? 'bg-[#FFF5F5] text-[#FF000F] font-bold border-l-2 border-[#FF000F]'
                    : 'text-[#17191D] hover:bg-[#F5F6F8]'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Dashboard</span>
              </button>
              <button
                onClick={() => handleNavClick('actions')}
                className={`w-full text-left px-3 py-2 rounded text-xs font-semibold flex items-center space-x-2 ${
                  activeTab === 'actions'
                    ? 'bg-[#FFF5F5] text-[#FF000F] font-bold border-l-2 border-[#FF000F]'
                    : 'text-[#17191D] hover:bg-[#F5F6F8]'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                <span>My Actions Queue</span>
              </button>
              <button
                onClick={() => handleNavClick('pos')}
                className={`w-full text-left px-3 py-2 rounded text-xs font-semibold flex items-center space-x-2 ${
                  activeTab === 'pos' || activeTab === 'po-detail'
                    ? 'bg-[#FFF5F5] text-[#FF000F] font-bold border-l-2 border-[#FF000F]'
                    : 'text-[#17191D] hover:bg-[#F5F6F8]'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Purchase Orders</span>
              </button>
              <button
                onClick={() => handleNavClick('concerns')}
                className={`w-full text-left px-3 py-2 rounded text-xs font-semibold flex items-center space-x-2 ${
                  activeTab === 'concerns'
                    ? 'bg-[#FFF5F5] text-[#FF000F] font-bold border-l-2 border-[#FF000F]'
                    : 'text-[#17191D] hover:bg-[#F5F6F8]'
                }`}
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Concerns & Exceptions</span>
              </button>
              <button
                onClick={() => handleNavClick('performance')}
                className={`w-full text-left px-3 py-2 rounded text-xs font-semibold flex items-center space-x-2 ${
                  activeTab === 'performance'
                    ? 'bg-[#FFF5F5] text-[#FF000F] font-bold border-l-2 border-[#FF000F]'
                    : 'text-[#17191D] hover:bg-[#F5F6F8]'
                }`}
              >
                <Building2 className="w-4 h-4" />
                <span>Vendor Performance (OTIF)</span>
              </button>
              <button
                onClick={() => handleNavClick('communication')}
                className={`w-full text-left px-3 py-2 rounded text-xs font-semibold flex items-center space-x-2 ${
                  activeTab === 'communication'
                    ? 'bg-[#FFF5F5] text-[#FF000F] font-bold border-l-2 border-[#FF000F]'
                    : 'text-[#17191D] hover:bg-[#F5F6F8]'
                }`}
              >
                <Boxes className="w-4 h-4" />
                <span>Communication Hub</span>
              </button>
              <button
                onClick={() => handleNavClick('reports')}
                className={`w-full text-left px-3 py-2 rounded text-xs font-semibold flex items-center space-x-2 ${
                  activeTab === 'reports'
                    ? 'bg-[#FFF5F5] text-[#FF000F] font-bold border-l-2 border-[#FF000F]'
                    : 'text-[#17191D] hover:bg-[#F5F6F8]'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Executive Reports & Export</span>
              </button>
              <button
                onClick={() => handleNavClick('settings')}
                className={`w-full text-left px-3 py-2 rounded text-xs font-semibold flex items-center space-x-2 ${
                  activeTab === 'settings'
                    ? 'bg-[#FFF5F5] text-[#FF000F] font-bold border-l-2 border-[#FF000F]'
                    : 'text-[#17191D] hover:bg-[#F5F6F8]'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
                <span>Operational Settings</span>
              </button>
              <button
                onClick={() => handleNavClick('audit')}
                className={`w-full text-left px-3 py-2 rounded text-xs font-semibold flex items-center space-x-2 ${
                  activeTab === 'audit'
                    ? 'bg-[#FFF5F5] text-[#FF000F] font-bold border-l-2 border-[#FF000F]'
                    : 'text-[#17191D] hover:bg-[#F5F6F8]'
                }`}
              >
                <History className="w-4 h-4" />
                <span>Audit Trail Ledger</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => handleNavClick('vendor-home')}
                className={`w-full text-left px-3 py-2 rounded text-xs font-semibold flex items-center space-x-2 ${
                  activeTab === 'vendor-home'
                    ? 'bg-[#FFF5F5] text-[#FF000F] font-bold border-l-2 border-[#FF000F]'
                    : 'text-[#17191D] hover:bg-[#F5F6F8]'
                }`}
              >
                <Boxes className="w-4 h-4" />
                <span>My Assigned Deliveries</span>
              </button>
              <button
                onClick={() => handleNavClick('pos')}
                className={`w-full text-left px-3 py-2 rounded text-xs font-semibold flex items-center space-x-2 ${
                  activeTab === 'pos' || activeTab === 'po-detail'
                    ? 'bg-[#FFF5F5] text-[#FF000F] font-bold border-l-2 border-[#FF000F]'
                    : 'text-[#17191D] hover:bg-[#F5F6F8]'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>My Purchase Orders</span>
              </button>
              <button
                onClick={() => handleNavClick('concerns')}
                className={`w-full text-left px-3 py-2 rounded text-xs font-semibold flex items-center space-x-2 ${
                  activeTab === 'concerns'
                    ? 'bg-[#FFF5F5] text-[#FF000F] font-bold border-l-2 border-[#FF000F]'
                    : 'text-[#17191D] hover:bg-[#F5F6F8]'
                }`}
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Delay Concerns & Requests</span>
              </button>
              <button
                onClick={() => handleNavClick('communication')}
                className={`w-full text-left px-3 py-2 rounded text-xs font-semibold flex items-center space-x-2 ${
                  activeTab === 'communication'
                    ? 'bg-[#FFF5F5] text-[#FF000F] font-bold border-l-2 border-[#FF000F]'
                    : 'text-[#17191D] hover:bg-[#F5F6F8]'
                }`}
              >
                <Boxes className="w-4 h-4" />
                <span>Vendor Communication</span>
              </button>
            </>
          )}

          {/* Mobile PWA Install / Offline Action */}
          <div className="pt-2 border-t border-[#E2E5E9] space-y-1">
            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                setIsInstallModalOpen(true);
              }}
              className="w-full text-left px-3 py-2 rounded text-xs font-semibold flex items-center justify-between bg-[#F8F9FA] text-[#17191D]"
            >
              <span className="flex items-center space-x-2">
                <Download className="w-4 h-4 text-[#FF000F]" />
                <span>{isInstalled ? 'App Installed (Standalone)' : 'Install as PWA App'}</span>
              </span>
              <span className="text-[10px] text-[#626B76] font-mono">PWA</span>
            </button>

            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                setIsOfflineModalOpen(true);
              }}
              className="w-full text-left px-3 py-2 rounded text-xs font-semibold flex items-center justify-between text-[#626B76] hover:bg-[#F8F9FA]"
            >
              <span className="flex items-center space-x-2">
                {isOnline ? (
                  <Wifi className="w-4 h-4 text-[#16834A]" />
                ) : (
                  <WifiOff className="w-4 h-4 text-[#B7791F]" />
                )}
                <span>Connection & Offline Safety</span>
              </span>
              <span className={`text-[10px] font-bold font-mono ${isOnline ? 'text-[#16834A]' : 'text-[#B7791F]'}`}>
                {isOnline ? 'ONLINE' : 'OFFLINE'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Global Notification Toast */}
      {notification && (
        <div
          className={`px-4 py-2.5 text-xs flex items-center justify-between font-medium border-b shadow-subtle ${
            notification.type === 'error'
              ? 'bg-[#FDF2F2] text-[#D92D20] border-[#FECACA]'
              : notification.type === 'info'
              ? 'bg-[#EBF5FB] text-[#0058A8] border-[#BAE6FD]'
              : 'bg-[#EBF7EE] text-[#16834A] border-[#BCE3C8]'
          }`}
        >
          <div className="flex items-center space-x-2.5 max-w-7xl mx-auto w-full">
            {notification.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-[#D92D20] flex-shrink-0" />
            ) : notification.type === 'info' ? (
              <Info className="w-4 h-4 text-[#0058A8] flex-shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#16834A] flex-shrink-0" />
            )}
            <span className="font-semibold">{notification.message}</span>
          </div>
        </div>
      )}
    </header>
  );
}
