'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { OperationalSettings } from '@/domain/types';
import {
  Settings as SettingsIcon,
  ShieldCheck,
  Save,
  Clock,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  Users,
  Layers,
} from 'lucide-react';

export function SettingsView() {
  const { currentUser, showNotification, refreshTrigger } = useApp();

  const [settings, setSettings] = useState<OperationalSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [warningDays, setWarningDays] = useState(3);
  const [criticalDays, setCriticalDays] = useState(7);
  const [reminderDays, setReminderDays] = useState(2);
  const [escalationHours, setEscalationHours] = useState(48);
  const [otifGraceDays, setOtifGraceDays] = useState(1);
  const [otifTolerancePct, setOtifTolerancePct] = useState(5);
  const [delegationActive, setDelegationActive] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    fetch('/api/settings')
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          const s: OperationalSettings = res.data;
          setSettings(s);
          setWarningDays(s.delayWarningThresholdDays);
          setCriticalDays(s.delayCriticalThresholdDays);
          setReminderDays(s.reminderScheduleDays);
          setEscalationHours(s.escalationHours);
          setOtifGraceDays(s.otifGracePeriodDays);
          setOtifTolerancePct(s.otifPartialTolerancePercent);
          setDelegationActive(s.workflowDelegationActive);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  }, [refreshTrigger]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actorId: currentUser.id,
          settings: {
            delayWarningThresholdDays: Number(warningDays),
            delayCriticalThresholdDays: Number(criticalDays),
            reminderScheduleDays: Number(reminderDays),
            escalationHours: Number(escalationHours),
            otifGracePeriodDays: Number(otifGraceDays),
            otifPartialTolerancePercent: Number(otifTolerancePct),
            workflowDelegationActive: delegationActive,
          },
        }),
      });
      const json = await res.json();

      if (json.success) {
        showNotification('Operational settings updated and logged in compliance audit trail.', 'success');
        setSettings(json.data);
      } else {
        showNotification(json.error || 'Failed to update settings.', 'error');
      }
    } catch {
      showNotification('Error persisting operational settings.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading || !settings) {
    return (
      <div className="p-12 text-center text-[#626B76]">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-[#FF000F] border-t-transparent mb-3"></div>
        <p className="text-xs font-mono">Loading enterprise operational settings...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-5xl mx-auto animate-fade-in">
      {/* Header Banner */}
      <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 sm:p-6 shadow-subtle abb-indicator-top flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-[#16834A]"></span>
            <span className="text-[10px] font-bold text-[#626B76] uppercase tracking-wider font-mono">
              Governance & Threshold Parameters
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#17191D] mt-1 flex items-center space-x-2">
            <SettingsIcon className="w-6 h-6 text-[#FF000F]" />
            <span>Procurement Operational Settings</span>
          </h1>
          <p className="text-xs text-[#626B76] mt-1 max-w-2xl leading-relaxed">
            Enterprise rule configurations that govern delay classifications, automated reminder cadences, OTIF tolerance boundaries, and escalation triggers.
          </p>
        </div>

        <div className="text-right text-[11px] text-[#626B76]">
          <div>Last Modified By: <strong className="text-[#17191D]">{settings.lastModifiedBy}</strong></div>
          <div className="font-mono">{new Date(settings.lastModifiedAt).toLocaleDateString()}</div>
        </div>
      </div>

      {/* Settings Form */}
      <form onSubmit={handleSaveSettings} className="space-y-6">
        {/* Section 1: Delay & Variance Thresholds */}
        <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 sm:p-6 shadow-subtle space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b border-[#EDF0F3]">
            <AlertTriangle className="w-4 h-4 text-[#B7791F]" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#17191D]">
              Schedule Variance & Delay Classifications
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-[#17191D] font-semibold mb-1">
                Delay Warning Threshold (Days)
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={warningDays}
                onChange={(e) => setWarningDays(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D] font-mono focus:outline-none focus:border-[#FF000F]"
              />
              <p className="text-[11px] text-[#626B76] mt-1">
                Material lines exceeding delivery targets by this duration will display an Amber warning badge.
              </p>
            </div>

            <div>
              <label className="block text-[#17191D] font-semibold mb-1">
                Critical Escalation Threshold (Days)
              </label>
              <input
                type="number"
                min="2"
                max="60"
                value={criticalDays}
                onChange={(e) => setCriticalDays(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D] font-mono focus:outline-none focus:border-[#FF000F]"
              />
              <p className="text-[11px] text-[#626B76] mt-1">
                Delays beyond this number are elevated to Critical Priority in procurement action queues.
              </p>
            </div>
          </div>
        </div>

        {/* Section 2: Automated Reminders & Escalations */}
        <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 sm:p-6 shadow-subtle space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b border-[#EDF0F3]">
            <Clock className="w-4 h-4 text-[#0058A8]" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#17191D]">
              Automated Reminders & Escalation Policies
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-[#17191D] font-semibold mb-1">
                Supplier Reminder Cadence (Days Interval)
              </label>
              <input
                type="number"
                min="1"
                max="14"
                value={reminderDays}
                onChange={(e) => setReminderDays(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D] font-mono focus:outline-none focus:border-[#FF000F]"
              />
              <p className="text-[11px] text-[#626B76] mt-1">
                Interval at which in-app reminder notifications are generated for upcoming milestones.
              </p>
            </div>

            <div>
              <label className="block text-[#17191D] font-semibold mb-1">
                Escalation Timeout for Unanswered Concerns (Hours)
              </label>
              <input
                type="number"
                min="12"
                max="168"
                value={escalationHours}
                onChange={(e) => setEscalationHours(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D] font-mono focus:outline-none focus:border-[#FF000F]"
              />
              <p className="text-[11px] text-[#626B76] mt-1">
                Concerns without employee determination within this window automatically escalate to management.
              </p>
            </div>
          </div>
        </div>

        {/* Section 3: OTIF Mathematical Boundaries */}
        <div className="bg-white border border-[#E2E5E9] rounded-lg p-5 sm:p-6 shadow-subtle space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b border-[#EDF0F3]">
            <ShieldCheck className="w-4 h-4 text-[#16834A]" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#17191D]">
              OTIF (On-Time In-Full) Mathematical Engine Settings
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-[#17191D] font-semibold mb-1">
                On-Time Grace Period (Days)
              </label>
              <input
                type="number"
                min="0"
                max="7"
                value={otifGraceDays}
                onChange={(e) => setOtifGraceDays(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D] font-mono focus:outline-none focus:border-[#FF000F]"
              />
              <p className="text-[11px] text-[#626B76] mt-1">
                Permitted buffer after contracted target date before line delivery is calculated as late.
              </p>
            </div>

            <div>
              <label className="block text-[#17191D] font-semibold mb-1">
                In-Full Quantity Tolerance (%)
              </label>
              <input
                type="number"
                min="0"
                max="20"
                value={otifTolerancePct}
                onChange={(e) => setOtifTolerancePct(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#F8F9FA] border border-[#E2E5E9] rounded text-[#17191D] font-mono focus:outline-none focus:border-[#FF000F]"
              />
              <p className="text-[11px] text-[#626B76] mt-1">
                Acceptable volume margin under which a line batch is mathematically confirmed as In-Full.
              </p>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 rounded bg-[#FF000F] hover:bg-[#D6000D] text-white font-bold text-xs shadow-2xs transition-colors flex items-center space-x-2"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Persisting Settings...' : 'Save & Enforce Operational Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
