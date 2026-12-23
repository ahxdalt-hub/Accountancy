'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * CSS-perspective document stack for the PYQ hero.
 * Server-rendered markup; the only client behaviour is a restrained
 * pointer-depth response, enabled solely on hover-capable (desktop)
 * pointers and skipped entirely under prefers-reduced-motion.
 */
export function DocStack() {
  const ref = useRef<HTMLDivElement>(null);
  const [tiltEnabled, setTiltEnabled] = useState(false);

  useEffect(() => {
    const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setTiltEnabled(fineHover.matches && !reducedMotion.matches);
    update();
    fineHover.addEventListener('change', update);
    reducedMotion.addEventListener('change', update);
    return () => {
      fineHover.removeEventListener('change', update);
      reducedMotion.removeEventListener('change', update);
    };
  }, []);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!tiltEnabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5; // -0.5 … 0.5
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    ref.current.style.transform = `rotateY(${x * 7}deg) rotateX(${-y * 6}deg)`;
  };

  const handlePointerLeave = () => {
    if (ref.current) ref.current.style.transform = '';
  };

  return (
    <div
      className="relative mx-auto h-[240px] w-[220px] [perspective:900px] sm:h-[280px] sm:w-[260px]"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div
        ref={ref}
        className="animate-doc-float relative h-full w-full transition-transform duration-300 ease-out [transform-style:preserve-3d]"
        style={{ willChange: 'transform' }}
      >
        {/* Back sheet — furthest, rotated right */}
        <div
          aria-hidden
          className="absolute left-16 top-6 h-[200px] w-[150px] rotate-[9deg] rounded-md border border-line bg-paper shadow-[0_10px_24px_-10px_rgba(20,32,43,0.14)] sm:h-[228px] sm:w-[172px]"
        >
          <div className="space-y-2 p-4">
            <div className="h-1.5 w-12 rounded-full bg-line-strong/70" />
            <div className="h-1 w-full rounded-full bg-line/80" />
            <div className="h-1 w-5/6 rounded-full bg-line/80" />
            <div className="h-1 w-4/6 rounded-full bg-line/70" />
          </div>
        </div>

        {/* Middle sheet — rotated left */}
        <div
          aria-hidden
          className="absolute left-6 top-3 h-[208px] w-[156px] -rotate-[5deg] rounded-md border border-line-strong bg-surface shadow-[0_12px_28px_-10px_rgba(20,32,43,0.18)] sm:h-[236px] sm:w-[178px]"
        >
          <div className="space-y-2 p-4">
            <div className="h-1.5 w-16 rounded-full bg-line-strong/70" />
            <div className="h-1 w-full rounded-full bg-line" />
            <div className="h-1 w-11/12 rounded-full bg-line" />
            <div className="h-1 w-3/4 rounded-full bg-line/80" />
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              <div className="h-8 rounded-sm bg-accent-soft" />
              <div className="h-8 rounded-sm bg-surface-muted" />
              <div className="h-8 rounded-sm bg-accent-soft/70" />
            </div>
          </div>
        </div>

        {/* Main document — front cover */}
        <div className="absolute left-0 top-0 flex h-[216px] w-[162px] flex-col rounded-md border border-line-strong bg-surface p-4 shadow-[0_18px_38px_-12px_rgba(20,32,43,0.28)] [transform:translateZ(34px)] sm:h-[244px] sm:w-[184px] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="rounded-[3px] bg-[#C0392B] px-1.5 py-0.5 text-[8px] font-bold tracking-[0.16em] text-white">
              PDF
            </span>
            <span className="font-mono text-[8px] tracking-[0.1em] text-muted">CH · 01–09</span>
          </div>

          <div className="mt-5 border-t border-line pt-4">
            <p className="text-[7.5px] font-semibold uppercase tracking-[0.22em] text-muted">
              Kerala Syllabus
            </p>
            <p className="mt-1.5 font-display text-[14px] font-semibold leading-tight text-ink sm:text-[15px]">
              Previous Year Questions
            </p>
            <p className="mt-1 text-[8px] uppercase tracking-[0.14em] text-ink-soft">
              Chapter-wise Collection
            </p>
          </div>

          <div className="mt-3 space-y-1.5">
            <div className="h-1 w-11/12 rounded-full bg-line" />
            <div className="h-1 w-4/5 rounded-full bg-line" />
            <div className="h-1 w-5/6 rounded-full bg-line/80" />
          </div>

          <div className="mt-auto flex items-end justify-between">
            <div className="grid w-16 grid-cols-3 gap-1">
              <div className="h-5 rounded-[2px] bg-accent-soft" />
              <div className="h-5 rounded-[2px] bg-surface-muted" />
              <div className="h-5 rounded-[2px] bg-accent-soft/70" />
            </div>
            <p className="font-mono text-[7px] text-muted">P1 · ACCT</p>
          </div>
        </div>

        {/* Floating badge */}
        <div className="absolute -right-3 top-9 animate-doc-float-slow rounded-full border border-line bg-surface px-3 py-1.5 shadow-[0_6px_16px_-6px_rgba(20,32,43,0.2)] sm:-right-6">
          <span className="text-[11px] font-semibold text-ink">9 Chapters</span>
        </div>

        {/* Small decorative document symbol */}
        <div
          aria-hidden
          className="absolute -bottom-1 left-2 animate-doc-float-slow rounded-sm border border-line bg-paper px-2 py-1 shadow-[0_4px_10px_-4px_rgba(20,32,43,0.16)] sm:-bottom-2"
        >
          <span className="text-[10px] font-medium tracking-wide text-muted">100% Free</span>
        </div>
      </div>
    </div>
  );
}
