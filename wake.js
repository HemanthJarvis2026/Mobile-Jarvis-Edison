// "Hey Jarvis" add-on for index.html. Load it after the inline script.
(() => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return add("Wake word is not supported in this browser. Try Chrome.", "error");

  // Edit these. Use full numbers with country code.
  const CONTACTS = { mom: "+910000000000", dad: "+910000000000" };
  const SITES = {
    youtube: "https://youtube.com",
    google: "https://google.com",
    gmail: "https://mail.google.com",
    whatsapp: "https://web.whatsapp.com",
    github: "https://github.com"
  };
  const WAKE = /\b(?:hey|hi|hay)[\s,]+(?:jarvis|jervis|jarwis)\b[\s,.!]*/i;

  const listener = new SR();
  listener.lang = "en-IN";
  listener.continuous = true;
  let awakeUntil = 0, running = false, blocked = false;

  function say(text) {
    add("J.A.R.V.I.S: " + text);
    speak(text);
  }

  // Shows a tappable link when the browser will not open something by itself
  function offerLink(url, label) {
    const a = document.createElement("a");
    a.href = url; a.target = "_blank"; a.textContent = label;
    a.style.color = "#00ffb3";
    add("").appendChild(a);
  }

  function handle(command) {
    const clean = command.trim().replace(/[.!?]+$/, "");
    let m;
    if ((m = clean.match(/^open\s+(.+)$/i))) {
      const name = m[1].toLowerCase().replace(/\s+/g, "");
      if (Object.hasOwn(SITES, name)) {
        const tab = window.open(SITES[name], "_blank");
        if (tab) { tab.opener = null; say("Opening " + name + ", Boss."); }
        else { say("Pop-up blocked. Tap the link, Boss."); offerLink(SITES[name], "Open " + name); }
        return;
      }
    }
    if ((m = clean.match(/^call\s+(.+)$/i))) {
      const who = m[1].toLowerCase().replace(/^my\s+/, "");
      const digits = who.replace(/[\s-]/g, "");
      const number = Object.hasOwn(CONTACTS, who) ? CONTACTS[who]
        : /^\+?\d{3,15}$/.test(digits) ? digits : null;
      if (!number) return say("I don't have a number for " + who + ", Boss.");
      say("Opening the dialer for " + who + ", Boss.");
      offerLink("tel:" + number, "Call " + who);
      location.href = "tel:" + number;
      return;
    }
    $("msg").value = clean;
    sendMessage();
  }

  listener.onresult = e => {
    // Ignore Jarvis hearing its own voice
    if (speechSynthesis.speaking) return;
    const heard = e.results[e.results.length - 1][0].transcript.trim();
    const wake = heard.match(WAKE);
    if (wake) {
      const rest = heard.slice(wake.index + wake[0].length);
      if (rest) { awakeUntil = 0; handle(rest); }
      else { awakeUntil = Date.now() + 10000; say("Yes, Boss?"); }
    } else if (Date.now() < awakeUntil) {
      awakeUntil = 0;
      handle(heard);
    }
  };

  listener.onstart = () => {
    running = true;
    setStatus("voiceStatus", "● SAY HEY JARVIS", "online");
  };
  listener.onerror = e => {
    if (e.error === "not-allowed" || e.error === "service-not-allowed") {
      blocked = true;
      add("Allow the microphone for this site, then reload.", "error");
    }
  };
  // Browsers stop listening after a while, so restart
  listener.onend = () => {
    running = false;
    if (!blocked && !document.hidden) setTimeout(start, 500);
  };

  function start() {
    if (running || blocked) return;
    try { listener.start(); } catch (e) { /* already starting */ }
  }

  // The wake listener replaces the mic button
  $("mic-btn").hidden = true;
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  document.addEventListener("click", start);
  start();
})();
