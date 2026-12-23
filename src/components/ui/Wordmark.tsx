import Link from 'next/link';

export function Wordmark({ href = '/', subtle = false }: { href?: string; subtle?: boolean }) {
  return (
    <Link
      href={href}
      aria-label="Plus One Accountancy — home"
      className="inline-flex items-center gap-2.5 rounded-sm"
    >
      <span
        aria-hidden
        className="relative grid h-8 w-8 place-items-center rounded-[7px] bg-ink font-display text-[17px] font-semibold leading-none text-paper"
      >
        A
        <span className="absolute bottom-[6px] right-[6px] h-[3.5px] w-[3.5px] rounded-full bg-[#5C8BB0]" />
      </span>
      <span className="font-display text-[15.5px] font-semibold leading-none tracking-[-0.01em] text-ink">
        Plus One {subtle ? '' : <span className="font-medium text-ink-soft">Accountancy</span>}
      </span>
    </Link>
  );
}
