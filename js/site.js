/* Menu, email link and lead forms. */
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var b = document.querySelector(".menu"), n = document.getElementById("nav");
  function set(o) { n.classList.toggle("open", o); b.setAttribute("aria-expanded", o ? "true" : "false"); b.setAttribute("aria-label", o ? "Close menu" : "Open menu"); }
  if (b && n) {
    b.addEventListener("click", function () { set(!n.classList.contains("open")); });
    n.addEventListener("click", function (e) { if (e.target.closest("a")) { set(false); } });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && n.classList.contains("open")) { set(false); b.focus(); } });
  }
  document.querySelectorAll("a.eml").forEach(function (a) { var e = atob(a.dataset.a) + String.fromCharCode(64) + atob(a.dataset.b); a.href = "mailto:" + e; a.textContent = e; });

  document.querySelectorAll("form.lead").forEach(function (f) {
    var msg = f.querySelector(".msg"), btn = f.querySelector("button[type=submit]"), label = btn.textContent, busy = false;
    function say(t, k) { msg.className = "msg " + (k || ""); msg.textContent = t; }
    function stop(el, t) { say(t, "bad"); el.setAttribute("aria-invalid", "true"); el.focus(); }
    f.addEventListener("input", function (e) { e.target.removeAttribute("aria-invalid"); });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy || f.elements._honey.value) { return; }
      var req = f.querySelectorAll("[required]"), i, em = f.elements.email, ph = f.elements.phone;
      for (i = 0; i < req.length; i++) { if (!req[i].value.trim()) { stop(req[i], "Please fill in: " + f.querySelector('label[for="' + req[i].id + '"]').textContent + "."); return; } }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em.value.trim())) { stop(em, "Please check your email address."); return; }
      if (ph.value.replace(/\D/g, "").length < 7) { stop(ph, "Please check your phone or WhatsApp number."); return; }
      busy = true; btn.disabled = true; btn.textContent = "Sending"; say("Sending your request.");
      fetch("https://clients.eyetoad.com/lead/send.php", { method: "POST", headers: { Accept: "application/json" }, body: new FormData(f) })
        .then(function (r) { if (!r.ok) { throw new Error("send"); } return r.json(); })
        .then(function (j) {
          if (!j || String(j.success) !== "true" && j.ok !== true) { throw new Error("send"); }
          var old = f.querySelector(".lead-rescue"); if (old) { old.remove(); }
          say("Sent. We typically get back to you within 24 to 48 hours.", "good"); f.reset(); btn.textContent = "Request sent";
          if (window.bzaLead) { window.bzaLead(f.id); }
        })
        .catch(function () { busy = false; btn.disabled = false; btn.textContent = label; say("That did not go through. Your answers are still here: try again, or call 1-800-481-8638.", "bad"); });
    });
  });
})();
