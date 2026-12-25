document.documentElement.classList.add("js");
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag("js", new Date());
gtag("config", "G-PN3XHHETK5");
(function () {
  function send(n, p) { try { gtag("event", n, p); } catch (e) { /* analytics must never break the page */ } }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:"]');
    if (a) { send("phone_click", { phone_number: a.getAttribute("href").slice(4), link_text: (a.textContent || "").trim().slice(0, 60) }); }
  }, true);
  /* site.js calls this once a lead has really been accepted */
  window.bzaLead = function (id) { send("generate_lead", { form_id: id }); };
  window.bzaCalc = function (id) { send("estimator_use", { form_id: id }); };
})();
