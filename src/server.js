'use strict';

const { createServer } = require('./app');

const port = Number(process.env.PORT) || 3000;
createServer().listen(port, () => {
  console.log(`AI Website Chatbot demo running at http://localhost:${port}`);
  console.log(process.env.LLM_API_KEY ? 'LLM mode: on' : 'LLM mode: off (rule-based FAQ) — set LLM_API_KEY to enable');
});
