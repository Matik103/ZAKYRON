/**
 * Natural Earth shaded-relief raster from OpenFreeMap.
 * The OpenFreeMap "dark" style declares this source and then never paints it,
 * so a globe using that style is a near-black disk. This style paints the
 * imagery itself. It is a basemap, not ZAKYRON population or event data.
 */
export const earthStyle = {
  version: 8 as const,
  name: "ZAKYRON Earth",
  sources: {
    ne2: {
      type: "raster" as const,
      tiles: ["https://tiles.openfreemap.org/natural_earth/ne2sr/{z}/{x}/{y}.png"],
      tileSize: 512,
      maxzoom: 6,
      attribution: "© OpenStreetMap contributors · Natural Earth · OpenFreeMap",
    },
  },
  layers: [
    {
      id: "space",
      type: "background" as const,
      paint: { "background-color": "#101F32" },
    },
    {
      id: "earth-surface",
      type: "raster" as const,
      source: "ne2",
      paint: {
        "raster-opacity": 1,
        "raster-fade-duration": 0,
        "raster-saturation": 0.18,
        "raster-contrast": 0.14,
        "raster-brightness-max": 0.92,
      },
    },
  ],
};

export const earthSky = {
  "sky-color": "#101F32",
  "horizon-color": "#c4b48a",
  "fog-color": "#16324a",
  "sky-horizon-blend": 0.55,
  "horizon-fog-blend": 0.35,
  "fog-ground-blend": 0.12,
  "atmosphere-blend": 0.62,
};
