import { previewNotice } from "@/lib/content";

export function IllustrativeBanner() {
  return (
    <p className="border-b border-gold/50 bg-[#f3ead4] px-6 py-3 text-sm text-ink" role="note">
      {previewNotice}
    </p>
  );
}
