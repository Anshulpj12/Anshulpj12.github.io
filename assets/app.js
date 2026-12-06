(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* --------------------------------------------------------------------------
     1. Scroll Reveal with 1200ms Safety Failsafe
     -------------------------------------------------------------------------- */
  function initReveals() {
    var nodes = document.querySelectorAll('[data-reveal]');
    if (!nodes.length) return;

    function revealAll() {
      for (var i = 0; i < nodes.length; i++) {
        nodes[i].classList.add('is-revealed');
      }
    }

    if (prefersReducedMotion.matches || !('IntersectionObserver' in window)) {
      revealAll();
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
    );

    for (var i = 0; i < nodes.length; i++) {
      observer.observe(nodes[i]);
    }

    window.setTimeout(revealAll, 1200);
  }

  /* --------------------------------------------------------------------------
     2. Unified Hero Kinetic Desk Sorter (WAAPI GPU-Only + Mobile Safe)
     -------------------------------------------------------------------------- */
  function initSimulator() {
    var root = document.querySelector('[data-sim]');
    if (!root) return;

    var stage = root.querySelector('[data-sim-stage]');
    var gate = root.querySelector('[data-sim-gate]');
    var gateRuleEl = root.querySelector('[data-gate-rule]');
    var statusBadge = root.querySelector('[data-sim-badge]');
    var statusText = root.querySelector('[data-sim-status-text]');
    var footerText = root.querySelector('[data-sim-footer]');

    var presetButtons = root.querySelectorAll('[data-sim-preset]');
    var modeButtons = root.querySelectorAll('[data-sim-mode]');
    var chips = Array.prototype.slice.call(root.querySelectorAll('[data-chip]'));
    var folders = Array.prototype.slice.call(root.querySelectorAll('[data-folder]'));

    var presets = {
      downloads: {
        rule: 'Match Type + Ext -> Organized Folders',
        folders: [
          { key: 'pictures', name: 'Pictures/', route: '2026/12' },
          { key: 'documents', name: 'Documents/', route: 'PDF & Docs' },
          { key: 'archive', name: 'Packages/', route: 'ZIP & APK' }
        ],
        targets: {
          photo: 'pictures',
          doc: 'documents',
          shot: 'pictures',
          zip: 'archive',
          clip: 'pictures'
        }
      },
      screenshots: {
        rule: 'Screenshot* -> Pictures/Screenshots',
        folders: [
          { key: 'pictures', name: 'Screenshots/', route: '2026/12' },
          { key: 'documents', name: 'Review/', route: 'Pending' },
          { key: 'archive', name: 'Other/', route: 'Skipped' }
        ],
        targets: {
          photo: 'pictures',
          doc: 'documents',
          shot: 'pictures',
          zip: 'archive',
          clip: 'pictures'
        }
      },
      pcsync: {
        rule: 'QR Paired -> Encrypted Local Wi-Fi',
        folders: [
          { key: 'pictures', name: 'PC Photos/', route: 'Wi-Fi Sync' },
          { key: 'documents', name: 'PC Docs/', route: 'Wi-Fi Sync' },
          { key: 'archive', name: 'Phone Only/', route: 'Local Keep' }
        ],
        targets: {
          photo: 'pictures',
          doc: 'documents',
          shot: 'pictures',
          zip: 'archive',
          clip: 'pictures'
        }
      }
    };

    var activePreset = 'downloads';
    var activeMode = 'dryrun'; // dryrun | apply | undo
    var activeAnimations = [];
    var timers = [];

    function clearTimersAndAnims() {
      while (timers.length) {
        window.clearTimeout(timers.pop());
      }
      while (activeAnimations.length) {
        var anim = activeAnimations.pop();
        try { anim.cancel(); } catch (e) {}
      }
      gate.classList.remove('is-pulsing');
      chips.forEach(function (chip) {
        chip.style.opacity = '';
        chip.style.transform = '';
      });
      folders.forEach(function (f) {
        f.classList.remove('is-receiving');
      });
    }

    function setPressed(buttons, attr, val) {
      buttons.forEach(function (btn) {
        btn.setAttribute('aria-pressed', btn.getAttribute(attr) === val ? 'true' : 'false');
      });
    }

    function updateFolderLabels(mode) {
      var cfg = presets[activePreset];
      var counts = { pictures: 0, documents: 0, archive: 0 };

      chips.forEach(function (chip) {
        var key = chip.getAttribute('data-chip');
        var folderKey = cfg.targets[key];
        counts[folderKey] = (counts[folderKey] || 0) + 1;
      });

      folders.forEach(function (folderEl, idx) {
        var def = cfg.folders[idx];
        folderEl.setAttribute('data-folder-key', def.key);
        folderEl.querySelector('[data-folder-name]').textContent = def.name;
        folderEl.querySelector('[data-folder-route]').textContent =
          mode === 'dryrun' ? 'Preview: ' + def.route : def.route;
        var countEl = folderEl.querySelector('[data-folder-count]');
        if (mode === 'undo') {
          countEl.textContent = '0';
          folderEl.classList.remove('is-dryrun');
        } else if (mode === 'dryrun') {
          countEl.textContent = '+' + (counts[def.key] || 0);
          folderEl.classList.add('is-dryrun');
        } else {
          countEl.textContent = '0';
          folderEl.classList.remove('is-dryrun');
        }
      });

      gateRuleEl.textContent = cfg.rule;
    }

    function findFolderByKey(key) {
      for (var i = 0; i < folders.length; i++) {
        if (folders[i].getAttribute('data-folder-key') === key) return folders[i];
      }
      return folders[0];
    }

    function runMode(mode) {
      activeMode = mode;
      clearTimersAndAnims();
      setPressed(presetButtons, 'data-sim-preset', activePreset);
      setPressed(modeButtons, 'data-sim-mode', activeMode);
      updateFolderLabels(mode);

      if (mode === 'dryrun') {
        statusBadge.className = 'sim-badge';
        statusBadge.textContent = 'Dry-Run';
        statusText.textContent = 'Previewing 5 matched files — 0 files moved';
        footerText.textContent = 'Safe preview mode: zero disk changes made';
        chips.forEach(function (c) {
          c.classList.remove('is-moved');
          c.classList.add('is-floating');
        });
        return;
      }

      if (mode === 'undo') {
        statusBadge.className = 'sim-badge is-undone';
        statusBadge.textContent = 'Undone';
        statusText.textContent = 'Batch restored — all 5 files returned to source';
        footerText.textContent = 'One-tap undo reverses recent local moves';
        chips.forEach(function (c) {
          c.classList.remove('is-moved');
          c.classList.add('is-floating');
        });
        return;
      }

      // Apply Sort animated pass
      statusBadge.className = 'sim-badge is-applied';
      statusBadge.textContent = 'Sorting';
      statusText.textContent = 'Applying active rules locally on device...';
      footerText.textContent = 'Staged stability check protects in-progress downloads';

      var cfg = presets[activePreset];
      var liveCounts = { pictures: 0, documents: 0, archive: 0 };

      if (prefersReducedMotion.matches || typeof chips[0].animate !== 'function') {
        chips.forEach(function (c) {
          c.classList.remove('is-floating');
          c.classList.add('is-moved');
          var fKey = cfg.targets[c.getAttribute('data-chip')];
          liveCounts[fKey] = (liveCounts[fKey] || 0) + 1;
        });
        folders.forEach(function (f) {
          var k = f.getAttribute('data-folder-key');
          f.querySelector('[data-folder-count]').textContent = String(liveCounts[k] || 0);
        });
        statusBadge.textContent = 'Sorted';
        statusText.textContent = '5 files organized locally · Undo ready';
        return;
      }

      chips.forEach(function (chip, idx) {
        chip.classList.remove('is-floating', 'is-moved');
        var delayMs = idx * 170;

        var tId = window.setTimeout(function () {
          if (activeMode !== 'apply') return;
          var folderKey = cfg.targets[chip.getAttribute('data-chip')];
          var targetEl = findFolderByKey(folderKey);
          var sourceRect = chip.getBoundingClientRect();
          var targetRect = targetEl.getBoundingClientRect();

          var dx = (targetRect.left + targetRect.width * 0.5) - (sourceRect.left + sourceRect.width * 0.5);
          var dy = (targetRect.top + targetRect.height * 0.5) - (sourceRect.top + sourceRect.height * 0.5);

          gate.classList.add('is-pulsing');
          var anim = chip.animate(
            [
              { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
              { transform: 'translate3d(' + (dx * 0.5).toFixed(1) + 'px, ' + (dy * 0.5).toFixed(1) + 'px, 0) scale(0.95)', opacity: 0.95, offset: 0.52 },
              { transform: 'translate3d(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px, 0) scale(0.75)', opacity: 0 }
            ],
            {
              duration: 720,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              fill: 'forwards'
            }
          );
          activeAnimations.push(anim);

          anim.onfinish = function () {
            if (activeMode !== 'apply') return;
            anim.cancel();
            chip.classList.add('is-moved');
            liveCounts[folderKey] = (liveCounts[folderKey] || 0) + 1;
            targetEl.querySelector('[data-folder-count]').textContent = String(liveCounts[folderKey]);
            targetEl.classList.add('is-receiving');
            var clearPulse = window.setTimeout(function () {
              targetEl.classList.remove('is-receiving');
              gate.classList.remove('is-pulsing');
            }, 220);
            timers.push(clearPulse);

            if (idx === chips.length - 1) {
              statusBadge.textContent = 'Sorted';
              statusText.textContent = '5 files organized locally · Tap Undo anytime';
            }
          };
        }, delayMs);

        timers.push(tId);
      });
    }

    presetButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activePreset = btn.getAttribute('data-sim-preset');
        runMode('dryrun');
      });
    });

    modeButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        runMode(btn.getAttribute('data-sim-mode'));
      });
    });

    if ('ResizeObserver' in window) {
      var lastDesktop = window.innerWidth >= 768;
      var ro = new ResizeObserver(function () {
        var nowDesktop = window.innerWidth >= 768;
        if (nowDesktop !== lastDesktop) {
          lastDesktop = nowDesktop;
          if (activeMode === 'apply') {
            runMode('apply');
          }
        }
      });
      ro.observe(stage);
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && activeMode === 'apply') {
        clearTimersAndAnims();
      }
    });

    runMode('dryrun');
  }

  /* --------------------------------------------------------------------------
     3. Exact Points-to-Hours Calculator (1..40 pts, 1 pt = 1h 36m, 5 pts = 8h)
     -------------------------------------------------------------------------- */
  function initCalculator() {
    var slider = document.querySelector('[data-points-slider]');
    if (!slider) return;

    var hoursOut = document.querySelector('[data-calc-hours]');
    var ptsOut = document.querySelector('[data-calc-pts]');
    var noteOut = document.querySelector('[data-calc-note]');
    var barFill = document.querySelector('[data-calc-fill]');
    var presetBtns = document.querySelectorAll('[data-calc-preset]');

    function formatDuration(points) {
      var totalMinutes = points * 96;
      var h = Math.floor(totalMinutes / 60);
      var m = totalMinutes % 60;
      return m === 0 ? h + ' hours' : h + 'h ' + m + 'm';
    }

    function describeSource(points) {
      if (points <= 5) {
        return 'Included with your 5 free starter points, free daily +5 bonus, or 1 optional rewarded ad.';
      }
      var remainingAfterStarter = points - 5;
      var adsNeeded = Math.ceil(remainingAfterStarter / 5);
      if (points <= 25) {
        return '5 starter pts + ' + adsNeeded + ' daily bonus / optional ad' + (adsNeeded > 1 ? 's' : '') + ' (up to 5 ads/day + 1 daily free claim).';
      }
      return 'Collect points across days (up to 25 pts/day) and redeem all ' + points + ' pts at once for uninterrupted sorting.';
    }

    function update(points) {
      var pts = Math.max(1, Math.min(40, Number(points) || 5));
      slider.value = String(pts);
      hoursOut.textContent = formatDuration(pts);
      ptsOut.textContent = pts + (pts === 1 ? ' pt' : ' pts');
      noteOut.textContent = describeSource(pts);

      var ratio = Math.max(0.04, Math.min(1, pts / 40));
      barFill.style.transform = 'scaleX(' + ratio.toFixed(3) + ')';

      presetBtns.forEach(function (btn) {
        var btnVal = Number(btn.getAttribute('data-calc-preset'));
        btn.setAttribute('aria-pressed', btnVal === pts ? 'true' : 'false');
      });
    }

    slider.addEventListener('input', function () {
      update(slider.value);
    });

    presetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        update(btn.getAttribute('data-calc-preset'));
      });
    });

    update(5);
  }

  /* --------------------------------------------------------------------------
     4. Accessible Install Guide Accordion / Mobile Bottom Sheet
     -------------------------------------------------------------------------- */
  function initInstallGuide() {
    var triggers = document.querySelectorAll('[data-guide-toggle]');
    var panel = document.querySelector('[data-guide-panel]');
    if (!panel || !triggers.length) return;

    var closeBtn = panel.querySelector('[data-guide-close]');
    var lastTrigger = null;

    function isOpen() {
      return panel.classList.contains('is-open');
    }

    function setOpen(open, triggerEl) {
      if (open) {
        lastTrigger = triggerEl || lastTrigger;
        panel.classList.add('is-open');
        panel.setAttribute('aria-hidden', 'false');
      } else {
        panel.classList.remove('is-open');
        panel.setAttribute('aria-hidden', 'true');
        if (lastTrigger && typeof lastTrigger.focus === 'function') {
          lastTrigger.focus();
        }
      }
      triggers.forEach(function (t) {
        t.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      if (window.innerWidth < 640) {
        document.body.style.overflow = open ? 'hidden' : '';
      } else {
        document.body.style.overflow = '';
      }
    }

    triggers.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setOpen(!isOpen(), btn);
      });
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        setOpen(false);
      });
    }

    panel.addEventListener('click', function (e) {
      if (e.target === panel && window.innerWidth < 640) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) {
        setOpen(false);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initReveals();
    initSimulator();
    initCalculator();
    initInstallGuide();
  });
})();
