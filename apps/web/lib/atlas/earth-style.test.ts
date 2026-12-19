import { describe, expect, it } from "vitest";
import { earthSky, earthStyle } from "./earth-style";

describe("earth basemap", () => {
  it("uses the project-owned global texture and a higher-resolution NASA detail source", () => {
    const surface = earthStyle.layers.find((layer) => layer.id === "earth-surface");
    const detail = earthStyle.layers.find((layer) => layer.id === "earth-detail");
    expect(surface?.type).toBe("raster");
    expect(surface && "source" in surface ? surface.source : "").toBe("earth");
    expect(earthStyle.sources.earth.tiles[0]).toBe("/earth/tiles/{z}/{x}/{y}.jpg");
    expect(earthStyle.sources.earth.maxzoom).toBe(2);
    expect(earthStyle.sources.earthDetail.tiles[0]).toContain("BlueMarble_NextGeneration");
    expect(earthStyle.sources.earthDetail.maxzoom).toBe(8);
    expect(detail && "minzoom" in detail ? detail.minzoom : undefined).toBe(2);
    expect(earthStyle.projection.type).toBe("globe");
    expect(JSON.stringify(earthStyle)).not.toContain("openfreemap");
    expect(surface && "paint" in surface ? surface.paint?.["raster-saturation"] : undefined).toBe(-0.32);
    expect(surface && "paint" in surface ? surface.paint?.["raster-contrast"] : undefined).toBe(0.14);
    expect(surface && "paint" in surface ? surface.paint?.["raster-brightness-min"] : undefined).toBe(0.02);
    expect(surface && "paint" in surface ? surface.paint?.["raster-brightness-max"] : undefined).toBe(0.88);
    expect(detail && "paint" in detail ? detail.paint?.["raster-brightness-min"] : undefined).toBe(0.04);
    for (const layer of [surface, detail]) {
      const paint = layer && "paint" in layer ? layer.paint : undefined;
      const minimum = paint?.["raster-brightness-min"];
      const maximum = paint?.["raster-brightness-max"];
      expect(typeof minimum === "number" && minimum >= 0 && minimum <= 1).toBe(true);
      expect(typeof maximum === "number" && maximum >= 0 && maximum <= 1).toBe(true);
    }
  });

  it("uses a deep navy space background", () => {
    const space = earthStyle.layers.find((layer) => layer.id === "space");
    expect(space?.paint["background-color"]).toBe("#091523");
  });

  it("keeps a restrained atmospheric rim around the globe", () => {
    expect(earthSky["atmosphere-blend"]).toBe(0.12);
    expect(earthSky["horizon-color"]).toBe("#172B3A");
  });
});
