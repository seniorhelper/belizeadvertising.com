/* Hero. The boats, guests and sunrise are one short pre-rendered clip. Dragging the sun (or the slider)
   moves through it. When the clip rests on its first or last frame, a sharp still takes over and a small
   shader keeps the water moving, with a ripple under the pointer. */
(function () {
  "use strict";
  var hero = document.querySelector(".hero"); if (!hero) { return; }
  var plate = hero.querySelector(".plate"), vid = plate.querySelector("video"), full = plate.querySelector(".full"), cv = plate.querySelector("canvas");
  var sun = hero.querySelector(".sun"), rng = hero.querySelector("input[type=range]"), copy = hero.querySelector(".season p");
  var calm = matchMedia("(prefers-reduced-motion: reduce)");
  /* where the sun sits in the picture at eleven points of the clip, as parts of its width and height */
  var SX = [.446, .4542, .4762, .5088, .5484, .5921, .6364, .678, .7128, .737, .7461], SY = [.2745, .271, .2613, .2471, .2296, .2103, .1904, .1717, .1557, .1446, .1403];
  var k = 0, want = 0, mode = "wait", dur = 0, ready = false, seen = true, raf = 0, last = 0, drag = false;

  function at(A, u) { var p = Math.max(0, Math.min(1, u)) * 10, i = Math.min(9, Math.floor(p)); return A[i] + (A[i + 1] - A[i]) * (p - i); }
  function words(u) { return u < .06 ? "Quiet dock" : u < .4 ? "First boats arriving" : u < .8 ? "Filling up" : "Full dock"; }
  function paint() {
    sun.style.left = at(SX, k) * 100 + "%"; sun.style.top = at(SY, k) * 100 + "%";
    hero.style.setProperty("--k", k.toFixed(3));
    if (document.activeElement !== rng || mode !== "hand") { rng.value = Math.round(k * 100); }
    rng.setAttribute("aria-valuetext", words(k));
    full.classList.toggle("on", k > .995 && full.complete && full.naturalWidth > 0);
    if (ready) { vid.classList.toggle("on", k > .004); }
    water.rest(k > .995 ? 1 : k < .005 ? 0 : -1);
  }
  function seek() { if (!ready || vid.seeking) { return; } var t = Math.min(dur - .02, k * dur); if (Math.abs(vid.currentTime - t) > .012) { vid.currentTime = Math.max(0, t); } }
  function frame(t) {
    raf = 0; if (!seen || document.hidden) { return; }
    var dt = Math.min(60, t - last); last = t;
    if (mode === "play") { k = vid.ended ? 1 : Math.min(1, vid.currentTime / (dur - .02)); paint(); if (k >= 1) { mode = "rest"; } }
    else if (mode === "hand") { var d = want - k; k = Math.abs(d) < .002 ? want : k + d * (1 - Math.exp(-dt / 90)); paint(); seek(); }
    water.draw(t);
    if (mode === "play" || mode === "hand" && (k !== want || drag) || water.live()) { raf = requestAnimationFrame(frame); }
  }
  function go() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function hand(u) { want = Math.max(0, Math.min(1, u)); if (mode !== "hand") { mode = "hand"; vid.pause(); } sun.classList.add("used"); if (!ready) { k = want; load(); } if (calm.matches) { k = want; paint(); seek(); } go(); }

  /* ---- sun and slider ---- */
  function fromX(px) { var r = plate.getBoundingClientRect(), x = (px - r.left) / r.width, i; if (x <= SX[0]) { return 0; } for (i = 0; i < 10; i++) { if (x <= SX[i + 1]) { return (i + (x - SX[i]) / (SX[i + 1] - SX[i])) / 10; } } return 1; }
  var grab = 0;
  sun.addEventListener("pointerdown", function (e) { var r = sun.getBoundingClientRect(); grab = e.clientX - (r.left + r.width / 2); drag = true; try { sun.setPointerCapture(e.pointerId); } catch (z) { /* fine */ } e.preventDefault(); });
  sun.addEventListener("pointermove", function (e) { if (drag) { hand(fromX(e.clientX - grab)); } });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { sun.addEventListener(n, function () { drag = false; }); });
  rng.addEventListener("input", function () { hand(rng.value / 100); });

  /* ---- moving water ---- */
  var water = (function () {
    var gl = null, prog, U = {}, T = [], which = -1, on = 0, t0 = performance.now(), px = -9, py = -9, pt = -9, none = { rest: function () {}, draw: function () {}, live: function () { return false; }, touch: function () {} };
    if (calm.matches) { return none; }
    try { gl = cv.getContext("webgl", { alpha: false, antialias: false, failIfMajorPerformanceCaveat: !/[?&]gl=1/.test(location.search) }); } catch (e) { gl = null; }
    if (!gl) { return none; }
    var V = "attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
    var F = "precision highp float;varying vec2 u;uniform sampler2D a,m;uniform float t;uniform vec3 q;uniform vec2 s;" +
      "float n(vec2 p,float f){return sin(p.x*1.7+f+1.3*sin(p.y*1.1-f*.6))*.5+sin(p.y*2.3-f*1.2+1.7*sin(p.x*.8+f*.4))*.5;}" +
      "void main(){float d=max(0.,(u.y-.29)/.71);float w=texture2D(m,u).r;vec2 g=vec2((u.x-.42)/(d+.06)*9.,3.4/(d+.06)*2.6);" +
      "vec2 o=vec2(n(g,t*1.5),n(g.yx*1.3+3.,t*1.25))*(.0006+.0036*d);" +
      "vec2 c=(u-q.xy)*vec2(1.5,2.6);float r=length(c),e=t-q.z;float h=0.;if(e<3.){h=sin((r-e*.13)*95.)*exp(-abs(r-e*.13)*26.)*exp(-e*1.3);o+=normalize(c+1e-5)*h*.006;}" +
      "float w2=w*texture2D(m,u+o).r;vec3 k=texture2D(a,u+o*w2).rgb;float b=dot(k,vec3(.33));" +
      "k+=w2*max(0.,n(g*2.1+7.,t*2.2)-.55)*smoothstep(.55,.95,b)*.55;k+=w2*h*.10;gl_FragColor=vec4(k,1.);}";
    function sh(ty, src) { var x = gl.createShader(ty); gl.shaderSource(x, src); gl.compileShader(x); return x; }
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, V)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, F)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { return none; }
    gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var lp = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    ["a", "m", "t", "q", "s"].forEach(function (x) { U[x] = gl.getUniformLocation(prog, x); }); gl.uniform1i(U.m, 1);
    function tex(im) { var x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); [["MIN_FILTER", "LINEAR"], ["MAG_FILTER", "LINEAR"], ["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"]].forEach(function (z) { gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + z[0]], gl[z[1]]); }); return x; }
    var pic = full, mask = new Image(), okT = null;
    function make() { if (okT || !pic.complete || !pic.naturalWidth || !mask.complete || !mask.naturalWidth) { return; } okT = [tex(pic), tex(mask)]; size(); go(); }
    function size() { var w = Math.min(1600, Math.round(plate.clientWidth * Math.min(1.5, window.devicePixelRatio || 1))); cv.width = w; cv.height = Math.round(w / 1.5); gl.viewport(0, 0, cv.width, cv.height); }
    addEventListener("resize", function () { if (okT) { size(); go(); } });
    cv.addEventListener("webglcontextlost", function () { okT = null; cv.classList.remove("on"); which = -1; });
    return {
      load: function () { mask.onload = make; pic.addEventListener("load", make); mask.src = cv.dataset.mask; make(); },
      rest: function (w) { which = w; cv.classList.toggle("on", w === 1 && !!okT); },
      live: function () { return which === 1 && !!okT; },
      touch: function (x, y) { px = x; py = y; pt = (performance.now() - t0) / 1000; },
      draw: function (t) {
        if (which !== 1 || !okT) { return; } cv.classList.add("on");
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, okT[0]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, okT[1]);
        gl.uniform1f(U.t, (t - t0) / 1000); gl.uniform3f(U.q, px, py, pt); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  })();
  var lx = 0, ly = 0;
  hero.addEventListener("pointermove", function (e) { if (Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly) < 46) { return; } lx = e.clientX; ly = e.clientY; poke(e); });
  hero.addEventListener("pointerdown", poke);
  function poke(e) { var r = plate.getBoundingClientRect(); water.touch((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }

  /* ---- loading: the still first frame is already on screen, everything else comes after it ---- */
  var asked = false;
  function load() {
    if (asked) { return; } asked = true;
    full.src = full.dataset.src; if (water.load) { water.load(); }
    full.addEventListener("load", paint);
    /* fetched whole, so dragging never waits for the network */
    fetch(vid.dataset.src).then(function (r) { if (!r.ok) { throw new Error("clip"); } return r.blob(); }).then(function (b) { vid.src = URL.createObjectURL(b); vid.load(); }).catch(function () { vid.src = vid.dataset.src; vid.load(); });
  }
  vid.addEventListener("loadedmetadata", function () { dur = vid.duration || 0; });
  vid.addEventListener("canplay", function () {
    if (ready || !dur) { return; } ready = true; sun.classList.add("on");
    if (mode === "hand" || calm.matches) { paint(); seek(); return; }
    mode = "play"; var p = vid.play();
    if (p && p.catch) { p.catch(function () { if (mode === "play") { mode = "still"; } }); }
    go();
  });
  vid.addEventListener("seeked", function () { if (mode === "hand") { seek(); } });
  vid.addEventListener("error", function () { sun.classList.remove("on"); });
  if ("IntersectionObserver" in window) { new IntersectionObserver(function (en) { seen = en[0].isIntersecting; if (mode === "play") { if (seen) { vid.play().catch(function () {}); } else { vid.pause(); } } if (seen) { go(); } }, { threshold: .02 }).observe(hero); }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { if (mode === "play" && seen) { vid.play().catch(function () {}); } go(); } });
  if (calm.matches) { sun.classList.add("on"); }
  if (document.readyState === "complete") { load(); } else { addEventListener("load", load); setTimeout(load, 1500); }
})();
