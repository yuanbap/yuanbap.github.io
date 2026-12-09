/* ============================================================
   Portfolio behaviour: theme toggle, scroll reveal, live network
   panel fed by the Network Information and Navigation Timing APIs.
   ============================================================ */

(function () {
  "use strict";

  // ---------- theme ----------
  var root = document.documentElement;
  var stored = null;
  try { stored = localStorage.getItem("theme"); } catch (e) { /* private mode */ }

  var prefersLight = window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: light)").matches;

  root.setAttribute("data-theme", stored || (prefersLight ? "light" : "dark"));

  var toggle = document.getElementById("themeToggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) { /* ignore */ }
    });
  }

  // ---------- year ----------
  var year = document.getElementById("year");
  if (year) { year.textContent = String(new Date().getFullYear()); }

  // ---------- scroll reveal ----------
  var targets = document.querySelectorAll(".section .card, .hero-stats div");
  if ("IntersectionObserver" in window) {
    targets.forEach(function (el) { el.classList.add("reveal"); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    targets.forEach(function (el) { io.observe(el); });
  }

  // ---------- live connection panel ----------
  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) { el.textContent = value; }
  }

  var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (conn) {
    setText("netType", conn.effectiveType ? conn.effectiveType.toUpperCase() : "unknown");
    setText("netDown", conn.downlink ? conn.downlink + " Mbps (estimate)" : "not reported");
    setText("netRtt", conn.rtt != null ? conn.rtt + " ms (estimate)" : "not reported");
  } else {
    setText("netType", "API unavailable");
    setText("netDown", "this browser hides it");
    setText("netRtt", "this browser hides it");
  }

  var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  if (nav) {
    var dns = nav.domainLookupEnd - nav.domainLookupStart;
    var connT = nav.connectEnd - nav.connectStart;
    var ttfb = nav.responseStart - nav.requestStart;
    setText("tDns", dns > 0 ? Math.round(dns) + " ms" : "cached");
    setText("tConn", connT > 0 ? Math.round(connT) + " ms" : "reused");
    setText("tTtfb", ttfb > 0 ? Math.round(ttfb) + " ms" : "n/a");
  }

  setText("pScheme", location.protocol.replace(":", "").toUpperCase());
  setText("pHost", location.host || "local file");
  setText("pHttp", nav && nav.nextHopProtocol ? nav.nextHopProtocol : "reported in DevTools");

  // ---------- machine-readable snapshot ----------
  // Written into the DOM so that a headless browser run can read the numbers
  // back out (browser_metrics.py); the visible panel above shows the same data.
  function publishSnapshot() {
  var snapshot = {
    url: location.href,
    protocol: location.protocol.replace(":", ""),
    host: location.host,
    http_protocol: nav && nav.nextHopProtocol ? nav.nextHopProtocol : null,
    transfer_size: nav ? nav.transferSize : null,
    encoded_body_size: nav ? nav.encodedBodySize : null,
    navigation: nav ? {
      redirect_ms: Math.round(nav.redirectEnd - nav.redirectStart),
      dns_ms: Math.round(nav.domainLookupEnd - nav.domainLookupStart),
      tcp_ms: Math.round(nav.connectEnd - nav.connectStart),
      tls_ms: Math.round(nav.secureConnectionStart > 0 ? nav.connectEnd - nav.secureConnectionStart : 0),
      request_ms: Math.round(nav.responseStart - nav.requestStart),
      response_ms: Math.round(nav.responseEnd - nav.responseStart),
      dom_interactive_ms: Math.round(nav.domInteractive - nav.startTime),
      dom_complete_ms: Math.round(nav.domComplete - nav.startTime),
      load_ms: Math.round(nav.loadEventEnd - nav.startTime)
    } : null,
    connection: conn ? {
      effective_type: conn.effectiveType || null,
      downlink_mbps: conn.downlink || null,
      rtt_ms: conn.rtt != null ? conn.rtt : null
    } : null,
    resources: performance.getEntriesByType("resource").map(function (r) {
      return { name: r.name, protocol: r.nextHopProtocol || null, ms: Math.round(r.duration) };
    })
  };

  var holder = document.getElementById("netdata") || document.createElement("pre");
  holder.id = "netdata";
  holder.hidden = true;
  holder.textContent = JSON.stringify(snapshot);
  document.body.appendChild(holder);
  }

  // publish now (so a snapshot always exists) and again after load, when
  // loadEventEnd and the resource list are final
  publishSnapshot();
  window.addEventListener("load", publishSnapshot);

  // ---------- copy-to-clipboard for the command block ----------
  var pre = document.querySelector(".code-card pre");
  if (pre && navigator.clipboard) {
    pre.style.cursor = "pointer";
    pre.title = "Click to copy these commands";
    pre.addEventListener("click", function () {
      navigator.clipboard.writeText(pre.innerText).then(function () {
        var old = pre.title;
        pre.title = "Copied";
        setTimeout(function () { pre.title = old; }, 1200);
      });
    });
  }
}());
