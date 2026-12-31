'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../src/app');

async function withServer(fn) {
  const server = createServer({});
  await new Promise((resolve) => server.listen(0, resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try { await fn(base); } finally { server.close(); }
}

test('demo page and widget script are served', async () => {
  await withServer(async (base) => {
    const home = await fetch(base + '/');
    assert.equal(home.status, 200);
    assert.match(await home.text(), /Northwind Home Services/);
    const widget = await fetch(base + '/widget.js');
    assert.equal(widget.status, 200);
    assert.match(await widget.text(), /acw-btn/);
  });
});

test('chat answers FAQs and captures leads into /api/leads', async () => {
  await withServer(async (base) => {
    const faq = await fetch(base + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'What are your opening hours?' }),
    }).then((r) => r.json());
    assert.equal(faq.intent, 'hours');

    const capture = await fetch(base + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'My name is Lee Park, email lee@example.com' }),
    }).then((r) => r.json());
    assert.equal(capture.captured, true);

    const leads = await fetch(base + '/api/leads').then((r) => r.json());
    assert.equal(leads.leads.length, 1);
    assert.equal(leads.leads[0].email, 'lee@example.com');
  });
});

test('empty message is rejected', async () => {
  await withServer(async (base) => {
    const res = await fetch(base + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '  ' }),
    });
    assert.equal(res.status, 400);
  });
});
