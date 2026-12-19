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
      attribution: "Imagery provided by NASA/GSFC Earth Science Data and Information System (ESDIS) Global Imagery Browse Services (GIBS), with funding from NASA/HQ.",
    },
  },
  layers: [
    {
      id: "space",
      type: "background" as const,
      paint: { "background-color": "#091523" },
    },
    {
      id: "earth-surface",
      type: "raster" as const,
      source: "earth",
      paint: {
        "raster-opacity": 1,
        "raster-fade-duration": 0,
        "raster-saturation": -0.32,
        "raster-contrast": 0.14,
        // MapLibre rejects brightness below 0 and then never finishes style load.
        "raster-brightness-min": 0.02,
        "raster-brightness-max": 0.88,
        "raster-hue-rotate": -5,
      },
    },
    {
      id: "earth-detail",
      type: "raster" as const,
      source: "earthDetail",
      minzoom: 2,
      paint: {
        "raster-resampling": "linear" as const,
        "raster-opacity": 1,
        "raster-fade-duration": 0,
        "raster-saturation": -0.18,
        "raster-contrast": 0.08,
        "raster-brightness-min": 0.04,
        "raster-brightness-max": 0.96,
        "raster-hue-rotate": -5,
      },
    },
  ],
};

export const earthSky = {
  "sky-color": "#081321",
  "horizon-color": "#172B3A",
  "fog-color": "#101F32",
  "sky-horizon-blend": 0.16,
  "horizon-fog-blend": 0.1,
  "fog-ground-blend": 0.04,
  "atmosphere-blend": 0.12,
};
