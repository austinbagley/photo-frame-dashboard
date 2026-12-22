// Chromium < 84 ignores `gap` on flex containers; compat.css (generated) fakes it with margins on
// every sibling after the first. That needs two helpers at runtime (only when index.html flagged
// html.no-fgap):
//  - bare text in a flex container is a flex item too, but CSS can't give it a margin: wrap it in a <span>.
//  - `* + *` also counts out-of-flow siblings (position:absolute/fixed, display:none), which never take
//    a gap: clear the margin on them, and on the first in-flow item that follows them.
(function () {
  if (!document.documentElement.classList.contains('no-fgap')) return;
  var SEL = __FGAP_SELECTORS__;
  var queued = false;

  function outOfFlow(el) {
    var cs = getComputedStyle(el);
    return cs.display === 'none' || cs.position === 'absolute' || cs.position === 'fixed';
  }

  function run() {
    queued = false;
    var boxes = document.querySelectorAll(SEL), i, n, c;
    for (i = 0; i < boxes.length; i++) {
      for (n = boxes[i].firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 3 && n.nodeValue.trim()) {
          var s = document.createElement('span');
          n.parentNode.insertBefore(s, n);
          s.appendChild(n);
          n = s;
        }
      }
    }
    // Read everything first, then write, to avoid a layout per element.
    var mark = [];
    for (i = 0; i < boxes.length; i++) {
      var seen = false, skipped = false;
      for (c = boxes[i].firstElementChild; c; c = c.nextElementSibling) {
        var off = outOfFlow(c), wantSkip = false, wantFirst = false;
        if (off) { wantSkip = !!c.previousElementSibling; skipped = true; }
        else { wantFirst = skipped && !seen; seen = true; }
        mark.push(c, wantSkip, wantFirst);
      }
    }
    for (i = 0; i < mark.length; i += 3) {
      mark[i].classList.toggle('fgap-skip', mark[i + 1]);
      mark[i].classList.toggle('fgap-first', mark[i + 2]);
    }
    mo.takeRecords(); // our own edits
  }

  var mo = new MutationObserver(function () {
    if (!queued) { queued = true; requestAnimationFrame(run); }
  });
  mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  run();
})();
