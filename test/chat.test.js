'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { extractLead, ruleBasedReply, chat } = require('../src/chat');

test('extracts email, phone, and name from free text', () => {
  const lead = extractLead('Hi, my name is Jane Buyer, call me on +1 555 123 4567 or jane@example.com');
  assert.equal(lead.email, 'jane@example.com');
  assert.match(lead.phone, /555/);
  assert.match(lead.name, /Jane/);
});

test('FAQ rules answer pricing, hours, and booking', () => {
  assert.equal(ruleBasedReply('How much does a repair cost?').intent, 'pricing');
  assert.equal(ruleBasedReply('What are your opening hours?').intent, 'hours');
  assert.equal(ruleBasedReply('I want to book a visit').intent, 'booking');
});

test('contact details trigger lead capture', () => {
  const result = ruleBasedReply('My name is Sam Reed, my number is +1 555 987 6543');
  assert.equal(result.captured, true);
  assert.equal(result.intent, 'lead-capture');
  assert.match(result.reply, /Sam/);
});

test('unknown questions fall back helpfully without an LLM key', async () => {
  const result = await chat('Do you sell gift cards for penguins?', {});
  assert.equal(result.engine, 'rules');
  assert.match(result.reply, /pricing|opening hours|booking/i);
});
