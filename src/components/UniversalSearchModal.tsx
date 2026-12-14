'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import {
  Search,
  X,
  FileText,
  Building2,
  Boxes,
  AlertTriangle,
  ChevronRight,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

export function UniversalSearchModal() {
  const {
    isSearchModalOpen,
    setIsSearchModalOpen,
    navigateToMaterial,
    navigateToPo,
    navigateToVendor,
    setActiveTab,
    currentUser,
  } = useApp();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{
    purchaseOrders: { id: string; poNumber: string; buyerName: string; totalAmount: number; currency: string }[];
    vendors: { id: string; name: string; code: string; location: string }[];
    materials: { id: string; materialNumber: string; productShortName: string; poNumber: string; vendorName: string }[];
    concerns: { id: string; title: string; poNumber: string; severity: string; status: string }[];
  }>({ purchaseOrders: [], vendors: [], materials: [], concerns: [] });

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Keyboard shortcut (Ctrl+K or Cmd+K)
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchModalOpen(true);
      }
      if (e.key === 'Escape' && isSearchModalOpen) {
        setIsSearchModalOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchModalOpen, setIsSearchModalOpen]);

  // Debounced search
  useEffect(() => {
    if (!query.trim()) {
      setResults({ purchaseOrders: [], vendors: [], materials: [], concerns: [] });
      return;
    }

    const timer = setTimeout(() => {
      setIsLoading(true);
      const vendorParam = currentUser.role === 'VENDOR_REPRESENTATIVE' && currentUser.vendorId
        ? `&vendorId=${currentUser.vendorId}`
        : '';

      fetch(`/api/search?q=${encodeURIComponent(query.trim())}${vendorParam}`)
        .then((r) => r.json())
        .then((res) => {
          if (res.success && res.data) {
            setResults(res.data);
          }
        })
        .catch((err) => console.error(err))
        .finally(() => setIsLoading(false));
    }, 200);

    return () => clearTimeout(timer);
  }, [query, currentUser]);

  if (!isSearchModalOpen) return null;

  const totalResults =
    results.purchaseOrders.length +
    results.vendors.length +
    results.materials.length +
    results.concerns.length;

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 pt-16 sm:pt-24 animate-fade-in">
      <div className="bg-white border border-[#E2E5E9] rounded-xl max-w-2xl w-full shadow-elevated overflow-hidden abb-indicator-top flex flex-col max-h-[80vh]">
        {/* Search Input Bar */}
        <div className="p-4 border-b border-[#E2E5E9] flex items-center space-x-3 bg-white">
          <Search className="w-5 h-5 text-[#FF000F] flex-shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search PO numbers (e.g. PO-1001), materials, suppliers, or concerns..."
            className="flex-1 text-sm bg-transparent border-none text-[#17191D] placeholder-[#626B76] focus:outline-none font-medium"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded text-[#626B76] hover:text-[#17191D]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-2 py-0.5 rounded bg-[#F8F9FA] border border-[#E2E5E9] text-[10px] font-mono text-[#626B76]">
            ESC
          </kbd>
        </div>

        {/* Results Body */}
        <div className="p-4 overflow-y-auto space-y-4 text-xs flex-1">
          {isLoading && (
            <div className="p-6 text-center text-[#626B76]">
              <div className="inline-block animate-spin rounded-full h-5 w-5 border-2 border-[#FF000F] border-t-transparent mb-1"></div>
              <p className="text-[11px] font-mono">Querying authoritative index...</p>
            </div>
          )}

          {!isLoading && query && totalResults === 0 && (
            <div className="p-8 text-center text-[#626B76]">
              No records match <strong className="text-[#17191D]">"{query}"</strong>.
            </div>
          )}

          {!query && (
            <div className="p-6 text-center text-[#626B76] space-y-2">
              <Sparkles className="w-6 h-6 text-[#B7791F] mx-auto" />
              <p className="font-semibold text-[#17191D]">Universal Enterprise Search</p>
              <p className="text-[11px] max-w-sm mx-auto">
                Type any purchase order reference, SAP material code, supplier name, or concern ticket to jump directly to its record.
              </p>
            </div>
          )}

          {/* 1. Purchase Orders */}
          {results.purchaseOrders.length > 0 && (
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#626B76] mb-2 flex items-center space-x-1">
                <FileText className="w-3.5 h-3.5 text-[#0058A8]" />
                <span>Purchase Orders ({results.purchaseOrders.length})</span>
              </div>
              <div className="divide-y divide-[#EDF0F3] border border-[#E2E5E9] rounded-lg overflow-hidden">
                {results.purchaseOrders.map((po) => (
                  <div
                    key={po.id}
                    onClick={() => {
                      setIsSearchModalOpen(false);
                      navigateToPo(po.id);
                    }}
                    className="p-3 hover:bg-[#F8F9FA] cursor-pointer flex items-center justify-between transition-colors"
                  >
                    <div>
                      <div className="font-mono font-bold text-xs text-[#0058A8]">{po.poNumber}</div>
                      <div className="text-[11px] text-[#626B76]">Buyer: {po.buyerName}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-[#16834A]">{po.currency} {po.totalAmount.toLocaleString()}</div>
                      <span className="text-[10px] text-[#626B76]">Inspect Contract →</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. Materials */}
          {results.materials.length > 0 && (
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#626B76] mb-2 flex items-center space-x-1">
                <Boxes className="w-3.5 h-3.5 text-[#FF000F]" />
                <span>Material Lines ({results.materials.length})</span>
              </div>
              <div className="divide-y divide-[#EDF0F3] border border-[#E2E5E9] rounded-lg overflow-hidden">
                {results.materials.map((m) => (
                  <div
                    key={m.id}
                    onClick={() => {
                      setIsSearchModalOpen(false);
                      navigateToMaterial(m.id);
                    }}
                    className="p-3 hover:bg-[#F8F9FA] cursor-pointer flex items-center justify-between transition-colors"
                  >
                    <div>
                      <div className="font-bold text-[#17191D]">{m.productShortName}</div>
                      <div className="font-mono text-[10px] text-[#626B76]">{m.materialNumber} • Assigned under {m.poNumber}</div>
                    </div>
                    <span className="text-[10px] text-[#FF000F] font-semibold">Inspect Journey →</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Vendors */}
          {results.vendors.length > 0 && (
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#626B76] mb-2 flex items-center space-x-1">
                <Building2 className="w-3.5 h-3.5 text-[#16834A]" />
                <span>Suppliers ({results.vendors.length})</span>
              </div>
              <div className="divide-y divide-[#EDF0F3] border border-[#E2E5E9] rounded-lg overflow-hidden">
                {results.vendors.map((v) => (
                  <div
                    key={v.id}
                    onClick={() => {
                      setIsSearchModalOpen(false);
                      navigateToVendor(v.id);
                    }}
                    className="p-3 hover:bg-[#F8F9FA] cursor-pointer flex items-center justify-between transition-colors"
                  >
                    <div>
                      <div className="font-bold text-[#17191D]">{v.name}</div>
                      <div className="text-[10px] text-[#626B76] font-mono">{v.code} • {v.location}</div>
                    </div>
                    <span className="text-[10px] text-[#16834A] font-semibold">View Profile →</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Concerns */}
          {results.concerns.length > 0 && (
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#626B76] mb-2 flex items-center space-x-1">
                <AlertTriangle className="w-3.5 h-3.5 text-[#B7791F]" />
                <span>Exception Tickets ({results.concerns.length})</span>
              </div>
              <div className="divide-y divide-[#EDF0F3] border border-[#E2E5E9] rounded-lg overflow-hidden">
                {results.concerns.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => {
                      setIsSearchModalOpen(false);
                      setActiveTab('concerns');
                    }}
                    className="p-3 hover:bg-[#F8F9FA] cursor-pointer flex items-center justify-between transition-colors"
                  >
                    <div>
                      <div className="font-bold text-[#17191D]">{c.title}</div>
                      <div className="text-[10px] text-[#626B76] font-mono">PO {c.poNumber} • Status: {c.status}</div>
                    </div>
                    <span className="text-[10px] text-[#D92D20] font-semibold">Review Exception →</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-[#F8F9FA] border-t border-[#E2E5E9] flex items-center justify-between text-[11px] text-[#626B76]">
          <span>Press <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#E2E5E9] font-mono">Esc</kbd> to close</span>
          <span className="font-mono">SAP S/4HANA Enterprise Index</span>
        </div>
      </div>
    </div>
  );
}
