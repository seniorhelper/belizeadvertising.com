/* Calculators. Everything runs in the page: nothing typed here is sent anywhere. */
(function () {
  "use strict";
  function usd(x) { return "US$" + x.toLocaleString("en-US", { maximumFractionDigits: x < 100 && x % 1 ? 2 : 0 }); }
  function num(x, d) { return x.toLocaleString("en-US", { maximumFractionDigits: d === undefined ? (x < 10 ? 1 : 0) : d }); }
  var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var RUN = {
    budget: function (v) {
      if (!(v.budget >= 0 && v.cpc > 0 && v.rate >= 0 && v.rate <= 100)) { return null; }
      var c = v.budget / v.cpc, l = c * v.rate / 100;
      return { clicks: num(c, 0), leads: num(l), cost: v.rate > 0 ? usd(v.cpc / (v.rate / 100)) : "-" };
    },
    seats: function (v) {
      if (!(v.seats > 0 && v.sold >= 0 && v.sold <= v.seats && v.trips > 0 && v.price > 0 && v.cost >= 0 && v.share >= 0 && v.share <= 100 && v.party > 0 && v.cpc > 0 && v.book > 0 && v.book <= 100)) { return null; }
      var empty = (v.seats - v.sold) * v.trips, left = v.price - v.cost, cap = left * v.share / 100 * v.party, real = v.cpc / (v.book / 100);
      return { empty: num(empty, 0), left: usd(left), cap: usd(Math.max(0, cap)), real: usd(real),
        say: left <= 0 ? "Each extra guest costs you more than they pay. Fix the price before you advertise." : real <= cap ? "On these numbers the ad fits. You have " + usd(cap - real) + " of room per booking." : "On these numbers the ad costs " + usd(real - cap) + " too much per booking. Raise the booking rate or the price before you spend more." };
    },
    commission: function (v) {
      if (!(v.value > 0 && v.count >= 0 && v.comm >= 0 && v.comm <= 100 && v.move >= 0 && v.move <= 100 && v.fee >= 0 && v.fee <= 100 && v.ad >= 0)) { return null; }
      var total = v.value * v.count * v.comm / 100, m = v.count * v.move / 100, save = m * v.value * v.comm / 100, ads = m * v.ad, fee = m * v.value * v.fee / 100, keep = save - ads - fee, cap = v.value * (v.comm - v.fee) / 100;
      return { total: usd(total), moved: num(m), save: usd(save), spend: usd(ads + fee), keep: (keep < 0 ? "-" : "") + usd(Math.abs(keep)), cap: usd(Math.max(0, cap)),
        say: v.ad <= cap ? "Direct wins on these numbers, as long as each booking costs under " + usd(cap) + " in ads." : "The platform is cheaper on these numbers. Direct ads must cost under " + usd(Math.max(0, cap)) + " a booking." };
    },
    property: function (v) {
      if (!(v.budget > 0 && v.cpl > 0 && v.call > 0 && v.call <= 100 && v.visit > 0 && v.visit <= 100 && v.buy > 0 && v.buy <= 100)) { return null; }
      var l = v.budget / v.cpl, c = l * v.call / 100, t = c * v.visit / 100, s = t * v.buy / 100;
      return { leads: num(l), calls: num(c), visits: num(t), cost: usd(Math.round(v.budget / s)), months: num(1 / s, 1), say: "Plan the budget for at least " + num(Math.ceil(1 / s), 0) + (Math.ceil(1 / s) === 1 ? " month" : " months") + " of ads plus closing time, not for one weekend." };
    },
    dates: function (v) {
      if (!(v.month >= 0 && v.month < 12 && v.lead >= 0 && v.lead <= 400 && v.build >= 0 && v.build <= 120 && v.run > 0 && v.run <= 180)) { return null; }
      var now = new Date(); now.setHours(0, 0, 0, 0);
      var a = new Date(now.getFullYear(), v.month, 1); if (a <= now) { a = new Date(now.getFullYear() + 1, v.month, 1); }
      function back(d, k) { var x = new Date(d); x.setDate(x.getDate() - k); return x; }
      function f(d) { return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }); }
      var end = back(a, v.lead), live = back(end, v.run), build = back(live, v.build);
      return { arrive: MON[v.month] + " " + a.getFullYear(), build: f(build), live: f(live), end: f(end),
        say: build < now ? (live < now ? "You are already inside the selling window. Start now, and add an offer for guests who book late." : "The build date has passed. Use one simple page and one ad so you can still go live on time.") : "You have " + num(Math.round((build - now) / 864e5), 0) + " days before the work needs to begin." };
    },
    split: function (v) {
      var s = 0, i, o = {}; for (i = 0; i < 12; i++) { if (!(v["m" + i] >= 0)) { return null; } s += v["m" + i]; }
      if (!(v.year >= 0) || !s) { return null; }
      for (i = 0; i < 12; i++) { o["o" + i] = usd(Math.round(v.year * v["m" + i] / s)); }
      return o;
    }
  };
  document.querySelectorAll("[data-calc]").forEach(function (box) {
    var fn = RUN[box.dataset.calc], told = false;
    function go() {
      var v = {}; box.querySelectorAll("[data-in]").forEach(function (el) { v[el.dataset.in] = parseFloat(el.value); });
      var r = fn(v);
      box.querySelectorAll("[data-out]").forEach(function (el) { el.textContent = r ? (r[el.dataset.out] || "") : (el.dataset.out === "say" ? "Check the numbers: one of them is empty or out of range." : "-"); });
    }
    box.addEventListener("input", function () { go(); if (!told && window.bzaCalc) { told = true; window.bzaCalc(box.dataset.calc); } });
    go();
  });
})();
