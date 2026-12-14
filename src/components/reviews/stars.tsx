/** Five stars filled to `value` (0–5), gold on a pale track. Decorative: pair with text. */
export function Stars({ value, size = 16, id }: { value: number; size?: number; id: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-hidden data-stars={value}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        const gid = `${id}-${i}`;
        return (
          <svg key={i} width={size} height={size} viewBox="0 0 20 20">
            <defs>
              <linearGradient id={gid}>
                <stop offset={fill} stopColor="#d9a53c" />
                <stop offset={fill} stopColor="#dfe5e0" />
              </linearGradient>
            </defs>
            <path d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L10 14.9l-5.2 2.8 1-5.9L1.5 7.7l5.9-.8z" fill={`url(#${gid})`} />
          </svg>
        );
      })}
    </span>
  );
}
