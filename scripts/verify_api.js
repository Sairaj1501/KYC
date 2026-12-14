async function main() {
  const res = await fetch('http://localhost:3000/api/material-lines');
  console.log('GET /api/material-lines HTTP Status:', res.status);
  console.log('X-Synthetic-Data-Disclaimer:', res.headers.get('x-synthetic-data-disclaimer'));
  console.log('X-Prototype-Auth-Disclaimer:', res.headers.get('x-prototype-auth-disclaimer'));

  const json = await res.json();
  console.log('Fetched lines count:', json.data?.length || 0);

  const assignRes = await fetch('http://localhost:3000/api/vendor-assignments');
  console.log('GET /api/vendor-assignments HTTP Status:', assignRes.status);
  const assignJson = await assignRes.json();
  console.log('Assignments count:', assignJson.data?.length || 0);

  const evRes = await fetch('http://localhost:3000/api/evidence');
  console.log('GET /api/evidence HTTP Status:', evRes.status);
  const evJson = await evRes.json();
  console.log('Evidence items count:', evJson.data?.length || 0);

  const otifRes = await fetch('http://localhost:3000/api/performance/otif');
  console.log('GET /api/performance/otif HTTP Status:', otifRes.status);
  const otifJson = await otifRes.json();
  console.log('OTIF records count:', otifJson.data?.length || 0);
}

main().catch(console.error);
