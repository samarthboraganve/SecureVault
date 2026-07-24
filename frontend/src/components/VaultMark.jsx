export default function VaultMark({ size = 32, className = '', spin = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle cx="32" cy="32" r="30" stroke="#C9A24B" strokeWidth="1.5" opacity="0.5" />
      <circle cx="32" cy="32" r="22" stroke="#C9A24B" strokeWidth="1.5" opacity="0.8" />
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i * 30 * Math.PI) / 180;
        const x1 = 32 + 26 * Math.sin(angle);
        const y1 = 32 - 26 * Math.cos(angle);
        const x2 = 32 + 30 * Math.sin(angle);
        const y2 = 32 - 30 * Math.cos(angle);
        return (
          <line
            key={i}
            x1={x1} y1={y1} x2={x2} y2={y2}
            stroke="#C9A24B"
            strokeWidth={i % 3 === 0 ? 2 : 1}
            opacity={i % 3 === 0 ? 0.9 : 0.4}
          />
        );
      })}
      <g className={spin ? 'origin-center animate-[spin_8s_linear_infinite]' : ''}>
        <line x1="32" y1="32" x2="32" y2="14" stroke="#C9A24B" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="32" y1="32" x2="44" y2="32" stroke="#C9A24B" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
      </g>
      <circle cx="32" cy="32" r="4" fill="#C9A24B" />
    </svg>
  );
}
