const http = require('http');

const endpoints = [
  '/',
  '/manifest.json',
  '/sw.js',
  '/offline.html',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-192.svg',
  '/api/actions',
  '/api/purchase-orders',
  '/api/material-lines',
  '/api/concerns',
  '/api/communications/threads'
];

async function check(url) {
  return new Promise((resolve) => {
    http.get('http://localhost:3000' + url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          url,
          status: res.statusCode,
          contentType: res.headers['content-type'],
          length: data.length
        });
      });
    }).on('error', (err) => {
      resolve({ url, error: err.message });
    });
  });
}

(async () => {
  console.log('Testing ABB PO Command Center endpoints and PWA assets:');
  for (const ep of endpoints) {
    const res = await check(ep);
    console.log(`[${res.status === 200 ? 'OK' : 'FAIL'}] ${res.url} -> Status: ${res.status}, Type: ${res.contentType}`);
  }
})();
