import { describe, expect, it } from "vitest";
import { earthSky, earthStyle } from "./earth-style";

describe("earth basemap", () => {
  it("paints the project-owned graded Earth and starts in globe projection", () => {
    const surface = earthStyle.layers.find((layer) => layer.id === "earth-surface");
    expect(surface?.type).toBe("raster");
    expect(surface && "source" in surface ? surface.source : "").toBe("earth");
    expect(earthStyle.sources.earth.tiles[0]).toBe("/earth/tiles/{z}/{x}/{y}.jpg");
    expect(earthStyle.projection.type).toBe("globe");
    expect(JSON.stringify(earthStyle)).not.toContain("openfreemap");
    expect(JSON.stringify(earthStyle)).not.toContain("raster-brightness");
  });

  it("uses the institutional navy as space, not a near-black fill", () => {
    const space = earthStyle.layers.find((layer) => layer.id === "space");
    expect(space?.paint["background-color"]).toBe("#101F32");
  });

  it("keeps the globe free of an atmospheric shadow", () => {
    expect(earthSky["atmosphere-blend"]).toBe(0);
    expect(earthSky["horizon-color"]).toBe("#101F32");
  });
});
