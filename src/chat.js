'use strict';

// Chat brain: rule-based FAQ answers + lead capture.
// If LLM_API_KEY is set, free-form questions are answered by an
// OpenAI-compatible chat API instead (see callLLM below).

const BUSINESS = {
  name: 'Northwind Home Services',
  hours: 'Monday to Saturday, 8am-8pm',
  services: 'plumbing, HVAC, and electrical repairs',
  area: 'the greater metro area',
};

const FAQ_RULES = [
  {
    intent: 'greeting',
    patterns: [/^(hi|hello|hey|good (morning|afternoon|evening))\b/i],
    reply: () => `Hi there! Welcome to ${BUSINESS.name}. Ask me about pricing, opening hours, or booking a visit — or leave your name and phone number and we'll call you back.`,
  },
  {
    intent: 'pricing',
    patterns: [/price|cost|how much|quote|estimate|charge/i],
    reply: () => 'Most jobs start with a free on-site estimate, so you know the exact price before any work begins. Tell me what you need fixed and I can book that estimate for you.',
  },
  {
    intent: 'hours',
    patterns: [/open|hours|when|time|available/i],
    reply: () => `We're open ${BUSINESS.hours}. Emergency call-outs are available outside those hours for existing customers.`,
  },
  {
    intent: 'services',
    patterns: [/service|do you (do|offer)|plumb|hvac|heating|cooling|electric|repair/i],
    reply: () => `We handle ${BUSINESS.services} across ${BUSINESS.area}. What are you dealing with? I can book a technician or arrange a callback.`,
  },
  {
    intent: 'booking',
    patterns: [/book|appointment|schedule|visit|come (out|over)/i],
    reply: () => 'Happy to book that. What name should I put it under, and what is the best phone number or email to confirm the time?',
  },
  {
    intent: 'human',
    patterns: [/human|person|agent|call me|phone number|talk to/i],
    reply: () => 'Of course — leave your name and phone number here and a real person from the team will call you back during opening hours.',
  },
  {
    intent: 'thanks',
    patterns: [/thank|thanks|great|perfect/i],
    reply: () => "You're welcome! Anything else I can help with?",
  },
];

const FALLBACK =
  "I can help with pricing, opening hours, services, and booking a visit. " +
  'Or leave your name and phone number and the team will call you back.';

/** Extract lead details (name / email / phone) from a free-text message. */
function extractLead(text) {
  const lead = {};
  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  if (email) lead.email = email[0];
  const phone = text.match(/(\+?\d[\d\s().-]{6,}\d)/);
  if (phone && phone[1].replace(/\D/g, '').length >= 7) lead.phone = phone[1].trim();
  const name =
    text.match(/my name is ([A-Za-z][A-Za-z' -]{1,40})/i) ||
    text.match(/(?:i am|i'm|this is) ([A-Z][a-z]+(?: [A-Z][a-z]+)?)\b/);
  if (name) lead.name = name[1].trim().replace(/[.,!?]+$/, '');
  return lead;
}

function hasContact(lead) {
  return Boolean(lead.email || lead.phone);
}

/**
 * Rule-based reply. Returns { reply, intent, lead, captured }.
 * `captured` is true when the message contained contact details worth saving.
 */
function ruleBasedReply(message) {
  const text = String(message || '').trim();
  const lead = extractLead(text);
  const captured = hasContact(lead);

  if (captured) {
    const first = lead.name ? `, ${lead.name.split(' ')[0]}` : '';
    return {
      reply: `Thanks${first} — I've saved your details and the team will reach out shortly. Anything else you'd like to add about the job?`,
      intent: 'lead-capture',
      lead,
      captured,
    };
  }

  for (const rule of FAQ_RULES) {
    if (rule.patterns.some((p) => p.test(text))) {
      return { reply: rule.reply(), intent: rule.intent, lead, captured };
    }
  }
  return { reply: FALLBACK, intent: 'fallback', lead, captured };
}

/**
 * Optional LLM answer via any OpenAI-compatible chat-completions endpoint.
 * Enabled only when LLM_API_KEY is set in the environment. Never hard-code keys.
 */
async function callLLM(message, env = process.env, fetchFn = fetch) {
  const apiKey = env.LLM_API_KEY;
  if (!apiKey) return null;
  const url = env.LLM_API_URL || 'https://api.openai.com/v1/chat/completions';
  const model = env.LLM_MODEL || 'gpt-4o-mini';
  const res = await fetchFn(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: 'system',
          content:
            `You are the website assistant for ${BUSINESS.name} (${BUSINESS.services}, open ${BUSINESS.hours}). ` +
            'Answer briefly and helpfully. If the visitor wants a booking or callback, ask for their name and phone number or email. Never invent prices.',
        },
        { role: 'user', content: String(message) },
      ],
    }),
  });
  if (!res.ok) throw new Error(`LLM API responded ${res.status}`);
  const data = await res.json();
  const content = data && data.choices && data.choices[0] && data.choices[0].message
    ? data.choices[0].message.content
    : null;
  return content ? String(content).trim() : null;
}

/**
 * Full reply pipeline: lead capture first (deterministic), then LLM if
 * configured, then rule-based FAQ as the always-available fallback.
 */
async function chat(message, env = process.env) {
  const rule = ruleBasedReply(message);
  if (rule.captured || rule.intent !== 'fallback') return { ...rule, engine: 'rules' };
  try {
    const llm = await callLLM(message, env);
    if (llm) return { reply: llm, intent: 'llm', lead: rule.lead, captured: false, engine: 'llm' };
  } catch {
    // Fall through to the rule-based fallback below.
  }
  return { ...rule, engine: 'rules' };
}

module.exports = { BUSINESS, extractLead, hasContact, ruleBasedReply, callLLM, chat };
