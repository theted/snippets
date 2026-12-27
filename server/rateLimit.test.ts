// @vitest-environment node
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { proxyTrust } from './proxyTrust';
import { registerWriteRateLimit } from './rateLimit';

const build = async (perMinute: number, now: () => number, hops = 0) => {
  const app = Fastify({ trustProxy: proxyTrust(hops) });
  registerWriteRateLimit(app, perMinute, now);
  app.get('/x', async () => ({ ok: true }));
  app.post('/x', async () => ({ ok: true }));
  return app;
};

describe('write rate limit', () => {
  it('returns 429 after the budget is spent, never limits reads', async () => {
    const app = await build(3, () => 0);

    const codes = [];
    for (let i = 0; i < 5; i += 1) codes.push((await app.inject({ method: 'POST', url: '/x' })).statusCode);
    const read = await app.inject({ method: 'GET', url: '/x' });

    expect(codes).toEqual([200, 200, 200, 429, 429]);
    expect(read.statusCode).toBe(200);
  });

  it('refills over time', async () => {
    let time = 0;
    const app = await build(2, () => time);
    await app.inject({ method: 'POST', url: '/x' });
    await app.inject({ method: 'POST', url: '/x' });
    expect((await app.inject({ method: 'POST', url: '/x' })).statusCode).toBe(429);

    time = 30_000;
    expect((await app.inject({ method: 'POST', url: '/x' })).statusCode).toBe(200);
  });

  it('limits per client IP using X-Forwarded-For behind a trusted proxy', async () => {
    const app = await build(1, () => 0, 1);
    const post = (ip: string) => app.inject({ method: 'POST', url: '/x', headers: { 'x-forwarded-for': ip } });

    expect((await post('1.1.1.1')).statusCode).toBe(200);
    expect((await post('1.1.1.1')).statusCode).toBe(429);
    expect((await post('2.2.2.2')).statusCode).toBe(200);
  });

  it('ignores X-Forwarded-For from a peer that is not on a private network', async () => {
    const app = await build(1, () => 0, 1);
    const post = (spoofed: string) => app.inject({
      method: 'POST', url: '/x', remoteAddress: '203.0.113.9', headers: { 'x-forwarded-for': spoofed },
    });

    expect((await post('1.1.1.1')).statusCode).toBe(200);
    expect((await post('2.2.2.2')).statusCode).toBe(429);
  });

  it('is disabled with 0', async () => {
    const app = await build(0, () => 0);
    for (let i = 0; i < 40; i += 1) {
      expect((await app.inject({ method: 'POST', url: '/x' })).statusCode).toBe(200);
    }
  });
});
