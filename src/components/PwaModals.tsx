'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import {
  Download,
  Share,
  PlusSquare,
  Smartphone,
  Laptop,
  CheckCircle2,
  AlertTriangle,
  Wifi,
  WifiOff,
  X,
  ExternalLink,
  ShieldCheck,
  ShieldAlert,
  Layers,
  ArrowRight,
  Info,
} from 'lucide-react';

export function PwaModals() {
  const {
    isOnline,
    isInstallModalOpen,
    setIsInstallModalOpen,
    isOfflineModalOpen,
    setIsOfflineModalOpen,
    isInstalled,
    promptInstall,
  } = useApp();

  const [activePlatformTab, setActivePlatformTab] = useState<'ios' | 'android' | 'desktop'>('android');

  return (
    <>
      {/* 1. Installation Modal */}
      {isInstallModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-fade-in">
          <div className="bg-white border border-[#E2E5E9] rounded-xl max-w-lg w-full p-6 shadow-elevated abb-indicator-top space-y-4">
            <div className="flex items-start justify-between pb-3 border-b border-[#E2E5E9]">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-lg bg-[#FF000F] text-white flex items-center justify-center font-black text-sm shadow-xs">
                  ABB
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#17191D]">Install ABB PO Command Center</h2>
                  <p className="text-[11px] text-[#626B76]">
                    Install as an enterprise Progressive Web App for instant access and native performance.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsInstallModalOpen(false)}
                className="p-1.5 rounded hover:bg-[#F5F6F8] text-[#626B76] hover:text-[#17191D] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* If already installed */}
            {isInstalled ? (
              <div className="p-4 rounded-lg bg-[#EBF7EE] border border-[#BCE3C8] text-[#16834A] text-xs flex items-center space-x-3">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                <div>
                  <div className="font-bold">App Already Installed</div>
                  <div className="text-[11px] text-[#16834A]/80 mt-0.5">
                    ABB PO Command Center is configured and operating in standalone application mode.
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Platform Tabs */}
                <div className="flex rounded-lg bg-[#F8F9FA] p-1 border border-[#E2E5E9] text-xs font-semibold">
                  <button
                    onClick={() => setActivePlatformTab('android')}
                    className={`flex-1 py-1.5 rounded-md flex items-center justify-center space-x-1.5 transition-colors ${
                      activePlatformTab === 'android'
                        ? 'bg-white text-[#17191D] shadow-2xs font-bold'
                        : 'text-[#626B76] hover:text-[#17191D]'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5 text-[#16834A]" />
                    <span>Android / Chrome</span>
                  </button>

                  <button
                    onClick={() => setActivePlatformTab('ios')}
                    className={`flex-1 py-1.5 rounded-md flex items-center justify-center space-x-1.5 transition-colors ${
                      activePlatformTab === 'ios'
                        ? 'bg-white text-[#17191D] shadow-2xs font-bold'
                        : 'text-[#626B76] hover:text-[#17191D]'
                    }`}
                  >
                    <Share className="w-3.5 h-3.5 text-[#0058A8]" />
                    <span>iPhone / iOS</span>
                  </button>

                  <button
                    onClick={() => setActivePlatformTab('desktop')}
                    className={`flex-1 py-1.5 rounded-md flex items-center justify-center space-x-1.5 transition-colors ${
                      activePlatformTab === 'desktop'
                        ? 'bg-white text-[#17191D] shadow-2xs font-bold'
                        : 'text-[#626B76] hover:text-[#17191D]'
                    }`}
                  >
                    <Laptop className="w-3.5 h-3.5 text-[#202124]" />
                    <span>Desktop (PC / Mac)</span>
                  </button>
                </div>

                {/* Instructions by Platform */}
                {activePlatformTab === 'android' && (
                  <div className="bg-[#F8F9FA] p-4 rounded-lg border border-[#E2E5E9] space-y-3 text-xs">
                    <div className="font-bold text-[#17191D] text-xs flex items-center space-x-2">
                      <Download className="w-4 h-4 text-[#FF000F]" />
                      <span>One-Tap Android Installation</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1.5 text-[#626B76] leading-relaxed">
                      <li>
                        Tap the <strong className="text-[#17191D]">"Install App Now"</strong> button below to trigger the native installation dialog.
                      </li>
                      <li>
                        Or in Chrome / Edge menu (<strong className="text-[#17191D]">⋮</strong>), tap <strong className="text-[#17191D]">"Install app"</strong> or <strong className="text-[#17191D]">"Add to Home screen"</strong>.
                      </li>
                      <li>Launch directly from your device home screen or app drawer.</li>
                    </ol>

                    <button
                      onClick={() => {
                        setIsInstallModalOpen(false);
                        promptInstall();
                      }}
                      className="w-full mt-2 py-2 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white text-xs font-semibold shadow-2xs transition-colors flex items-center justify-center space-x-2"
                    >
                      <Download className="w-4 h-4" />
                      <span>Install App Now</span>
                    </button>
                  </div>
                )}

                {activePlatformTab === 'ios' && (
                  <div className="bg-[#F8F9FA] p-4 rounded-lg border border-[#E2E5E9] space-y-3 text-xs">
                    <div className="font-bold text-[#17191D] text-xs flex items-center space-x-2">
                      <Share className="w-4 h-4 text-[#0058A8]" />
                      <span>iPhone & iPad (Safari) Instructions</span>
                    </div>
                    <div className="space-y-2 text-[#626B76] leading-relaxed">
                      <div className="flex items-start space-x-2.5">
                        <span className="w-5 h-5 rounded-full bg-[#E2E5E9] text-[#17191D] font-bold flex items-center justify-center text-[10px] flex-shrink-0 mt-0.5">
                          1
                        </span>
                        <span>
                          Open this site in <strong className="text-[#17191D]">Safari</strong> and tap the <strong className="text-[#17191D]">Share</strong> button (<Share className="w-3.5 h-3.5 inline text-[#0058A8]" />) in the bottom toolbar.
                        </span>
                      </div>

                      <div className="flex items-start space-x-2.5">
                        <span className="w-5 h-5 rounded-full bg-[#E2E5E9] text-[#17191D] font-bold flex items-center justify-center text-[10px] flex-shrink-0 mt-0.5">
                          2
                        </span>
                        <span>
                          Scroll down the share sheet and tap <strong className="text-[#17191D]">"Add to Home Screen"</strong> (<PlusSquare className="w-3.5 h-3.5 inline text-[#16834A]" />).
                        </span>
                      </div>

                      <div className="flex items-start space-x-2.5">
                        <span className="w-5 h-5 rounded-full bg-[#E2E5E9] text-[#17191D] font-bold flex items-center justify-center text-[10px] flex-shrink-0 mt-0.5">
                          3
                        </span>
                        <span>
                          Confirm the name <strong className="text-[#17191D]">ABB PO</strong> and tap <strong className="text-[#17191D]">"Add"</strong> in the top-right corner.
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {activePlatformTab === 'desktop' && (
                  <div className="bg-[#F8F9FA] p-4 rounded-lg border border-[#E2E5E9] space-y-3 text-xs">
                    <div className="font-bold text-[#17191D] text-xs flex items-center space-x-2">
                      <Laptop className="w-4 h-4 text-[#202124]" />
                      <span>Desktop Chrome / Edge Workstation</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1.5 text-[#626B76] leading-relaxed">
                      <li>
                        Look for the <strong className="text-[#17191D]">Install App</strong> icon (<Download className="w-3.5 h-3.5 inline text-[#FF000F]" />) on the right side of the browser address bar.
                      </li>
                      <li>
                        Click the icon and select <strong className="text-[#17191D]">"Install"</strong> to launch in a standalone desktop window.
                      </li>
                      <li>Access ABB PO Command Center from your desktop shortcut or taskbar.</li>
                    </ol>

                    <button
                      onClick={() => {
                        setIsInstallModalOpen(false);
                        promptInstall();
                      }}
                      className="w-full mt-2 py-2 rounded bg-[#17191D] hover:bg-[#202124] text-white text-xs font-semibold shadow-2xs transition-colors flex items-center justify-center space-x-2"
                    >
                      <Download className="w-4 h-4 text-[#FF000F]" />
                      <span>Trigger Desktop Install</span>
                    </button>
                  </div>
                )}

                {/* Benefits Pill */}
                <div className="grid grid-cols-2 gap-2 text-[11px] text-[#626B76]">
                  <div className="p-2.5 rounded bg-white border border-[#E2E5E9] flex items-center space-x-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#16834A] flex-shrink-0" />
                    <span>No browser tabs or address bar</span>
                  </div>
                  <div className="p-2.5 rounded bg-white border border-[#E2E5E9] flex items-center space-x-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#16834A] flex-shrink-0" />
                    <span>Instant offline UI shell launch</span>
                  </div>
                </div>
              </>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setIsInstallModalOpen(false)}
                className="px-4 py-1.5 rounded bg-[#F5F6F8] text-[#626B76] hover:text-[#17191D] text-xs font-semibold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Offline Explanation & Guardrails Modal */}
      {isOfflineModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-fade-in">
          <div className="bg-white border border-[#E2E5E9] rounded-xl max-w-lg w-full p-6 shadow-elevated abb-indicator-top space-y-4">
            <div className="flex items-start justify-between pb-3 border-b border-[#E2E5E9]">
              <div className="flex items-center space-x-3">
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    isOnline
                      ? 'bg-[#EBF7EE] text-[#16834A] border border-[#BCE3C8]'
                      : 'bg-[#FEF7EC] text-[#B7791F] border border-[#FDE68A]'
                  }`}
                >
                  {isOnline ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#17191D]">
                    {isOnline ? 'System Connection: Online' : 'System Connection: Offline'}
                  </h2>
                  <p className="text-[11px] text-[#626B76]">
                    SAP S/4HANA ERP Telemetry & Offline Safety Guardrails
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOfflineModalOpen(false)}
                className="p-1.5 rounded hover:bg-[#F5F6F8] text-[#626B76] hover:text-[#17191D] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-[#F8F9FA] border border-[#E2E5E9] text-[#626B76] leading-relaxed">
                ABB PO Command Center uses strict industrial safety rules. To prevent inventory divergence and conflicting lifecycle milestones, enterprise transactions are protected when disconnected.
              </div>

              {/* What works */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold text-[#16834A] uppercase tracking-wider flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Available in Offline Mode</span>
                </div>
                <ul className="space-y-1 text-[#202124] pl-2 text-[11px]">
                  <li>• Launch and browse cached application shell instantly</li>
                  <li>• Review already loaded purchase orders, lines, and timelines</li>
                  <li>• Inspect milestone stage definitions and role requirements</li>
                  <li>• View system diagnostics and installation details</li>
                </ul>
              </div>

              {/* What is blocked */}
              <div className="space-y-1.5 pt-1">
                <div className="text-[10px] font-bold text-[#D92D20] uppercase tracking-wider flex items-center space-x-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Blocked While Disconnected (Safety Rules)</span>
                </div>
                <ul className="space-y-1 text-[#626B76] pl-2 text-[11px]">
                  <li>• Submitting Goods Receipts (GR) or deliveries (prevents count mismatch)</li>
                  <li>• Signing off on Quality Verification or Milestone transitions</li>
                  <li>• Reassigning material lines to other suppliers</li>
                  <li>• Live Excel ERP synchronization and database seed resets</li>
                </ul>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E2E5E9] flex items-center justify-between">
              <span className="text-[10px] font-mono text-[#626B76]">
                PWA Service Worker: <strong className="text-[#17191D]">Active</strong>
              </span>
              <button
                type="button"
                onClick={() => setIsOfflineModalOpen(false)}
                className="px-4 py-1.5 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white text-xs font-semibold transition-colors"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
