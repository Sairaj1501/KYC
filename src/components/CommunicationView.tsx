'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { GeneralConversationThread, GeneralConversationMessage } from '@/domain/types';
import {
  MessageSquare,
  Send,
  Building2,
  Clock,
  ShieldCheck,
  UserCheck,
  Search,
  Paperclip,
  CheckCircle2,
  Boxes,
  ExternalLink,
} from 'lucide-react';

export function CommunicationView() {
  const { currentUser, showNotification, refreshTrigger } = useApp();

  const [threads, setThreads] = useState<GeneralConversationThread[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [mobilePane, setMobilePane] = useState<'threads' | 'chat'>('threads');

  // Active sub-mode: General Vendor Conversations vs PO Conversations
  const [commMode, setCommMode] = useState<'GENERAL' | 'PO_SCOPED'>('GENERAL');

  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  const fetchThreads = () => {
    setIsLoading(true);
    const vendorParam = currentUser.role === 'VENDOR_REPRESENTATIVE' && currentUser.vendorId
      ? `?vendorId=${currentUser.vendorId}`
      : '';

    fetch(`/api/communications/threads${vendorParam}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          setThreads(res.data);
          if (res.data.length > 0 && !selectedThreadId) {
            setSelectedThreadId(res.data[0].id);
          }
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    fetchThreads();
  }, [currentUser, refreshTrigger]);

  const selectedThread = threads.find((t) => t.id === selectedThreadId) || threads[0];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedThread?.messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThread || !newMessage.trim()) return;
    setIsSending(true);

    try {
      const res = await fetch(`/api/communications/threads/${selectedThread.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderId: currentUser.id,
          message: newMessage.trim(),
        }),
      });
      const json = await res.json();

      if (json.success) {
        setNewMessage('');
        fetchThreads();
      } else {
        showNotification(json.error || 'Failed to dispatch message.', 'error');
      }
    } catch {
      showNotification('Communication channel error.', 'error');
    } finally {
      setIsSending(false);
    }
  };

  const quickSnippets = [
    'Inspection certificates uploaded to milestone dossier.',
    'Delivery slot confirmed for site receiving bay 4.',
    'Please review updated batch test analysis report.',
    'Urgent clarification requested on engineering tolerances.',
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto animate-fade-in">
      {/* Header Banner */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 sm:p-6 shadow-subtle abb-indicator-top flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-[#16834A] animate-pulse"></span>
            <span className="text-[10px] font-bold text-[#626B76] uppercase tracking-wider font-mono">
              Enterprise Collaboration Gateway
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#17191D] mt-1 flex items-center space-x-2">
            <MessageSquare className="w-6 h-6 text-[#FF000F]" />
            <span>Vendor & Purchase Order Communication</span>
          </h1>
          <p className="text-xs text-[#626B76] mt-1 max-w-2xl leading-relaxed">
            Native real-time messaging supporting official vendor coordination threads and purchase-order specific audit communication.
          </p>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex rounded-lg bg-[#F8F9FA] p-1 border border-[#E2E5E9] text-xs font-semibold self-start md:self-center">
          <button
            onClick={() => setCommMode('GENERAL')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              commMode === 'GENERAL'
                ? 'bg-white text-[#17191D] shadow-2xs font-bold'
                : 'text-[#626B76] hover:text-[#17191D]'
            }`}
          >
            General Vendor Threads
          </button>
          <button
            onClick={() => setCommMode('PO_SCOPED')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              commMode === 'PO_SCOPED'
                ? 'bg-white text-[#17191D] shadow-2xs font-bold'
                : 'text-[#626B76] hover:text-[#17191D]'
            }`}
          >
            PO-Specific Inquiries
          </button>
        </div>
      </div>

      {/* Main Split-Panel Messaging Window */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Panel: Conversation Threads */}
        <div className={`lg:col-span-4 bg-white border border-[#E2E5E9] rounded-lg shadow-subtle overflow-hidden ${mobilePane === 'chat' ? 'hidden lg:block' : 'block'}`}>
          <div className="px-4 py-3 border-b border-[#E2E5E9] bg-[#F8F9FA] flex items-center justify-between">
            <span className="font-bold text-xs uppercase tracking-wider text-[#17191D]">
              Conversations ({threads.length})
            </span>
            <span className="text-[10px] text-[#16834A] font-mono font-bold flex items-center space-x-1">
              <span className="w-2 h-2 rounded-full bg-[#16834A] inline-block animate-pulse"></span>
              <span>Encrypted</span>
            </span>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-[#626B76]">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-2 border-[#FF000F] border-t-transparent mb-2"></div>
              <p className="text-xs font-mono">Loading active threads...</p>
            </div>
          ) : threads.length === 0 ? (
            <div className="p-8 text-center text-[#626B76] text-xs">
              No active conversation threads found.
            </div>
          ) : (
            <div className="divide-y divide-[#EDF0F3] max-h-[600px] overflow-y-auto">
              {threads.map((thread) => {
                const isSelected = selectedThread?.id === thread.id;
                return (
                  <div
                    key={thread.id}
                    onClick={() => {
                      setSelectedThreadId(thread.id);
                      setMobilePane('chat');
                    }}
                    className={`p-4 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[#FFF5F5] border-l-4 border-l-[#FF000F]'
                        : 'hover:bg-[#F8FAFC] border-l-4 border-l-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center space-x-2 truncate">
                        <div className="w-5 h-5 rounded-full bg-[#17191D] text-white flex items-center justify-center font-bold text-[9px] flex-shrink-0">
                          {thread.vendorName.charAt(0)}
                        </div>
                        <span className="font-bold text-xs text-[#17191D] truncate">
                          {thread.vendorName}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-[#626B76] flex-shrink-0">
                        {new Date(thread.lastMessageAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                      </span>
                    </div>

                    <div className="text-[11px] text-[#626B76] truncate font-medium pl-7">
                      {thread.subject}
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[10px] text-[#626B76] pl-7">
                      <span>{thread.messages.length} messages</span>
                      {thread.unreadCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-[#FF000F] text-white font-bold font-mono">
                          {thread.unreadCount} new
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Panel: Active Chat Messages & Composer */}
        <div className={`lg:col-span-8 bg-white border border-[#E2E5E9] rounded-lg shadow-subtle p-5 abb-indicator-top flex flex-col h-[650px] ${mobilePane === 'threads' ? 'hidden lg:flex' : 'flex'}`}>
          {selectedThread ? (
            <>
              {/* Mobile Back Button */}
              <button
                onClick={() => setMobilePane('threads')}
                className="lg:hidden flex items-center space-x-1.5 text-xs font-bold text-[#FF000F] pb-2 border-b border-[#EDF0F3] hover:underline mb-2"
              >
                <span className="rotate-180 inline-block font-mono">➜</span>
                <span>Back to Conversations ({threads.length})</span>
              </button>

              {/* Thread Header */}
              <div className="pb-3 border-b border-[#E2E5E9] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-[#17191D]">{selectedThread.subject}</h3>
                  <div className="text-[11px] text-[#626B76] flex items-center space-x-2 mt-0.5">
                    <span className="flex items-center space-x-1">
                      <Building2 className="w-3.5 h-3.5 text-[#0058A8]" />
                      <span>Supplier: <strong className="text-[#17191D]">{selectedThread.vendorName}</strong></span>
                    </span>
                    <span>•</span>
                    <span className="font-mono text-[10px]">Active Thread</span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-[#EBF7EE] text-[#16834A] border border-[#BCE3C8] text-[10px] font-bold font-mono">
                  ERP AUDIT RECORDED
                </span>
              </div>

              {/* Message History Area */}
              <div className="flex-1 overflow-y-auto py-4 space-y-3.5 pr-2">
                {selectedThread.messages.map((msg) => {
                  const isMe = msg.senderId === currentUser.id;
                  const isVendorMsg = msg.senderRole === 'VENDOR_REPRESENTATIVE';

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center space-x-1.5 text-[10px] text-[#626B76] mb-1 font-mono">
                        <strong className="text-[#17191D]">{msg.senderName}</strong>
                        <span
                          className={`px-1 py-0.1 rounded text-[9px] font-bold ${
                            isVendorMsg
                              ? 'bg-[#EBF5FB] text-[#0058A8]'
                              : 'bg-[#FFF5F5] text-[#FF000F]'
                          }`}
                        >
                          {isVendorMsg ? 'Vendor' : 'ABB'}
                        </span>
                        <span>•</span>
                        <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div
                        className={`p-3.5 rounded-lg max-w-lg text-xs leading-relaxed shadow-2xs ${
                          isMe
                            ? 'bg-[#17191D] text-white rounded-br-none'
                            : 'bg-[#F8F9FA] text-[#17191D] border border-[#E2E5E9] rounded-bl-none'
                        }`}
                      >
                        {msg.message}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Snippets */}
              <div className="pt-2 border-t border-[#EDF0F3] pb-2 flex flex-wrap items-center gap-1.5 overflow-x-auto">
                <span className="text-[10px] font-medium text-[#626B76]">Templates:</span>
                {quickSnippets.map((snip, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setNewMessage(snip)}
                    className="px-2 py-0.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#17191D] text-[10px] font-medium transition truncate max-w-[200px]"
                    title={snip}
                  >
                    {snip.slice(0, 24)}...
                  </button>
                ))}
              </div>

              {/* Message Composer */}
              <form onSubmit={handleSendMessage} className="pt-2 border-t border-[#E2E5E9] flex items-center space-x-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type an official procurement message (or choose a template)..."
                  className="flex-1 px-4 py-2.5 bg-[#F8F9FA] border border-[#E2E5E9] rounded-lg text-xs text-[#17191D] focus:outline-none focus:border-[#FF000F]"
                />
                <button
                  type="submit"
                  disabled={isSending || !newMessage.trim()}
                  className={`px-4 py-2.5 rounded-lg font-bold text-xs shadow-2xs transition-colors flex items-center space-x-1.5 ${
                    isSending || !newMessage.trim()
                      ? 'bg-[#E2E5E9] text-[#94A3B8] cursor-not-allowed'
                      : 'bg-[#FF000F] hover:bg-[#D6000D] text-white active:scale-95'
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="m-auto text-center text-[#626B76] text-xs">
              Select a conversation thread to review communications.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
