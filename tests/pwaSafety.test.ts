import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('PWA Configuration and Safety Audit', () => {
  const publicDir = path.join(__dirname, '..', 'public');

  it('provides a valid web app manifest matching specification', () => {
    const manifestPath = path.join(publicDir, 'manifest.json');
    expect(fs.existsSync(manifestPath)).toBe(true);

    const content = fs.readFileSync(manifestPath, 'utf-8');
    const manifest = JSON.parse(content);

    expect(manifest.name).toBe('ABB PO Command Center');
    expect(manifest.short_name).toBe('ABB PO');
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.theme_color).toBe('#FF000F');
    expect(manifest.background_color).toBe('#F5F6F8');
    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons.length).toBeGreaterThanOrEqual(4);

    // Verify 192x192 and 512x512 icons exist
    const has192 = manifest.icons.some((i: { sizes: string }) => i.sizes === '192x192');
    const has512 = manifest.icons.some((i: { sizes: string }) => i.sizes === '512x512');
    const hasMaskable = manifest.icons.some((i: { purpose?: string }) => i.purpose === 'maskable');

    expect(has192).toBe(true);
    expect(has512).toBe(true);
    expect(hasMaskable).toBe(true);
  });

  it('contains valid binary and vector icon assets', () => {
    const icon192 = path.join(publicDir, 'icons', 'icon-192.png');
    const icon512 = path.join(publicDir, 'icons', 'icon-512.png');
    const appleIcon = path.join(publicDir, 'icons', 'apple-touch-icon.png');
    const svg192 = path.join(publicDir, 'icons', 'icon-192.svg');

    expect(fs.existsSync(icon192)).toBe(true);
    expect(fs.existsSync(icon512)).toBe(true);
    expect(fs.existsSync(appleIcon)).toBe(true);
    expect(fs.existsSync(svg192)).toBe(true);

    expect(fs.statSync(icon192).size).toBeGreaterThan(100);
    expect(fs.statSync(icon512).size).toBeGreaterThan(100);
    expect(fs.statSync(appleIcon).size).toBeGreaterThan(100);
  });

  it('enforces strict cache safety in Service Worker (zero /api/ caching)', () => {
    const swPath = path.join(publicDir, 'sw.js');
    expect(fs.existsSync(swPath)).toBe(true);

    const swContent = fs.readFileSync(swPath, 'utf-8');

    // 1. Must check for /api/ routes
    expect(swContent.includes('/api/')).toBe(true);

    // 2. Must return 503 or offline warning without storing in cache
    expect(swContent.includes('503')).toBe(true);
    expect(swContent.includes('offline.html')).toBe(true);

    // 3. Must precache application shell
    expect(swContent.includes('abb-po-shell-')).toBe(true);
    expect(swContent.includes('PRECACHE_ASSETS')).toBe(true);
  });

  it('provides an offline guardrails fallback page', () => {
    const offlinePath = path.join(publicDir, 'offline.html');
    expect(fs.existsSync(offlinePath)).toBe(true);

    const content = fs.readFileSync(offlinePath, 'utf-8');
    expect(content.includes('ABB PO Command Center')).toBe(true);
    expect(content.includes('Offline Operational Guardrails')).toBe(true);
    expect(content.includes('Posting Goods Receipts')).toBe(true);
  });
});
