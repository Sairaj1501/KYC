'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import {
  Bot,
  X,
  Send,
  Sparkles,
  ShieldCheck,
  Building2,
  FileText,
  Clock,
  Layers,
  HelpCircle,
} from 'lucide-react';

interface ChatbotExchange {
  id: string;
  sender: 'USER' | 'BOT';
  text: string;
  sources?: string[];
  timestamp: string;
}

export function ProcurementChatbot() {
  const { isChatbotOpen, setIsChatbotOpen, currentUser } = useApp();

  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<ChatbotExchange[]>([
    {
      id: 'init-1',
      sender: 'BOT',
      text: `Hello ${currentUser.name}. I am the ABB Procurement Assistant, grounded in authoritative live database records under SAP S/4HANA governance. Ask me about purchase orders (e.g. "What is the status of PO-1001?"), active schedule delays, or vendor OTIF scores.`,
      sources: ['SAP S/4HANA Master Database'],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = input.trim();
    if (!query) return;

    const userMsg: ChatbotExchange = {
      id: `u-${Date.now()}`,
      sender: 'USER',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const vendorParam = currentUser.role === 'VENDOR_REPRESENTATIVE' && currentUser.vendorId
        ? currentUser.vendorId
        : undefined;

      const res = await fetch('/api/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, vendorId: vendorParam }),
      });
      const json = await res.json();

      if (json.success && json.data) {
        const botMsg: ChatbotExchange = {
          id: `b-${Date.now()}`,
          sender: 'BOT',
          text: json.data.reply,
          sources: json.data.sourceReferences,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, botMsg]);
      } else {
        const errorMsg: ChatbotExchange = {
          id: `b-${Date.now()}`,
          sender: 'BOT',
          text: 'Unable to retrieve records for this query. Please check your query or filter parameters.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, errorMsg]);
      }
    } catch {
      const errorMsg: ChatbotExchange = {
        id: `b-${Date.now()}`,
        sender: 'BOT',
        text: 'Database communication timeout.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const samplePrompts = [
    'What is the status of PO-1001?',
    'Are there any delayed orders?',
    'Show vendor OTIF performance',
  ];

  return (
    <>
      {/* Floating Trigger Button in Bottom Right */}
      {!isChatbotOpen && (
        <button
          onClick={() => setIsChatbotOpen(true)}
          className="fixed bottom-20 md:bottom-6 right-5 z-40 p-3 rounded-full bg-[#17191D] hover:bg-[#FF000F] text-white shadow-elevated transition-all duration-200 hover:scale-105 flex items-center space-x-2 border border-[#202124]"
          title="Open Grounded Procurement Assistant"
        >
          <Bot className="w-5 h-5 text-[#FF000F] group-hover:text-white" />
          <span className="hidden sm:inline text-xs font-bold pr-1">ABB Assistant</span>
        </button>
      )}

      {/* Slide-Out / Overlay Drawer */}
      {isChatbotOpen && (
        <div className="fixed bottom-4 right-4 z-50 w-full max-w-md bg-white border border-[#E2E5E9] rounded-xl shadow-elevated abb-indicator-top flex flex-col h-[560px] animate-in slide-in-from-bottom-4 overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-[#E2E5E9] bg-[#F8F9FA] flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#17191D] text-white flex items-center justify-center font-bold text-xs">
                <Bot className="w-4 h-4 text-[#FF000F]" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-[#17191D] flex items-center space-x-1.5">
                  <span>Procurement AI Assistant</span>
                  <span className="w-2 h-2 rounded-full bg-[#16834A]"></span>
                </h3>
                <p className="text-[10px] text-[#626B76] font-mono">Grounded Database Telemetry</p>
              </div>
            </div>

            <button
              onClick={() => setIsChatbotOpen(false)}
              className="p-1 rounded text-[#626B76] hover:text-[#17191D]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Sample Queries */}
          <div className="px-3 py-2 bg-white border-b border-[#EDF0F3] flex items-center gap-1.5 overflow-x-auto text-[10px]">
            {samplePrompts.map((p) => (
              <button
                key={p}
                onClick={() => setInput(p)}
                className="whitespace-nowrap px-2 py-1 rounded bg-[#F8F9FA] hover:bg-[#FFF5F5] text-[#17191D] hover:text-[#FF000F] border border-[#E2E5E9] transition-colors font-medium"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Messages Flow Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs bg-[#FBFBFC]">
            {messages.map((m) => {
              const isUser = m.sender === 'USER';
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div className="text-[9.5px] text-[#626B76] mb-0.5 font-mono">
                    {isUser ? 'You' : 'ABB System'} • {m.timestamp}
                  </div>
                  <div
                    className={`p-3 rounded-lg max-w-[85%] text-xs leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-[#17191D] text-white rounded-br-none shadow-2xs'
                        : 'bg-white text-[#17191D] border border-[#E2E5E9] rounded-bl-none shadow-2xs'
                    }`}
                  >
                    {m.text}
                  </div>

                  {m.sources && m.sources.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {m.sources.map((src) => (
                        <span
                          key={src}
                          className="px-1.5 py-0.2 rounded bg-[#EBF5FB] border border-[#BAE6FD] text-[#0058A8] text-[9.5px] font-mono"
                        >
                          Ref: {src}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-center space-x-1.5 text-xs text-[#626B76] font-mono">
                <div className="inline-block animate-pulse w-2 h-2 rounded-full bg-[#FF000F]"></div>
                <span>Querying SAP database...</span>
              </div>
            )}
          </div>

          {/* Input Composer */}
          <form onSubmit={handleSubmit} className="p-3 bg-white border-t border-[#E2E5E9] flex items-center space-x-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about POs, delays, or vendor performance..."
              className="flex-1 px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded-lg text-xs text-[#17191D] focus:outline-none focus:border-[#FF000F]"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="p-2 rounded-lg bg-[#FF000F] hover:bg-[#D6000D] text-white disabled:bg-[#CBD5E1] transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
