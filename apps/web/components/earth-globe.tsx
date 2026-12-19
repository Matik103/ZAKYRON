type EarthGlobeProps = { compact?: boolean; className?: string; showCaption?: boolean };

/**
 * The same graded NASA Blue Marble used by the interactive globe.
 * Night-light imagery is not used here, so this cannot flash a darker Earth.
 */
export function EarthGlobe({ compact = false, className = "", showCaption = true }: EarthGlobeProps) {
  return (
    <div className={className ? `mx-auto h-full w-full ${className}` : `mx-auto w-full ${compact ? "max-w-[27rem]" : "max-w-[42rem]"}`}>
      <div
        className="earth-stage relative isolate mx-auto aspect-square w-full"
        aria-hidden="true"
      >
        <div className="earth-starfield absolute inset-[-12%]" />
        <div className="earth-halo absolute inset-[4%] rounded-full" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/earth/zakyron-globe.jpg"
          alt=""
          width={1088}
          height={1088}
          className="absolute inset-0 h-full w-full rounded-full object-cover"
        />
      </div>
      {showCaption ? (
        <p className="earth-caption relative z-[2] mt-2 text-center text-[9px] tracking-[0.22em] text-[#d5c59e]/80 sm:mt-2.5 sm:text-[10px]">
          ONE HUMAN STORY <span className="px-1.5 text-teal-soft/90">·</span> MANY GENERATIONS
        </p>
      ) : null}
    </div>
  );
}
