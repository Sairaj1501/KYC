'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import { Navbar } from '@/components/Navbar';
import { DashboardView } from '@/components/DashboardView';
import { VendorDirectoryView } from '@/components/VendorDirectoryView';
import { VendorDetailView } from '@/components/VendorDetailView';
import { PurchaseOrdersView } from '@/components/PurchaseOrdersView';
import { PoDetailView } from '@/components/PoDetailView';
import { MaterialDetailView } from '@/components/MaterialDetailView';
import { VendorPortalView } from '@/components/VendorPortalView';
import { ConcernsView } from '@/components/ConcernsView';
import { AuditView } from '@/components/AuditView';
import { MyActionsView } from '@/components/MyActionsView';
import { ReportsView } from '@/components/ReportsView';
import { SettingsView } from '@/components/SettingsView';
import { VendorPerformanceView } from '@/components/VendorPerformanceView';
import { CommunicationView } from '@/components/CommunicationView';
import { AuthModal } from '@/components/AuthModal';
import { UniversalSearchModal } from '@/components/UniversalSearchModal';
import { ProcurementChatbot } from '@/components/ProcurementChatbot';
import { ExcelImportModal } from '@/components/ExcelImportModal';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { PwaModals } from '@/components/PwaModals';

export default function Home() {
  const { activeTab, isAuthenticated } = useApp();

  if (!isAuthenticated) {
    return <AuthModal />;
  }

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#17191D] flex flex-col antialiased">
      <Navbar />

      <main className="flex-1 pb-24 md:pb-16 overflow-x-hidden">
        {activeTab === 'dashboard' && <DashboardView />}
        {activeTab === 'actions' && <MyActionsView />}
        {activeTab === 'vendors' && <VendorDirectoryView />}
        {activeTab === 'vendor-detail' && <VendorDetailView />}
        {activeTab === 'pos' && <PurchaseOrdersView />}
        {activeTab === 'po-detail' && <PoDetailView />}
        {activeTab === 'material-detail' && <MaterialDetailView />}
        {activeTab === 'vendor-home' && <VendorPortalView />}
        {activeTab === 'concerns' && <ConcernsView />}
        {activeTab === 'reports' && <ReportsView />}
        {activeTab === 'settings' && <SettingsView />}
        {activeTab === 'performance' && <VendorPerformanceView />}
        {activeTab === 'communication' && <CommunicationView />}
        {activeTab === 'audit' && <AuditView />}
      </main>

      {/* Global Modals & Dialogs */}
      <ExcelImportModal />
      <PwaModals />
      <AuthModal />
      <UniversalSearchModal />
      <ProcurementChatbot />
      <MobileBottomNav />
    </div>
  );
}
