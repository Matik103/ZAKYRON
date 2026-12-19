/**
 * ZAKYRON's graded Earth surface.
 *
 * NASA Blue Marble is the stable global arrival texture. NASA GIBS Blue Marble
 * Next Generation tiles provide additional native resolution when people
 * explore beyond the globe view, avoiding the overzoom blur of local z0-z2 tiles.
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
    earthDetail: {
      type: "raster" as const,
      tiles: [
        "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg",
      ],
      tileSize: 256,
      minzoom: 0,
      maxzoom: 8,
      attribution: "NASA Global Imagery Browse Services (GIBS), Blue Marble Next Generation",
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
      layout: { "raster-resampling": "linear" as const },
      paint: {
        "raster-opacity": 1,
        "raster-fade-duration": 0,
        "raster-saturation": -0.42,
        "raster-contrast": 0.24,
        "raster-brightness-min": -0.08,
        "raster-brightness-max": 0.78,
        "raster-hue-rotate": -5,
      },
    },
    {
      id: "earth-detail",
      type: "raster" as const,
      source: "earthDetail",
      minzoom: 2,
      layout: { "raster-resampling": "linear" as const },
      paint: {
        "raster-opacity": 1,
        "raster-fade-duration": 0,
        "raster-saturation": -0.4,
        "raster-contrast": 0.22,
        "raster-brightness-min": -0.08,
        "raster-brightness-max": 0.8,
        "raster-hue-rotate": -5,
      },
    },
  ],
};

export const earthSky = {
  "sky-color": "#101F32",
  "horizon-color": "#101F32",
  "fog-color": "#101F32",
  "sky-horizon-blend": 0,
  "horizon-fog-blend": 0,
  "fog-ground-blend": 0,
  "atmosphere-blend": 0,
};
