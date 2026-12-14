type EarthGlobeProps = { compact?: boolean; className?: string };

/**
 * Photorealistic Earth treatment built from NASA's Black Marble 2016
 * global nighttime-light composite. This is a historical satellite
 * imagery baseline, not a live ZAKYRON population or event feed.
 */
export function EarthGlobe({ compact = false, className = "" }: EarthGlobeProps) {
  return (
    <div
      className={`earth-stage relative isolate mx-auto aspect-square w-full ${compact ? "max-w-[27rem]" : "max-w-[42rem]"} ${className}`}
      aria-hidden="true"
    >
      <div className="earth-starfield absolute inset-[-12%]" />
      <div className="earth-halo absolute inset-[4%] rounded-full" />
      <div className="earth-sphere absolute inset-[5%] overflow-hidden rounded-full">
        <div className="earth-surface absolute inset-0" />
        <div className="earth-cloud-haze absolute inset-0" />
        <div className="earth-sphere-shade absolute inset-0" />
        <div className="earth-atmosphere absolute inset-[-1.5%] rounded-full" />
      </div>
      <div className="earth-caption absolute bottom-[3%] left-1/2 z-[2] -translate-x-1/2 whitespace-nowrap text-center text-[9px] tracking-[0.22em] text-[#d5c59e]/75">
        NASA BLACK MARBLE · 2016 NIGHTTIME-LIGHT BASELINE
      </div>
    </div>
  );
}
