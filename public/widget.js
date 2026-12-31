/*
 * Embeddable chat widget. Add to any website with:
 *   <script src="https://your-server/widget.js" data-api="https://your-server" defer></script>
 * data-api defaults to the origin the script was loaded from.
 * Programmatic API: window.AIChatWidget.open() / .close() / .send("text")
 */
(function () {
  var script = document.currentScript;
  var apiBase = (script && script.getAttribute('data-api')) ||
    (script && script.src ? new URL(script.src).origin : '');

  var style = document.createElement('style');
  style.textContent =
    '#acw-btn{position:fixed;right:22px;bottom:22px;z-index:9999;background:linear-gradient(135deg,#2563eb,#06b6d4);color:#fff;border:0;' +
    'border-radius:999px;padding:15px 22px;font:700 15px Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 14px 34px rgba(37,99,235,.45);' +
    'transition:transform .18s ease,box-shadow .18s ease}' +
    '#acw-btn:hover{transform:translateY(-2px);box-shadow:0 18px 40px rgba(37,99,235,.5)}' +
    '#acw-panel{position:fixed;right:22px;bottom:92px;z-index:9999;width:min(380px,calc(100vw - 32px));height:540px;' +
    'max-height:calc(100vh - 124px);background:#fff;border-radius:20px;box-shadow:0 28px 70px rgba(2,8,23,.38);' +
    'display:none;flex-direction:column;overflow:hidden;font-family:Inter,system-ui,sans-serif;border:1px solid #e6ebf2}' +
    '#acw-panel.acw-open{display:flex;animation:acw-in .22s ease}' +
    '@keyframes acw-in{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:none}}' +
    '#acw-head{background:linear-gradient(150deg,#070d1a,#10204a);color:#fff;padding:16px 18px;display:flex;gap:12px;align-items:center}' +
    '#acw-avatar{width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,#2563eb,#06b6d4);display:grid;place-items:center;font-size:20px;flex:none}' +
    '#acw-head b{font-size:15.5px;display:block}' +
    '#acw-head small{color:#a9bedd;font-size:12.5px;display:flex;align-items:center;gap:6px;margin-top:2px}' +
    '#acw-dot{width:8px;height:8px;border-radius:50%;background:#34d399;display:inline-block}' +
    '#acw-close{margin-left:auto;background:rgba(255,255,255,.1);color:#fff;border:0;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:15px}' +
    '#acw-close:hover{background:rgba(255,255,255,.22)}' +
    '#acw-log{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:9px;background:linear-gradient(180deg,#f8fafc,#eef4fb)}' +
    '.acw-msg{max-width:84%;padding:10px 13px;border-radius:16px;font-size:14.5px;line-height:1.5;white-space:pre-wrap;box-shadow:0 2px 8px rgba(2,8,23,.06)}' +
    '.acw-bot{background:#fff;color:#0b1428;align-self:flex-start;border-bottom-left-radius:5px;border:1px solid #e6ebf2}' +
    '.acw-user{background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;align-self:flex-end;border-bottom-right-radius:5px}' +
    '.acw-time{font-size:10.5px;color:#94a3b8;align-self:flex-start;margin:-4px 0 2px 4px}' +
    '.acw-time.user{align-self:flex-end;margin:-4px 4px 2px 0}' +
    '#acw-chips{display:flex;gap:7px;flex-wrap:wrap;padding:0 16px 10px;background:#eef4fb}' +
    '.acw-chip{border:1.5px solid #c7dbfc;background:#fff;color:#1d4ed8;padding:6px 12px;border-radius:999px;font-size:12.5px;font-weight:650;cursor:pointer}' +
    '.acw-chip:hover{background:#dbeafe}' +
    '#acw-typing{display:none;align-self:flex-start;background:#fff;border:1px solid #e6ebf2;border-radius:16px;border-bottom-left-radius:5px;padding:12px 14px}' +
    '#acw-typing i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#94a3b8;margin-right:4px;animation:acw-blink 1.1s infinite}' +
    '#acw-typing i:nth-child(2){animation-delay:.18s}#acw-typing i:nth-child(3){animation-delay:.36s;margin-right:0}' +
    '@keyframes acw-blink{0%,80%,100%{opacity:.25;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}' +
    '#acw-form{display:flex;gap:9px;padding:12px;border-top:1px solid #e6ebf2;background:#fff}' +
    '#acw-input{flex:1;border:1.5px solid #e6ebf2;border-radius:12px;padding:11px 13px;font-size:14.5px;background:#fbfdff}' +
    '#acw-input:focus{outline:none;border-color:#2563eb;box-shadow:0 0 0 4px rgba(37,99,235,.14)}' +
    '#acw-send{background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;border:0;border-radius:12px;padding:11px 17px;font-weight:750;cursor:pointer}' +
    '#acw-send:hover{filter:brightness(1.08)}' +
    '@media(max-width:480px){#acw-panel{right:16px;bottom:86px}#acw-btn{right:16px;bottom:16px}}';
  document.head.appendChild(style);

  var btn = document.createElement('button');
  btn.id = 'acw-btn';
  btn.textContent = '💬 Chat with us';
  btn.setAttribute('aria-label', 'Open chat');
  document.body.appendChild(btn);

  var panel = document.createElement('div');
  panel.id = 'acw-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Chat with Northwind Home Services');
  panel.innerHTML =
    '<div id="acw-head"><div id="acw-avatar">🤖</div><div><b>Northwind Assistant</b>' +
    '<small><span id="acw-dot"></span>Online · replies instantly</small></div>' +
    '<button id="acw-close" aria-label="Close chat">✕</button></div>' +
    '<div id="acw-log"></div>' +
    '<div id="acw-chips"></div>' +
    '<form id="acw-form"><input id="acw-input" placeholder="Ask about pricing, hours, booking…" autocomplete="off" aria-label="Type your message">' +
    '<button id="acw-send" type="submit">Send</button></form>';
  document.body.appendChild(panel);

  var log = panel.querySelector('#acw-log');
  var input = panel.querySelector('#acw-input');
  var chipsBox = panel.querySelector('#acw-chips');
  var greeted = false;

  var typing = document.createElement('div');
  typing.id = 'acw-typing';
  typing.innerHTML = '<i></i><i></i><i></i>';
  log.appendChild(typing);

  function nowTime() {
    return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  function addMsg(text, who) {
    var div = document.createElement('div');
    div.className = 'acw-msg ' + (who === 'user' ? 'acw-user' : 'acw-bot');
    div.textContent = text;
    log.insertBefore(div, typing);
    var time = document.createElement('div');
    time.className = 'acw-time' + (who === 'user' ? ' user' : '');
    time.textContent = nowTime();
    log.insertBefore(time, typing);
    log.scrollTop = log.scrollHeight;
  }
  function renderChips() {
    var chips = ['💰 Pricing', '🕗 Opening hours', '📅 Book a visit', '🙋 Talk to a human'];
    chipsBox.innerHTML = '';
    chips.forEach(function (label) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'acw-chip';
      chip.textContent = label;
      chip.addEventListener('click', function () { send(label.replace(/^\S+\s/, '')); });
      chipsBox.appendChild(chip);
    });
  }
  function send(text) {
    text = String(text || '').trim();
    if (!text) return;
    open();
    addMsg(text, 'user');
    typing.style.display = 'block';
    log.scrollTop = log.scrollHeight;
    fetch(apiBase + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text })
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        typing.style.display = 'none';
        addMsg(data.reply || 'Sorry, something went wrong.', 'bot');
      })
      .catch(function () {
        typing.style.display = 'none';
        addMsg('Sorry, I could not reach the server. Please try again.', 'bot');
      });
  }
  function open() {
    panel.classList.add('acw-open');
    if (!greeted) {
      greeted = true;
      addMsg('Hi! 👋 Ask me about pricing, opening hours, or booking a visit — or leave your name and phone number for a callback.', 'bot');
      renderChips();
    }
    input.focus();
  }
  function close() { panel.classList.remove('acw-open'); }

  btn.addEventListener('click', function () {
    if (panel.classList.contains('acw-open')) close(); else open();
  });
  panel.querySelector('#acw-close').addEventListener('click', close);
  panel.querySelector('#acw-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var text = input.value;
    input.value = '';
    send(text);
  });

  window.AIChatWidget = { open: open, close: close, send: send };
})();
