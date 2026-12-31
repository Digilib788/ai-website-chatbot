'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { callLLM, chat } = require('../src/chat');

test('callLLM returns null without an API key (rules stay in charge)', async () => {
  assert.equal(await callLLM('hello', {}), null);
});

test('callLLM posts to the configured OpenAI-compatible endpoint', async () => {
  let seenUrl = '';
  let seenAuth = '';
  const fakeFetch = async (url, opts) => {
    seenUrl = url;
    seenAuth = opts.headers.Authorization;
    return {
      ok: true,
      json: async () => ({ choices: [{ message: { content: '  We can help with that.  ' } }] }),
    };
  };
  const reply = await callLLM('Do you install ceiling fans?',
    { LLM_API_KEY: 'test-key', LLM_API_URL: 'https://example.test/v1/chat/completions', LLM_MODEL: 'test-model' },
    fakeFetch);
  assert.equal(reply, 'We can help with that.');
  assert.equal(seenUrl, 'https://example.test/v1/chat/completions');
  assert.equal(seenAuth, 'Bearer test-key');
});

test('chat falls back to rules when the LLM endpoint errors', async () => {
  const result = await chat('something completely unknown xyz', {
    LLM_API_KEY: 'test-key',
    LLM_API_URL: 'http://127.0.0.1:1/unreachable',
  });
  assert.equal(result.engine, 'rules');
  assert.equal(result.intent, 'fallback');
});

test('lead capture wins over FAQ intents in the same message', async () => {
  const result = await chat('How much is it? My email is buyer@example.com', {});
  assert.equal(result.captured, true);
  assert.equal(result.lead.email, 'buyer@example.com');
});
