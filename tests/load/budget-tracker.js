import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const failedRequests = new Rate('failed_requests');
const baseUrl = (__ENV.BASE_URL || '').replace(/\/$/, '');
const routes = ['/', '/transactions', '/budgets', '/reports', '/settings'];

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '60s', target: 50 },
    { duration: '2m', target: 50 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
    failed_requests: ['rate<0.01'],
  },
};

export default function () {
  if (!baseUrl) throw new Error('Set BASE_URL to the dedicated staging application URL.');
  const path = routes[__ITER % routes.length];
  const response = http.get(`${baseUrl}${path}`, {
    headers: { Accept: 'text/html' },
    tags: { route: path },
  });
  const successful = check(response, {
    'staging route returns HTTP 200': (result) => result.status === 200,
    'route returns the Budget Tracker application shell': (result) =>
      result.body.includes('<div id="root">'),
  });
  failedRequests.add(!successful);
  sleep(1);
}
