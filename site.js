/* darklightpuppet.org — site behaviour
   1 spoiler gates · 2 Vaelith glyphs + hover translations · 3 newsletter signup
   4 sticky signup bar · 5 name forge · 6 Hope's core ring · 7 word builder · 8 glyph key */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. spoiler gates (unchanged behaviour) */
  $$("[data-reveal]").forEach(function (b) {
    b.addEventListener("click", function () {
      var g = b.closest("[data-gate]");
      g.querySelector(".gated").hidden = false; b.remove();
      g.querySelector(".gatewarn").classList.add("open");
    });
  });

  /* 2. Altharian sound chart (Vaelith Language Foundation v2.1, section 3) */
  var SOUND = {
    A: "ah", B: "b", C: "k with a puff of air", D: "d", E: "eh", F: "f", G: "g (as in go)", H: "h",
    I: "ee", J: "zh (as in vision)", K: "k", L: "l", M: "m", N: "n", O: "oh", P: "p",
    Q: "k from the back of the throat", R: "r, tapped (as in Spanish pero)", S: "s", T: "t", U: "oo",
    V: "v", W: "w", X: "ch as in Scottish loch", Y: "y before a vowel; uh anywhere else", Z: "z"
  };
  var RESONANT = "AEIOULMNRVH"; // open vowels + resonant sounds carry the second voice
  function glyphs(word, cls) {
    var s = document.createElement("span");
    s.className = "vx" + (cls ? " " + cls : "");
    s.setAttribute("data-g", word);
    s.setAttribute("aria-hidden", "true");
    s.textContent = word;
    return s;
  }
  // Any element with data-vw="WORD" becomes glyphs; its data-en / data-say drive the tooltip.
  $$("[data-vw]").forEach(function (el) {
    var w = el.getAttribute("data-vw");
    el.insertBefore(glyphs(w), el.firstChild);
    if (!el.hasAttribute("tabindex")) el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", "Vaelith " + w + (el.dataset.say ? ", said " + el.dataset.say : "") + (el.dataset.en ? ", means " + el.dataset.en : ""));
  });

  /* tooltip: hover, keyboard focus, or tap */
  var tip = document.createElement("div");
  tip.id = "vtip"; tip.setAttribute("role", "tooltip"); tip.hidden = true;
  document.body.appendChild(tip);
  var tipFor = null;
  function showTip(el) {
    var d = el.dataset, h = "";
    if (d.lat) h += '<b class="lat">' + d.lat + "</b>";
    if (d.say) h += '<span class="say">say it: ' + d.say + "</span>";
    if (d.en) h += '<span class="en">' + d.en + "</span>";
    if (d.note) h += '<span class="note">' + d.note + "</span>";
    tip.innerHTML = h; tip.hidden = false; tipFor = el;
    var r = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
    var x = Math.max(8, Math.min(window.innerWidth - tw - 8, r.left + r.width / 2 - tw / 2));
    var y = r.top - th - 12; if (y < 60) y = r.bottom + 12;
    tip.style.left = x + "px"; tip.style.top = y + "px";
    el.classList.add("lit");
  }
  function hideTip() { if (tipFor) tipFor.classList.remove("lit"); tip.hidden = true; tipFor = null; }
  function tipTarget(e) { return e.target.closest && e.target.closest("[data-en],[data-lat]"); }
  document.addEventListener("pointerover", function (e) { if (e.pointerType === "touch") return; var t = tipTarget(e); if (t) showTip(t); });
  document.addEventListener("pointerout", function (e) { if (e.pointerType === "touch") return; var t = tipTarget(e); if (t && !t.contains(e.relatedTarget)) hideTip(); });
  document.addEventListener("focusin", function (e) { var t = tipTarget(e); if (t) showTip(t); });
  document.addEventListener("focusout", hideTip);
  document.addEventListener("click", function (e) {
    var t = tipTarget(e);
    if (t) { if (tipFor === t) hideTip(); else showTip(t); } else if (!tip.contains(e.target)) hideTip();
  });
  window.addEventListener("scroll", hideTip, { passive: true });

  /* 3. newsletter signup: every form.sigform posts to /api/subscribe */
  var loadedAt = Date.now();
  function wireForm(f) {
    var t = f.querySelector("input[name=t]"); if (t) t.value = loadedAt;
    var out = f.querySelector(".sigmsg");
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var fd = new FormData(f), data = {};
      fd.forEach(function (v, k) { data[k] = v; });
      var btn = f.querySelector("button"); btn.disabled = true; btn.dataset.label = btn.dataset.label || btn.textContent; btn.textContent = "Sending…";
      fetch("/api/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (j) {
          if (j.ok) {
            f.classList.add("done");
            out.innerHTML = "<b>Check your inbox.</b> One click in the email from news@darklightpuppet.org confirms it.";
            try { localStorage.setItem("sig", "sent"); } catch (_) {}
            var bar = $("#sigbar"); if (bar) bar.remove();
          } else {
            out.textContent = j.code === "bad_email" ? "That email address doesn't look right. Try again?" : "Something went wrong on our end. Please try again in a minute.";
          }
        })
        .catch(function () { out.textContent = "Couldn't reach the server. Check your connection and try again."; })
        .then(function () { btn.disabled = false; btn.textContent = btn.dataset.label; });
    });
  }
  function formHTML(id) {
    return '<form class="sigform" action="/api/subscribe" method="post" autocomplete="on">' +
      '<label class="vh" for="' + id + 'n">First name (optional)</label><input id="' + id + 'n" name="firstname" placeholder="First name (optional)" maxlength="60" autocomplete="given-name">' +
      '<label class="vh" for="' + id + 'e">Email</label><input id="' + id + 'e" name="email" type="email" required placeholder="you@email.com" autocomplete="email">' +
      '<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><input type="hidden" name="t">' +
      '<button class="btn primary" type="submit">Join the signal</button>' +
      '<p class="sigmsg" role="status" aria-live="polite"></p></form>';
  }
  $$("[data-signup]").forEach(function (slot, i) { slot.innerHTML = formHTML("sf" + i); });
  $$("form.sigform").forEach(wireForm);

  /* confirmation banners from the DOI redirect (?subscribed=1) or no-JS form post (?signup=…) */
  var q = new URLSearchParams(location.search), banner = null;
  if (q.get("subscribed") === "1") { banner = "<b>You're in. Welcome to the wards.</b> Your welcome email is on its way."; try { localStorage.setItem("sig", "in"); } catch (_) {} }
  else if (q.get("signup") === "check") banner = "<b>Check your inbox.</b> One click in the email confirms your signup.";
  else if (q.get("signup") === "error") banner = "Signup hit a snag. Please try again below.";
  if (banner) {
    var b = document.createElement("div"); b.className = "banner"; b.setAttribute("role", "status");
    b.innerHTML = banner + ' <button aria-label="Close">×</button>';
    b.querySelector("button").onclick = function () { b.remove(); };
    var nav = $("nav.top"); if (nav) nav.insertAdjacentElement("afterend", b); else document.body.insertBefore(b, document.body.firstChild);
  }

  /* 4. sticky signup bar on every page (dismiss = hidden for 14 days; gone once signed up) */
  var sig = null; try { sig = localStorage.getItem("sig"); } catch (_) {}
  var dism = 0; try { dism = +localStorage.getItem("sigbar_x") || 0; } catch (_) {}
  if (!sig && Date.now() - dism > 14 * 864e5) {
    var bar = document.createElement("aside"); bar.id = "sigbar"; bar.setAttribute("aria-label", "Newsletter signup");
    bar.innerHTML = '<span class="vx" data-g="SOVREL" aria-hidden="true">SOVREL</span><p><b>Get the signal.</b> New releases, sales and lore, straight to your inbox.</p>' +
      '<button class="btn primary" type="button" data-open>Join free</button><button class="x" type="button" aria-label="Hide for now">×</button>';
    document.body.appendChild(bar);
    var home = $("#signup");
    bar.querySelector("[data-open]").onclick = function () {
      if (home) { home.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); var e = home.querySelector("input[type=email]"); if (e) setTimeout(function () { e.focus({ preventScroll: true }); }, 600); return; }
      openModal();
    };
    bar.querySelector(".x").onclick = function () { try { localStorage.setItem("sigbar_x", Date.now()); } catch (_) {} bar.remove(); };
    setTimeout(function () { bar.classList.add("up"); }, 1200);
    if (home && "IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { bar.classList.toggle("tuck", es[0].isIntersecting); }, { threshold: .2 }).observe(home);
    }
  }
  function openModal() {
    var m = $("#sigmodal");
    if (!m) {
      m = document.createElement("dialog"); m.id = "sigmodal";
      m.innerHTML = '<button class="x" type="button" aria-label="Close">×</button><h2>Signal from the Wards</h2>' +
        "<p>New releases, sales and behind-the-scenes lore. No spam. Unsubscribe any time.</p>" + formHTML("mf") +
        '<p class="fine">You\'ll get one email to confirm. <a href="/privacy.html">Privacy</a></p>';
      document.body.appendChild(m);
      wireForm(m.querySelector("form"));
      m.querySelector(".x").onclick = function () { m.close(); };
      m.addEventListener("click", function (e) { if (e.target === m) m.close(); });
    }
    if (m.showModal) m.showModal(); else m.setAttribute("open", "");
    var e = m.querySelector("input[type=email]"); if (e) e.focus();
  }

  /* 5. name forge: your name in Altharian glyphs, with the echo slider */
  var forge = $("#forge");
  var LEVELS = ["", "Whisper", "Calm", "Heightened", "Strong feeling", "Raised voice", "Yell"];
  if (forge) {
    var inp = $("#fname", forge), out = $("#fout", forge), lat = $("#flat", forge), lvl = $("#flevel", forge), lvlName = $("#flevelname", forge);
    var render = function () {
      var raw = (inp.value || "").toUpperCase().replace(/[^A-Z ]/g, "").replace(/\s+/g, " ").slice(0, 24);
      var name = raw.trim() || "DARK";
      out.innerHTML = "";
      var grp = null;
      name.split("").forEach(function (ch, i) {
        if (ch === " ") { grp = null; return; }
        if (!grp) { grp = document.createElement("span"); grp.className = "wd"; out.appendChild(grp); }
        var s = glyphs(ch, RESONANT.indexOf(ch) >= 0 ? "res" : "");
        s.dataset.lat = ch; s.dataset.say = SOUND[ch];
        s.dataset.en = RESONANT.indexOf(ch) >= 0 ? "carries the echo" : "hard sound: stays clean";
        s.removeAttribute("aria-hidden"); s.setAttribute("aria-label", ch);
        s.tabIndex = 0;
        s.style.animationDelay = (reduce ? 0 : i * 60) + "ms";
        grp.appendChild(s);
      });
      out.style.setProperty("--n", Math.max(5, Math.max.apply(null, name.split(" ").map(function (w) { return w.length; }))));
      lat.textContent = name;
      out.setAttribute("aria-label", name + " written in Altharian glyphs");
    };
    var setLevel = function () { var v = +lvl.value; forge.style.setProperty("--e", v); lvlName.textContent = LEVELS[v]; };
    inp.addEventListener("input", render); lvl.addEventListener("input", setLevel);
    render(); setLevel();
    $("#fsave", forge).addEventListener("click", function () { savePNG(lat.textContent, +lvl.value); });
  }
  function savePNG(name, level) {
    var font = '"Altharian"';
    (document.fonts ? document.fonts.load("100px " + font) : Promise.resolve()).then(function () {
      var W = 1200, H = 630, c = document.createElement("canvas"); c.width = W; c.height = H;
      var x = c.getContext("2d");
      x.fillStyle = "#0b0c0f"; x.fillRect(0, 0, W, H);
      var g = x.createRadialGradient(W / 2, H / 2 - 40, 10, W / 2, H / 2 - 40, 520);
      g.addColorStop(0, "rgba(143,91,255,.28)"); g.addColorStop(1, "rgba(143,91,255,0)");
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.textAlign = "center"; x.textBaseline = "middle";
      var size = 190; x.font = size + "px " + font;
      while (x.measureText(name).width > W - 140 && size > 40) { size -= 6; x.font = size + "px " + font; }
      var cy = H / 2 - 50;
      for (var k = 2; k >= 1; k--) { // ghost voices behind
        x.globalAlpha = Math.min(.5, .1 + level * .05) / k;
        x.fillStyle = "#b28cff";
        x.fillText(name, W / 2 + k * level * 2.2, cy - k * level * 1.6);
        x.fillText(name, W / 2 - k * level * 2.6, cy + k * level * 1.8);
      }
      x.globalAlpha = 1; x.shadowColor = "rgba(143,91,255,.9)"; x.shadowBlur = 30; x.fillStyle = "#d9c8ff";
      x.fillText(name, W / 2, cy); x.shadowBlur = 0;
      x.fillStyle = "#e6e3dc"; x.font = "bold 46px Georgia, serif"; x.fillText(name, W / 2, H / 2 + 120);
      x.fillStyle = "#9a978f"; x.font = "22px Arial Narrow, Arial, sans-serif";
      x.fillText("MY NAME IN ALTHARIAN GLYPHS", W / 2, 54);
      x.fillStyle = "#c8382c"; x.fillText("DARK: A STRYDER TRILOGY  ·  DARKLIGHTPUPPET.ORG", W / 2, H - 44);
      c.toBlob(function (blob) {
        var file = new File([blob], name.toLowerCase().replace(/\s+/g, "-") + "-altharian.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] }) && /Mobi|Android/i.test(navigator.userAgent)) {
          navigator.share({ files: [file], title: name + " in Altharian", text: "My name in Altharian glyphs. darklightpuppet.org" }).catch(function () {});
          return;
        }
        var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name;
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      });
    });
  }

  /* 6. Hope's core: a band of gouged marks, all but the last few (Krasis, Ch. 1) */
  var core = $("#core");
  if (core) {
    var NS = "http://www.w3.org/2000/svg", R = 150, n = 34, survivors = "SOVREL";
    var svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "-200 -200 400 400"); svg.setAttribute("aria-hidden", "true");
    var ring = document.createElementNS(NS, "g"); ring.setAttribute("class", "band");
    var pool = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for (var i = 0; i < n + survivors.length; i++) {
      var a = (i / (n + survivors.length)) * 360 - 90, live = i >= n;
      var t = document.createElementNS(NS, "text");
      t.setAttribute("class", live ? "mark live" : "mark gone");
      t.setAttribute("transform", "rotate(" + a + ") translate(" + R + ",0) rotate(90)");
      t.textContent = live ? survivors[i - n] : pool[(i * 7 + 3) % 26];
      ring.appendChild(t);
      if (!live) { // the gouge
        var l = document.createElementNS(NS, "line");
        l.setAttribute("class", "gouge"); l.setAttribute("transform", "rotate(" + a + ") translate(" + R + ",0) rotate(" + (70 + (i * 37) % 40) + ")");
        l.setAttribute("x1", -13); l.setAttribute("x2", 13); l.setAttribute("y1", -6); l.setAttribute("y2", 4);
        ring.appendChild(l);
      }
    }
    var spin = document.createElementNS(NS, "animateTransform");
    spin.setAttribute("attributeName", "transform"); spin.setAttribute("type", "rotate");
    spin.setAttribute("from", "0"); spin.setAttribute("to", "360"); spin.setAttribute("dur", "120s"); spin.setAttribute("repeatCount", "indefinite");
    if (!reduce) ring.appendChild(spin);
    svg.appendChild(ring);
    var glow = document.createElementNS(NS, "circle"); glow.setAttribute("r", 70); glow.setAttribute("class", "heart"); svg.appendChild(glow);
    core.querySelector(".ring").appendChild(svg);
  }

  /* 7. word builder: NA- + root + who-ending + KA (section 5, grammar) */
  var bld = $("#builder");
  if (bld) {
    var ROOTS = { THAL: ["stand", "stands"], VOL: ["stay", "stays"], KOR: ["make", "makes"], SOV: ["remain", "remains"] };
    var WHO = { A: "I", E: "you", O: "she", I: "we", U: "they" };
    var V = { A: "ah", E: "eh", I: "ee", O: "oh", U: "oo" };
    var sayIt = function (w) { // stress on the first syllable; split before a consonant that starts a new syllable
      var units = [];
      for (var k = 0; k < w.length; k++) {
        if ((w[k] === "T" || w[k] === "S") && w[k + 1] === "H") { units.push(w[k] + "H"); k++; } else units.push(w[k]);
      }
      var syl = [], cur = [];
      units.forEach(function (u, ix) {
        var nx = units[ix + 1];
        if (!V[u] && nx && V[nx] && cur.some(function (c) { return V[c]; })) { syl.push(cur); cur = []; }
        cur.push(u);
      });
      syl.push(cur);
      return syl.map(function (s, ix) {
        var o = s.map(function (u) { return V[u] || u.toLowerCase(); }).join("");
        return ix === 0 ? o.toUpperCase() : o;
      }).join("-");
    };
    var state = { neg: false, root: "THAL", who: "I", ask: false };
    var draw = function () {
      var word = (state.neg ? "NA" : "") + state.root + state.who;
      var full = word + (state.ask ? " KA" : "");
      var subj = WHO[state.who], third = state.who === "O", verb = ROOTS[state.root], en;
      if (state.ask) en = (third ? "does " : "do ") + subj + (state.neg ? " not " : " ") + verb[0] + "?";
      else if (state.neg) en = subj + (third ? " does not " : " do not ") + verb[0];
      else en = subj + " " + (third ? verb[1] : verb[0]);
      var o = $("#bout", bld); o.innerHTML = ""; o.appendChild(glyphs(full));
      $("#blat", bld).textContent = full + (state.ask ? "?" : "");
      $("#bsay", bld).textContent = sayIt(word) + (state.ask ? " kah?" : "");
      $("#ben", bld).textContent = en.charAt(0).toUpperCase() + en.slice(1);
      $$("[data-k]", bld).forEach(function (btn) {
        var k = btn.dataset.k, v = btn.dataset.v;
        btn.setAttribute("aria-pressed", String(k === "neg" || k === "ask" ? state[k] : state[k] === v));
      });
    };
    $$("[data-k]", bld).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var k = btn.dataset.k;
        if (k === "neg" || k === "ask") state[k] = !state[k]; else state[k] = btn.dataset.v;
        draw();
      });
    });
    draw();
    window.__vaelithSay = sayIt; // exposed for testing
  }

  /* 8. glyph key: all 26 */
  var abc = $("#abc");
  if (abc) {
    Object.keys(SOUND).forEach(function (ch) {
      var b = document.createElement("span"); b.className = "key"; b.tabIndex = 0;
      b.dataset.lat = ch; b.dataset.say = SOUND[ch];
      b.dataset.en = RESONANT.indexOf(ch) >= 0 ? "carries the echo" : "hard sound: stays clean";
      b.setAttribute("aria-label", ch + ": say it " + SOUND[ch]);
      b.appendChild(glyphs(ch)); var l = document.createElement("small"); l.textContent = ch; b.appendChild(l);
      abc.appendChild(b);
    });
  }

  /* reveal-on-scroll */
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: .12 });
    $$(".rise").forEach(function (el) { io.observe(el); });
  } else $$(".rise").forEach(function (el) { el.classList.add("in"); });
})();
