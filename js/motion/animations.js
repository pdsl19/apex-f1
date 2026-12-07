/**
 * Motion design:
 * - Lenis smooth scroll + links âncora com compensação da navbar
 * - Intro de semáforos F1 (1x por sessão, máx. 3s, clique ou Esc para saltar)
 * - GSAP + ScrollTrigger para revelações discretas
 * - Scroll Spy preciso por posição vertical + Menu Mobile
 * - Respeito total por prefers-reduced-motion
 */

let lenisInstance = null;

import { initOfflineBanner } from '../ui/offline-banner.js';

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export function initSmoothScroll() {
  const reduced = prefersReducedMotion();

  if (!reduced && typeof Lenis !== 'undefined') {
    lenisInstance = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });

    const raf = (time) => {
      lenisInstance.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');
      if (!targetId || targetId === '#') return;

      const targetEl = document.querySelector(targetId);
      if (!targetEl) return;

      e.preventDefault();
      scrollToSection(targetEl);

      if (targetEl.hasAttribute('tabindex')) {
        targetEl.focus({ preventScroll: true });
      }
    });
  });
}

export function stopSmoothScroll() {
  lenisInstance?.stop();
}

export function startSmoothScroll() {
  lenisInstance?.start();
}

export function scrollToSection(target) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;

  if (lenisInstance && !prefersReducedMotion()) {
    lenisInstance.scrollTo(el, {
      offset: -80,
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });
  } else {
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }
}

export function playF1LightsIntro(onComplete) {
  const overlay = document.getElementById('f1-intro');
  const statusEl = document.getElementById('f1-intro-status');
  const pods = Array.from(document.querySelectorAll('#f1-intro .light-pod'));

  if (
    !overlay ||
    prefersReducedMotion() ||
    sessionStorage.getItem('apex_f1_intro_seen') === '1'
  ) {
    overlay?.remove();
    onComplete?.();
    return;
  }

  sessionStorage.setItem('apex_f1_intro_seen', '1');
  document.body.style.overflow = 'hidden';

  let finished = false;
  const timers = [];

  const onKeyDown = (e) => {
    if (e.key === 'Escape') finishIntro();
  };

  const finishIntro = () => {
    if (finished) return;
    finished = true;
    timers.forEach((t) => clearTimeout(t));
    document.removeEventListener('keydown', onKeyDown);
    document.body.style.overflow = '';
    overlay.remove();
    onComplete?.();
  };

  document.addEventListener('keydown', onKeyDown);
  overlay.addEventListener('click', finishIntro);

  // 5 semáforos (~1.1s) + pausa curta (0.35s) + subida (0.55s) = ~2.2s total (< 3s)
  pods.forEach((pod, idx) => {
    timers.push(
      setTimeout(() => {
        pod.querySelectorAll('.light-bulb').forEach((b) => b.classList.add('on'));
      }, 180 + idx * 220)
    );
  });

  const lightsOutMs = 180 + pods.length * 220 + 360;

  timers.push(
    setTimeout(() => {
      pods.forEach((pod) => {
        pod.querySelectorAll('.light-bulb').forEach((b) => b.classList.remove('on'));
      });
      if (statusEl) {
        statusEl.textContent = 'LIGHTS OUT : AWAY WE GO';
        statusEl.style.color = '#FFFFFF';
      }
    }, lightsOutMs)
  );

  timers.push(
    setTimeout(() => {
      if (typeof gsap !== 'undefined') {
        gsap.to(overlay, {
          yPercent: -100,
          duration: 0.55,
          ease: 'power4.inOut',
          onComplete: finishIntro,
        });
      } else {
        finishIntro();
      }
    }, lightsOutMs + 160)
  );

  // Failsafe absoluto aos 3 segundos
  timers.push(setTimeout(finishIntro, 3000));
}

export function initScrollReveal() {
  if (prefersReducedMotion() || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
    return;
  }

  const sections = Array.from(document.querySelectorAll('.section-block:not(#hero)'));
  if (!sections.length) return;

  try {
    gsap.registerPlugin(ScrollTrigger);

    sections.forEach((section) => {
      // Se a secção já estiver visível no ecrã, não a esconde
      if (section.getBoundingClientRect().top <= window.innerHeight * 0.9) {
        return;
      }

      gsap.fromTo(
        section,
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 90%',
            once: true,
          },
        }
      );
    });

    // Atualiza gatilhos sempre que a altura da página mudar (tabelas/calendário)
    if (typeof ResizeObserver !== 'undefined') {
      let lastHeight = document.body.scrollHeight;
      let refreshTimer = null;

      const observer = new ResizeObserver(() => {
        const currentHeight = document.body.scrollHeight;
        if (currentHeight === lastHeight) return;
        lastHeight = currentHeight;

        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => {
          ScrollTrigger.refresh();
        }, 150);
      });

      observer.observe(document.body);
    }
  } catch {
    // Garante que nenhuma secção fica invisível se o ScrollTrigger falhar
    sections.forEach((sec) => {
      sec.style.opacity = '1';
      sec.style.transform = 'none';
    });
  }
}

export function initNavbarUX() {
  initOfflineBanner();

  const menuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', () => {
      const isHidden = mobileMenu.classList.toggle('is-hidden');
      menuBtn.setAttribute('aria-expanded', String(!isHidden));
    });

    mobileMenu.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenu.classList.add('is-hidden');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  const sections = ['hero', 'telemetry', 'calendar', 'standings']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const navLinks = document.querySelectorAll('[data-nav-link]');

  const setActive = (id) => {
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.navLink === id);
    });
  };

  if (!sections.length) return;

  const updateActive = () => {
    const atBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;

    if (atBottom) {
      setActive(sections[sections.length - 1].id);
      return;
    }

    const triggerY = 160;
    let currentId = sections[0].id;

    for (const sec of sections) {
      if (sec.getBoundingClientRect().top <= triggerY) {
        currentId = sec.id;
      }
    }

    setActive(currentId);
  };

  window.addEventListener('scroll', updateActive, { passive: true });
  updateActive();
}