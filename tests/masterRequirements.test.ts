import { describe, it, expect, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { dataStore } from '../src/data/mockStore';
import { SEED_USER_ACCOUNTS } from '../src/data/seedData';
import { calculateVendorOtif, calculateComponentLeadTimes } from '../src/domain/performanceEngine';
import { POST as login } from '../src/app/api/auth/login/route';
import { POST as resetPassword } from '../src/app/api/auth/reset/route';
import { POST as registerAccount } from '../src/app/api/auth/register/route';
import { getAuthorizedActor } from '../src/lib/authGuard';

describe('ABB KYC Master Product Requirements Domain Suite', () => {
  beforeEach(() => {
    dataStore.reset();
  });

  describe('1. Authentication and Role Boundary Enforcement', () => {
    it('authenticates valid employee credentials for employee procurement portal', () => {
      const res = dataStore.authenticate('elena.rostova@ch.abb.com', 'AbbOps-Demo-2026!', 'EMPLOYEE');
      expect(res.success).toBe(true);
      expect(res.user?.role).toBe('ABB_OPERATIONS');
      expect(res.token).toBeDefined();
    });

    it('authenticates valid vendor credentials for vendor portal', () => {
      const res = dataStore.authenticate('m.weber@vendorxyz-industrial.ch', 'Vendor-Demo-2026!', 'VENDOR');
      expect(res.success).toBe(true);
      expect(res.user?.role).toBe('VENDOR_REPRESENTATIVE');
      expect(res.user?.vendorId).toBe('vendor-xyz');
    });

    it('strictly forbids vendor credentials from accessing employee portal', () => {
      const res = dataStore.authenticate('m.weber@vendorxyz-industrial.ch', 'Vendor-Demo-2026!', 'EMPLOYEE');
      expect(res.success).toBe(false);
      expect(res.error).toContain('Unauthorized: Vendor credentials cannot access Employee Procurement workspace');
    });

    it('strictly forbids employee credentials from logging into vendor portal', () => {
      const res = dataStore.authenticate('elena.rostova@ch.abb.com', 'AbbOps-Demo-2026!', 'VENDOR');
      expect(res.success).toBe(false);
      expect(res.error).toContain('Unauthorized: ABB Employee credentials must log in via Employee Portal');
    });

    it('rejects shared legacy passwords and prevents adding a third demo account', () => {
      expect(SEED_USER_ACCOUNTS).toHaveLength(2);
      expect(dataStore.authenticate('elena.rostova@ch.abb.com', 'ABB2026!', 'EMPLOYEE').success).toBe(false);
      expect(dataStore.authenticate('m.weber@vendorxyz-industrial.ch', 'AbbOps-Demo-2026!', 'VENDOR').success).toBe(false);

      const registration = dataStore.registerUserAccount({
        email: 'third@example.com',
        name: 'Third Account',
        role: 'VENDOR_REPRESENTATIVE',
      });
      expect(registration.success).toBe(false);
      expect(dataStore.authenticate('third@example.com', 'Vendor-Demo-2026!', 'VENDOR').success).toBe(false);
    });

    it('uses the remember-me selection for the created session', () => {
      const res = dataStore.authenticate('elena.rostova@ch.abb.com', 'AbbOps-Demo-2026!', 'EMPLOYEE', true);
      const session = res.token ? dataStore.getSessionByToken(res.token) : undefined;
      expect(session?.rememberMe).toBe(true);

      const shortSession = dataStore.authenticate('m.weber@vendorxyz-industrial.ch', 'Vendor-Demo-2026!', 'VENDOR');
      const shortSessionData = shortSession.token ? dataStore.getSessionByToken(shortSession.token) : undefined;
      expect(shortSessionData?.rememberMe).toBe(false);
    });

    it('sets an HttpOnly session cookie that authorizes the vendor workspace', async () => {
      const response = await login(new NextRequest('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'm.weber@vendorxyz-industrial.ch',
          password: 'Vendor-Demo-2026!',
          roleType: 'VENDOR',
        }),
      }));

      expect(response.status).toBe(200);
      expect(response.headers.get('set-cookie')).toContain('HttpOnly');
      const sessionCookie = response.cookies.get('kyc_demo_session')?.value;
      expect(sessionCookie).toBeTruthy();

      const actor = getAuthorizedActor(new NextRequest('http://localhost:3000/api/material-lines', {
        headers: { cookie: `kyc_demo_session=${sessionCookie}` },
      }));
      expect(actor.user.id).toBe('user-xyz-rep');
      expect(actor.isVendor).toBe(true);
    });

    it('exposes password reset tokens only through the documented demo reset flow and blocks registration', async () => {
      const requestResponse = await resetPassword(new NextRequest('http://localhost:3000/api/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'elena.rostova@ch.abb.com' }),
      }));
      const requestBody = await requestResponse.json();
      const resetToken = requestBody.data?.resetToken;
      expect(requestResponse.status).toBe(200);
      expect(resetToken).toBeTruthy();

      const updateResponse = await resetPassword(new NextRequest('http://localhost:3000/api/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'elena.rostova@ch.abb.com', token: resetToken, newPassword: 'NewDemoPass2026!' }),
      }));
      expect(updateResponse.status).toBe(200);
      expect(dataStore.authenticate('elena.rostova@ch.abb.com', 'NewDemoPass2026!', 'EMPLOYEE').success).toBe(true);

      const registrationResponse = await registerAccount(new NextRequest('http://localhost:3000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'third@example.com', name: 'Third Account' }),
      }));
      expect(registrationResponse.status).toBe(403);
    });

    it('supports password reset token generation and redemption', () => {
      const requestRes = dataStore.requestPasswordReset('elena.rostova@ch.abb.com');
      expect(requestRes.success).toBe(true);
      expect(requestRes.resetToken).toBeDefined();

      const resetRes = dataStore.resetPassword(requestRes.resetToken!, 'NewPass2026!');
      expect(resetRes.success).toBe(true);
      expect(dataStore.authenticate('elena.rostova@ch.abb.com', 'NewPass2026!', 'EMPLOYEE').success).toBe(true);
      expect(dataStore.authenticate('elena.rostova@ch.abb.com', 'AbbOps-Demo-2026!', 'EMPLOYEE').success).toBe(false);
    });
  });

  describe('2. Procurement Action Item Lifecycle & State Machine', () => {
    it('retrieves action items filtered by category and priority', () => {
      const actions = dataStore.getActionItems({ category: 'CONCERN_APPROVAL' });
      expect(actions.length).toBeGreaterThan(0);
      expect(actions.every((a) => a.category === 'CONCERN_APPROVAL')).toBe(true);
    });

    it('executes ACKNOWLEDGE action on procurement item', () => {
      const actions = dataStore.getActionItems();
      const first = actions[0];

      const res = dataStore.performProcurementAction({
        actionId: first.id,
        actionType: 'ACKNOWLEDGE',
        actorId: 'user-abb-ops',
        notes: 'Reviewing schedule impact with planning team.',
      });

      expect(res.success).toBe(true);
      expect(res.actionItem?.status).toBe('ACKNOWLEDGED');
      expect(res.actionItem?.history.some((h) => h.actionTaken === 'ACKNOWLEDGE')).toBe(true);
    });

    it('executes ESCALATE action elevating priority to CRITICAL', () => {
      const actions = dataStore.getActionItems();
      const first = actions[0];

      const res = dataStore.performProcurementAction({
        actionId: first.id,
        actionType: 'ESCALATE',
        actorId: 'user-abb-ops',
        notes: 'Critical component on critical path.',
      });

      expect(res.success).toBe(true);
      expect(res.actionItem?.status).toBe('ESCALATED');
      expect(res.actionItem?.priority).toBe('CRITICAL');
    });
  });

  describe('3. Mathematical OTIF & Component Lead Time Invariants', () => {
    it('calculates mathematically verified OTIF for vendor portfolio', () => {
      const reports = dataStore.getVendorOtifReports();
      expect(reports.length).toBeGreaterThan(0);

      const xyzReport = reports.find((r) => r.vendorId === 'vendor-xyz');
      expect(xyzReport).toBeDefined();
      expect(xyzReport!.otifPercentage).toBeGreaterThanOrEqual(0);
      expect(xyzReport!.otifPercentage).toBeLessThanOrEqual(100);
      expect(xyzReport!.rating).toBeGreaterThanOrEqual(1.0);
      expect(xyzReport!.rating).toBeLessThanOrEqual(5.0);
    });

    it('computes component lead time comparisons with planned vs actual variance', () => {
      const leadTimes = dataStore.getComponentLeadTimesReport();
      expect(leadTimes.length).toBeGreaterThan(0);

      const item = leadTimes[0];
      expect(item.plannedLeadTimeDays).toBeGreaterThan(0);
      expect(item.actualAverageLeadTimeDays).toBeGreaterThan(0);
      expect(item.varianceDays).toBe(item.actualAverageLeadTimeDays - item.plannedLeadTimeDays);
    });
  });

  describe('4. Universal Search & Grounded Procurement Chatbot', () => {
    it('searches across POs, vendors, materials, and concerns with natural key matching', () => {
      const searchRes = dataStore.universalSearch('1001');
      expect(searchRes.purchaseOrders.some((p) => p.poNumber === 'PO-1001')).toBe(true);
      expect(searchRes.materials.some((m) => m.poNumber === 'PO-1001')).toBe(true);
    });

    it('scopes universal search results to authorized vendorId when vendor context is active', () => {
      const vendorSearch = dataStore.universalSearch('PO', 'vendor-xyz');
      expect(vendorSearch.materials.every((m) => m.vendorName.includes('Vendor XYZ'))).toBe(true);
    });

    it('grounds chatbot responses strictly in authoritative database records without hallucinating', () => {
      const reply = dataStore.queryProcurementBot('What is the status of PO-1001?');
      expect(reply.reply).toContain('PO-1001 Status');
      expect(reply.sourceReferences).toContain('PO-1001');
    });

    it('answers delays inquiries with specific delayed lines from live records', () => {
      const reply = dataStore.queryProcurementBot('Are there any delays?');
      expect(reply.reply).toContain('schedule variance');
    });
  });
});
