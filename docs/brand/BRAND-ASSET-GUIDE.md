# ZAKYRON Brand Asset Guide

Status: working identity and design direction; legal name and trademark clearance remain pending.

## Primary emblem

The working emblem is stored at `apps/web/public/emblem.png` and retained in the documentation at `docs/brand/zakyron-working-emblem.png`. Both paths currently refer to the same source asset.

Use the existing emblem consistently in:
- Public site header and footer.
- Homepage identity lockup.
- Browser icon and application identity.
- Future app splash screens and publication covers, after checking the asset at the target size.

Do not redraw, recolor, distort, crop tightly, or place the emblem on a low-contrast background without a deliberate brand review. The current PNG is a working visual asset, not yet a verified transparent master or a legally cleared trademark.

## Browser icons

- `apps/web/app/icon.svg`: simplified navy, gold, and teal browser mark.
- `apps/web/app/apple-icon.png` and `apps/web/public/apple-touch-icon.png`: 180×180 PNG home-screen icons from the working emblem. iOS ignores SVG apple-touch icons and otherwise shows a letter tile.
- `apps/web/public/icon-192.png` and `apps/web/public/icon-512.png`: manifest icons from the same emblem.
- `apps/web/public/emblem.png`: full working emblem used as the PNG icon fallback.

The small SVG marks are simplified for legibility at small sizes; they complement rather than replace the full emblem.

## Globe and geographic visual language

The shared `EarthGlobe` component is used for atmospheric globe imagery on the homepage and Human Atlas. Its visual language follows the established ZAKYRON direction:
- Deep navy space and ocean tones.
- Natural muted land colors.
- Fine latitude/longitude lines.
- Restrained gold orbital accents.
- Subtle teal atmospheric glow.
- Slow movement, with reduced-motion support.

The current globe is a decorative illustration, not a geospatial data visualization. It must never imply live population counts, registered people, mortality patterns, country rankings, or active monitoring.

Future maps must use real, attributable geographic boundaries and documented data sources. Any thematic layer must show its source, period, definitions, uncertainty, coverage gaps, and aggregation level. Never add invented dots, person-level markers, or precise personal locations.

## Motion and accessibility

Motion should remain subtle and purposeful. Respect `prefers-reduced-motion`, preserve readable contrast, and never make essential information depend on animation. Avoid flashing, rapid rotations, or high-frequency pulsing.

## Visual consistency

Core palette:
- Midnight Navy: `#101F32`
- Archive Ivory: `#F5F1E8`
- Heritage Gold: `#D5B77A`
- Living Teal: `#4B9B91`
- Slate Blue: `#71869A`
- Soft Charcoal: `#273442`

Use gold as a restrained accent, teal for life/science cues, and navy for institutional depth. Avoid generic dashboard gradients, neon effects, and decorative data marks that could be mistaken for evidence.
