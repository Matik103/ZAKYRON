type EarthGlobeProps = { compact?: boolean; className?: string; showCaption?: boolean };

/**
 * Photorealistic Earth treatment built from NASA's Black Marble 2016
 * global nighttime-light composite. This is a historical satellite
 * imagery baseline, not a live ZAKYRON population or event feed.
 */
export function EarthGlobe({ compact = false, className = "", showCaption = true }: EarthGlobeProps) {
  return (
    <div className={`mx-auto w-full ${compact ? "max-w-[27rem]" : "max-w-[42rem]"} ${className}`}>
      <div
        className="earth-stage relative isolate mx-auto aspect-square w-full"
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
      </div>
      {showCaption ? (
        <p className="earth-caption relative z-[2] mt-2 text-center text-[9px] tracking-[0.22em] text-[#d5c59e]/80 sm:mt-2.5 sm:text-[10px]">
          ONE HUMAN STORY <span className="px-1.5 text-teal-soft/90">·</span> MANY GENERATIONS
        </p>
      ) : null}
    </div>
  );
}
