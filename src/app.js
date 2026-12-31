'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chat } = require('./chat');

const PUBLIC = path.join(__dirname, '..', 'public');

function sendJson(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) });
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

function createServer(env = process.env) {
  // Demo lead inbox (in memory). In production, persist + notify the business.
  const leads = [];
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/widget.js')) {
        const file = url.pathname === '/' ? 'index.html' : 'widget.js';
        const type = file.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8';
        res.writeHead(200, { 'Content-Type': type, 'Access-Control-Allow-Origin': '*' });
        return res.end(fs.readFileSync(path.join(PUBLIC, file), 'utf8'));
      }
      if (req.method === 'GET' && url.pathname === '/api/health') {
        return sendJson(res, 200, { ok: true, service: 'ai-website-chatbot', llmConfigured: Boolean(env.LLM_API_KEY) });
      }
      if (req.method === 'GET' && url.pathname === '/api/leads') {
        return sendJson(res, 200, { leads });
      }
      if (req.method === 'POST' && url.pathname === '/api/chat') {
        const body = await readBody(req);
        if (!body.message || !String(body.message).trim()) {
          return sendJson(res, 400, { error: 'message is required' });
        }
        const result = await chat(String(body.message), env);
        if (result.captured) {
          leads.push({ ...result.lead, message: String(body.message), capturedAt: new Date().toISOString() });
        }
        return sendJson(res, 200, result);
      }
      return sendJson(res, 404, { error: 'not found' });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  });
}

module.exports = { createServer };
