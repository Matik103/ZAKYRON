type EarthGlobeProps = { compact?: boolean; className?: string };

export function EarthGlobe({ compact = false, className = "" }: EarthGlobeProps) {
  return (
    <div className={`earth-stage relative isolate mx-auto w-full ${compact ? "max-w-[27rem]" : "max-w-[42rem]"} ${className}`} aria-hidden="true">
      <div className="earth-halo absolute inset-[8%] rounded-full" />
      <svg viewBox="0 0 640 640" role="presentation" className="relative z-[1] h-auto w-full overflow-visible">
        <defs>
          <radialGradient id="earth-ocean" cx="34%" cy="28%" r="78%">
            <stop offset="0%" stopColor="#315a72" />
            <stop offset="48%" stopColor="#17364d" />
            <stop offset="100%" stopColor="#091827" />
          </radialGradient>
          <radialGradient id="earth-atmosphere" cx="40%" cy="32%" r="68%">
            <stop offset="70%" stopColor="#7cc5d0" stopOpacity="0" />
            <stop offset="92%" stopColor="#7cc5d0" stopOpacity=".13" />
            <stop offset="100%" stopColor="#d5b77a" stopOpacity=".52" />
          </radialGradient>
          <linearGradient id="earth-land" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#b8b18a" />
            <stop offset="55%" stopColor="#718f83" />
            <stop offset="100%" stopColor="#426d68" />
          </linearGradient>
          <clipPath id="earth-clip"><circle cx="320" cy="320" r="218" /></clipPath>
          <filter id="earth-soft-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
        </defs>
        <circle cx="320" cy="320" r="248" fill="#d5b77a" opacity=".07" filter="url(#earth-soft-glow)" />
        <ellipse cx="320" cy="320" rx="287" ry="104" transform="rotate(-24 320 320)" fill="none" stroke="#d5b77a" strokeOpacity=".5" strokeWidth="1.2" />
        <ellipse cx="320" cy="320" rx="263" ry="82" transform="rotate(28 320 320)" fill="none" stroke="#78b6b3" strokeOpacity=".38" strokeWidth="1" />
        <circle cx="320" cy="320" r="224" fill="url(#earth-ocean)" stroke="#9bc8c7" strokeOpacity=".5" strokeWidth="1.5" />
        <circle cx="320" cy="320" r="224" fill="url(#earth-atmosphere)" />
        <g clipPath="url(#earth-clip)">
          <path d="M113 203l28-27 34-8 18-22 39-9 24 14 8 27-18 20-5 26-27 17-7 34-25 17-7 37-22 9-12-29-23-15-9-38-24-20z" fill="url(#earth-land)" />
          <path d="M246 331l26 12 18 29-7 31 17 31-7 36-19 37-15 47-20-17-9-42-22-31-5-40-18-30 12-31z" fill="url(#earth-land)" />
          <path d="M305 168l31-22 42 4 17 17 40-5 34 18 38 2 31 31-13 27-38 2-22 24-38-5-16 25-35-5-16 23-28-13-17-29-25-4-20-25 8-30z" fill="url(#earth-land)" />
          <path d="M365 315l27-9 27 16 9 33-16 23-8 39-25 31-22-12-11-35-18-26 10-31z" fill="url(#earth-land)" />
          <path d="M473 428l31-9 26 17 7 24-26 20-31-8-17-22z" fill="url(#earth-land)" />
          <path d="M126 285c80-65 181-95 291-83 84 9 147 42 190 88" fill="none" stroke="#d5e2dc" strokeOpacity=".22" strokeWidth="1" />
          <ellipse cx="320" cy="320" rx="90" ry="218" fill="none" stroke="#b9d3d3" strokeOpacity=".24" strokeWidth="1.2" />
          <ellipse cx="320" cy="320" rx="158" ry="218" fill="none" stroke="#b9d3d3" strokeOpacity=".2" strokeWidth="1.2" />
          <path d="M98 320h444M116 250h408M116 390h408" stroke="#b9d3d3" strokeOpacity=".18" strokeWidth="1" />
          <path d="M154 190c45 24 88 37 166 40 81-3 123-16 166-40" fill="none" stroke="#d5e2dc" strokeOpacity=".15" />
          <path d="M154 450c45-24 88-37 166-40 81 3 123 16 166 40" fill="none" stroke="#d5e2dc" strokeOpacity=".15" />
        </g>
        <circle cx="320" cy="320" r="224" fill="none" stroke="#d7e6e2" strokeOpacity=".3" />
        <circle cx="497" cy="192" r="4" fill="#e7ca8d" />
        <circle cx="497" cy="192" r="10" fill="#e7ca8d" opacity=".18" />
        <circle cx="119" cy="414" r="3" fill="#8fc8c0" />
        <circle cx="119" cy="414" r="9" fill="#8fc8c0" opacity=".16" />
        <path d="M320 76v20M310 86h20" stroke="#e4c98f" strokeOpacity=".65" strokeWidth="1" />
      </svg>
      <div className="earth-caption absolute bottom-[7%] left-1/2 z-[2] -translate-x-1/2 whitespace-nowrap text-[10px] tracking-[0.32em] text-[#d5c59e]/75">ONE HUMAN STORY · MANY GENERATIONS</div>
    </div>
  );
}
