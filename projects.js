/* Projects page: syntax colouring and the replayed script output.
   Each .demo block needs: .demo-code code (the source), .demo-out pre (the output),
   .demo-data (a JSON recording of the run) and optionally a .demo-replay button. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // Tiny Python colouring: comments, strings, keywords, numbers
  function highlight(src) {
    var re = /(#[^\n]*)|(f?"(?:[^"\\\n]|\\.)*"|f?'(?:[^'\\\n]|\\.)*')|\b(import|from|as|while|for|in|if|elif|else|and|or|not|def|return|True|False|None|break|continue|try|except|with|class)\b|\b(\d+(?:\.\d+)?)\b/g;
    var out = '';
    var last = 0;
    var m;
    while ((m = re.exec(src))) {
      out += esc(src.slice(last, m.index));
      var cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : 'n';
      out += '<span class="tk-' + cls + '">' + esc(m[0]) + '</span>';
      last = re.lastIndex;
    }
    return out + esc(src.slice(last));
  }

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function setup(demo) {
    var code = demo.querySelector('.demo-code code');
    var pre = demo.querySelector('.demo-out pre');
    var dataEl = demo.querySelector('.demo-data');
    var button = demo.querySelector('.demo-replay');
    if (!code || !pre || !dataEl) { return; }

    var steps;
    try { steps = JSON.parse(dataEl.textContent); } catch (e) { return; }

    code.innerHTML = highlight(code.textContent);

    // Screen readers get the whole recording once. The animated copy is hidden from them.
    var full = steps.map(function (s) { return s.s + (s.t === 'in' ? '\n' : ''); }).join('');
    var sr = document.createElement('p');
    sr.className = 'sr-only';
    sr.textContent = 'Recorded output of the script: ' + full;
    pre.parentNode.insertBefore(sr, pre);
    pre.setAttribute('aria-hidden', 'true');
    pre.textContent = '';

    var token = 0;
    var running = false;
    var played = false;
    var lastEnd = 0;

    function add(node) {
      pre.appendChild(node);
      pre.scrollTop = pre.scrollHeight;
    }

    async function play() {
      var mine = ++token;
      running = true;
      played = true;
      pre.textContent = '';
      for (var i = 0; i < steps.length; i++) {
        if (mine !== token) { return; }
        var step = steps[i];
        if (step.t === 'out') {
          add(document.createTextNode(step.s));
          if (!reduceMotion) { await sleep(400); }
        } else {
          var span = document.createElement('span');
          span.className = 'typed';
          add(span);
          if (reduceMotion) {
            span.textContent = step.s;
          } else {
            for (var c = 0; c < step.s.length; c++) {
              if (mine !== token) { return; }
              span.textContent += step.s.charAt(c);
              await sleep(70);
            }
            await sleep(250);
          }
          add(document.createTextNode('\n'));
          if (!reduceMotion) { await sleep(300); }
        }
      }
      if (mine === token) {
        running = false;
        lastEnd = Date.now();
      }
    }

    // Play once when the demo scrolls into view (works on phones and desktops)
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && !played) {
            play();
            io.disconnect();
          }
        });
      }, { threshold: 0.35 });
      io.observe(demo);
    } else {
      play();
    }

    // Replay when the mouse passes over it again (not while it is running)
    demo.addEventListener('mouseenter', function () {
      if (played && !running && Date.now() - lastEnd > 1000) { play(); }
    });

    if (button) { button.addEventListener('click', play); }
  }

  Array.prototype.forEach.call(document.querySelectorAll('.demo'), setup);
})();
