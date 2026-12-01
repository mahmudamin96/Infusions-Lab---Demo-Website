/* Infusions Lab — floating chat assistant ("Ila")
   Scripted, on-page assistant: greets, answers common questions with
   keyword intents, and routes visitors to the finder, readiness check,
   contact form or WhatsApp. Swap `reply()` for a real API later. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const chat = $('#chat');
  if (!chat) return;
  const panel = $('#chatPanel'), launch = $('#chatLaunch'), closeBtn = $('#chatClose'), resetBtn = $('#chatReset');
  const log = $('#chatLog'), quick = $('#chatQuick'), body = $('#chatBody');
  const form = $('#chatForm'), input = $('#chatInput'), speak = $('#chatSpeak');
  const teaser = $('#chatTeaser');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }
  };

  const WA = 'https://wa.me/8801711000000';
  const MAIN = [
    { label: 'Chat live with an expert', href: WA, primary: true, ext: true },
    { label: 'Book a discovery call', href: '#contact' },
    { label: 'Find the right program', intent: 'programs' }
  ];

  /* ---------- Knowledge: keyword intents ---------- */
  const INTENTS = [
    { id: 'hello', k: ['hi', 'hello', 'hey', 'salam', 'assalamu', 'good morning', 'good afternoon'],
      a: ['Hello! Happy to help. Are you exploring a program for your team, or looking for something specific?'],
      q: MAIN },
    { id: 'programs', k: ['program', 'programs', 'course', 'training', 'workshop', 'offer', 'service', 'fit', 'which one', 'right program'],
      a: ['We run seven focused capability programs. Which challenge is closest to yours?'],
      q: [
        { label: 'Adopting AI tools at work', intent: 'ai' },
        { label: 'Leadership & management', intent: 'leadership' },
        { label: 'Sales & negotiation', intent: 'sales' },
        { label: 'Culture, feedback or conflict', intent: 'culture' },
        { label: 'Cybersecurity awareness', intent: 'cyber' }
      ] },
    { id: 'ai', k: ['ai', 'artificial', 'chatgpt', 'copilot', 'gemini', 'prompt', 'automation', 'genai'],
      a: ['<b>AI Adoption</b> is our flagship. We move teams from AI tools bought to AI tools used, with policies, prompt libraries and workflows built around their real work.',
          'A good first step is the free <a href="#readiness">AI Readiness Check</a>: 12 questions, 5 minutes, and a PDF report.'],
      q: [{ label: 'Take the AI Readiness Check', href: '#readiness', primary: true }, { label: 'Book a discovery call', href: '#contact' }, { label: 'See other programs', intent: 'programs' }] },
    { id: 'leadership', k: ['leader', 'leadership', 'manager', 'management', 'delegat', 'coach', 'supervisor'],
      a: ['<b>Leadership Foundations</b> equips new and mid-level managers to set direction, delegate and coach with confidence. It pairs well with <b>Start-Stop-Continue</b> for building feedback habits.'],
      q: [{ label: 'Book a discovery call', href: '#contact', primary: true }, { label: 'How does the process work?', intent: 'process' }, { label: 'See other programs', intent: 'programs' }] },
    { id: 'sales', k: ['sales', 'sell', 'negotiat', 'deal', 'pipeline', 'client', 'customer', 'revenue'],
      a: ['<b>Sales & Negotiation Mastery</b> builds structured discovery, value framing and negotiation drills that protect margin. It is practical, role-play heavy and measured on real deals.'],
      q: [{ label: 'Book a discovery call', href: '#contact', primary: true }, { label: 'See results from clients', href: '#results' }, { label: 'See other programs', intent: 'programs' }] },
    { id: 'culture', k: ['culture', 'feedback', 'conflict', 'team', 'engagement', 'toxic', 'morale', 'behaviour', 'behavior', 'start-stop', 'start stop'],
      a: ['Two programs fit here: <b>Organizational Culture Design</b> shapes the environment your strategy needs, and <b>Feedback & Conflict Resolution</b> gives people a shared language for hard conversations.'],
      q: [{ label: 'Use the program finder', href: '#finder', primary: true }, { label: 'Book a discovery call', href: '#contact' }, { label: 'See other programs', intent: 'programs' }] },
    { id: 'cyber', k: ['cyber', 'security', 'phishing', 'scam', 'social engineering', 'shadow ai', 'password', 'breach'],
      a: ['<b>Cybersecurity Readiness</b> turns your people into a first line of defence against phishing, social engineering and shadow-AI risks, with simulations and short refreshers.'],
      q: [{ label: 'Book a discovery call', href: '#contact', primary: true }, { label: 'See other programs', intent: 'programs' }] },
    { id: 'process', k: ['process', 'how do you work', 'how it works', 'approach', 'method', 'steps', 'diagnose'],
      a: ['Every engagement runs in four steps: <b>Diagnose</b> the real gap, <b>Design</b> around your context, <b>Deliver</b> live sessions with practice, then <b>Embed</b> habits with tools and follow-ups.'],
      q: [{ label: 'See how we work', href: '#process' }, { label: 'Book a discovery call', href: '#contact', primary: true }] },
    { id: 'price', k: ['price', 'pricing', 'cost', 'fee', 'budget', 'quote', 'how much', 'charge', 'rate', 'taka', 'bdt', 'usd'],
      a: ['Pricing depends on team size, format and how much customisation you need, so we quote after a short discovery call. Most programs are delivered for cohorts of 15 to 30 people.'],
      q: [{ label: 'Request a quote', href: '#contact', primary: true }, { label: 'Chat live with an expert', href: WA, ext: true }] },
    { id: 'duration', k: ['how long', 'duration', 'week', 'weeks', 'days', 'hours', 'timeline', 'schedule', 'when can'],
      a: ['A typical program runs 4 to 8 weeks: a diagnostic, 2 to 4 live sessions, and embed follow-ups. Intensive one-day formats are available for leadership offsites.'],
      q: [{ label: 'Book a discovery call', href: '#contact', primary: true }, { label: 'See how we work', href: '#process' }] },
    { id: 'where', k: ['where', 'location', 'onsite', 'on-site', 'online', 'remote', 'virtual', 'dhaka', 'office', 'in person'],
      a: ['We are based in Dhaka and deliver on-site across Bangladesh, plus live online sessions for distributed or international teams.'],
      q: [{ label: 'Book a discovery call', href: '#contact', primary: true }, { label: 'Chat live with an expert', href: WA, ext: true }] },
    { id: 'clients', k: ['client', 'clients', 'case', 'result', 'results', 'proof', 'testimonial', 'worked with', 'industries', 'industry'],
      a: ['We have worked with teams across banking, telecom, FMCG, tech and development organisations. You can see outcomes in our case studies.'],
      q: [{ label: 'See case studies', href: '#cases' }, { label: 'See results', href: '#results' }, { label: 'Book a discovery call', href: '#contact', primary: true }] },
    { id: 'readiness', k: ['readiness', 'assessment', 'check', 'score', 'audit', 'quiz'],
      a: ['The <b>AI Readiness Check</b> is free: 12 questions on tools, skills, policy and use cases. You see your score instantly and get a full PDF report by email.'],
      q: [{ label: 'Start the assessment', href: '#readiness', primary: true }, { label: 'Find the right program', intent: 'programs' }] },
    { id: 'human', k: ['human', 'person', 'agent', 'expert', 'talk to', 'speak to', 'call me', 'phone', 'whatsapp', 'contact', 'email', 'reach'],
      a: ['Of course. You can reach a consultant on WhatsApp right now, or email <a href="mailto:hello@infusionslab.io">hello@infusionslab.io</a>. We reply within one business day.'],
      q: [{ label: 'Chat on WhatsApp', href: WA, primary: true, ext: true }, { label: 'Book a discovery call', href: '#contact' }] },
    { id: 'thanks', k: ['thanks', 'thank you', 'thx', 'great', 'perfect', 'awesome', 'ok', 'okay', 'cool'],
      a: ['My pleasure! Anything else I can help with?'], q: MAIN }
  ];
  const FALLBACK = {
    a: ['I may not have the right answer for that yet. A consultant can help directly, or you can pick one of these:'],
    q: MAIN
  };
  const byId = id => INTENTS.find(i => i.id === id);

  function match(text) {
    const t = ' ' + text.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ') + ' ';
    let best = null, score = 0;
    INTENTS.forEach(intent => {
      let s = 0;
      intent.k.forEach(k => { if (k.length <= 3 ? t.includes(' ' + k + ' ') : t.includes(k)) s += k.length > 6 ? 2 : 1; });
      // greetings/thanks only win when nothing more specific matched
      if (intent.id === 'hello' || intent.id === 'thanks') s *= 0.5;
      if (s > score) { score = s; best = intent; }
    });
    return best || FALLBACK;
  }

  /* ---------- Rendering ---------- */
  const scrollDown = () => body.scrollTo({ top: body.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });

  function addMsg(html, who) {
    const li = document.createElement('li');
    li.className = 'chat-msg ' + who;
    if (who === 'me') li.textContent = html; else li.innerHTML = html;
    log.appendChild(li);
    scrollDown();
    return li;
  }

  function setQuick(items) {
    quick.innerHTML = '';
    (items || []).forEach((it, i) => {
      const el = document.createElement(it.href ? 'a' : 'button');
      el.className = 'chat-q' + (it.primary ? ' is-primary' : '');
      el.textContent = it.label;
      el.style.animationDelay = (reduced ? 0 : i * 60) + 'ms';
      if (it.href) {
        el.href = it.href;
        if (it.ext) { el.target = '_blank'; el.rel = 'noopener'; }
        el.addEventListener('click', () => { if (it.href.startsWith('#') && innerWidth < 760) close(); });
      } else {
        el.type = 'button';
        el.addEventListener('click', () => ask(it.label, it.intent));
      }
      quick.appendChild(el);
    });
    scrollDown();
  }

  let busy = false;
  function respond(intent) {
    busy = true;
    setQuick([]);
    const lines = intent.a.slice();
    const next = () => {
      if (!lines.length) { busy = false; setQuick(intent.q); return; }
      const typing = addMsg('<i></i><i></i><i></i>', 'bot typing');
      const line = lines.shift();
      const wait = reduced ? 150 : Math.min(1400, 450 + line.length * 6);
      setTimeout(() => {
        typing.remove();
        addMsg(line, 'bot');
        if (voiceReplies) say(line);
        next();
      }, wait);
    };
    next();
  }

  function ask(text, intentId) {
    if (busy || !text.trim()) return;
    addMsg(text.trim(), 'me');
    respond(intentId ? byId(intentId) : match(text));
  }

  function greet() {
    log.innerHTML = '';
    respond({
      a: ['Hi there! I\'m <b>Ila</b>, the Infusions Lab assistant. We help organisations in Bangladesh turn training into habits that stick, from AI adoption to leadership.',
          'What would you like to improve in your team right now?'],
      q: MAIN
    });
  }

  /* ---------- Open / close ---------- */
  let started = false;
  function open() {
    chat.dataset.state = 'open';
    chat.classList.add('is-seen');
    panel.setAttribute('aria-hidden', 'false');
    launch.setAttribute('aria-expanded', 'true');
    launch.setAttribute('aria-label', 'Close chat');
    hideTeaser(true);
    if (!started) { started = true; greet(); }
    setTimeout(() => { if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true }); }, 350);
  }
  function close() {
    chat.dataset.state = 'closed';
    panel.setAttribute('aria-hidden', 'true');
    launch.setAttribute('aria-expanded', 'false');
    launch.removeAttribute('aria-label');
    stopListening();
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (panel.contains(document.activeElement)) launch.focus({ preventScroll: true });
  }
  const toggle = () => (chat.dataset.state === 'open' ? close() : open());

  launch.addEventListener('click', toggle);
  closeBtn.addEventListener('click', close);
  resetBtn.addEventListener('click', () => { if (!busy) greet(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && chat.dataset.state === 'open') close(); });
  form.addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; ask(v); });
  // Any on-page link to "#chat" opens the assistant
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href="#chat"]');
    if (a) { e.preventDefault(); e.stopImmediatePropagation(); open(); }
  }, true);

  /* ---------- Teaser bubble ---------- */
  function hideTeaser(remember) {
    if (teaser.hidden) return;
    teaser.hidden = true;
    if (remember) store.set('il-chat-teaser', '1');
  }
  if (!store.get('il-chat-teaser')) {
    setTimeout(() => { if (chat.dataset.state !== 'open') teaser.hidden = false; }, 6000);
  }
  teaser.addEventListener('click', e => {
    if (e.target.closest('.chat-teaser-x')) { e.stopPropagation(); hideTeaser(true); chat.classList.add('is-seen'); return; }
    open();
  });

  /* ---------- Voice: speech-to-text in, text-to-speech out ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, listening = false, voiceReplies = false;
  function say(html) {
    if (!window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(html.replace(/<[^>]+>/g, ''));
    u.lang = 'en-GB'; u.rate = 1.02;
    u.onstart = () => chat.classList.add('is-talking');
    u.onend = () => chat.classList.remove('is-talking');
    speechSynthesis.speak(u);
  }
  function stopListening() { if (rec && listening) rec.stop(); }
  if (SR) {
    speak.hidden = false;
    rec = new SR();
    rec.lang = 'en-US'; rec.interimResults = true; rec.maxAlternatives = 1;
    const label = $('span', speak);
    rec.onstart = () => { listening = true; speak.classList.add('is-on'); label.textContent = 'Listening…'; };
    rec.onend = () => {
      listening = false; speak.classList.remove('is-on'); label.textContent = 'Speak now';
      if (input.value.trim()) { const v = input.value; input.value = ''; ask(v); }
    };
    rec.onerror = () => { label.textContent = 'Mic unavailable'; setTimeout(() => { label.textContent = 'Speak now'; }, 1800); };
    rec.onresult = e => { input.value = [...e.results].map(r => r[0].transcript).join(''); };
    speak.addEventListener('click', () => {
      if (listening) { rec.stop(); return; }
      if (window.speechSynthesis) speechSynthesis.cancel();
      voiceReplies = true;
      input.value = '';
      try { rec.start(); } catch (e) { /* already started */ }
    });
  }
})();
