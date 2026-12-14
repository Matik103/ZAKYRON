/**
 * One graded Earth for every render path.
 * The texture is NASA Blue Marble (public domain), adjusted once so oceans
 * stay deep blue and land stays muted. Local tiles avoid a second image and
 * the OpenFreeMap dark style, which painted a near-black disk.
 * Globe projection is part of the style so it is not applied after the tiles load.
 */
export const earthStyle = {
  version: 8 as const,
  name: "ZAKYRON Earth",
  projection: { type: "globe" as const },
  sources: {
    earth: {
      type: "raster" as const,
      tiles: ["/earth/tiles/{z}/{x}/{y}.jpg"],
      tileSize: 512,
      maxzoom: 2,
      attribution: "NASA Blue Marble",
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
      source: "earth",
      paint: {
        "raster-opacity": 1,
        "raster-fade-duration": 0,
      },
    },
  ],
};

export const earthSky = {
  "sky-color": "#101F32",
  "horizon-color": "#D5B77A",
  "fog-color": "#101F32",
  "sky-horizon-blend": 0.72,
  "horizon-fog-blend": 0.55,
  "fog-ground-blend": 0,
  "atmosphere-blend": 0.28,
};
