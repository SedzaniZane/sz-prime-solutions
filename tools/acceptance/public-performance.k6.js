import http from 'k6/http';
import { check, sleep } from 'k6';

const origin = __ENV.SZ_PREVIEW_URL || '';
if (!/^https:\/\/deploy-preview-\d+--sz-prime-solutions-sd53\.netlify\.app$/.test(origin)) {
  throw new Error('Dedicated Netlify preview origin required; production is excluded.');
}
export const options = {
  vus: 2,
  iterations: 12,
  maxRedirects: 0,
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate==1'],
    http_req_duration: ['p(95)<3000'],
  },
};
const routes = ['/', '/services', '/services/cleaning', '/contact', '/account'];
export default function () {
  for (const route of routes) {
    const response = http.get(origin + route, { timeout: '10s', tags: { route } });
    check(response, { 'public page returns 200': r => r.status === 200 });
    sleep(1);
  }
}
