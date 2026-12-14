import { describe, expect, it } from "vitest";
import { earthStyle } from "./earth-style";

describe("earth basemap", () => {
  it("paints the Natural Earth shaded-relief raster", () => {
    const surface = earthStyle.layers.find((layer) => layer.id === "earth-surface");
    expect(surface?.type).toBe("raster");
    expect(surface && "source" in surface ? surface.source : "").toBe("ne2");
    expect(earthStyle.sources.ne2.tiles[0]).toContain("natural_earth/ne2sr");
  });

  it("uses the institutional navy as space, not a near-black fill", () => {
    const space = earthStyle.layers.find((layer) => layer.id === "space");
    expect(space?.paint["background-color"]).toBe("#101F32");
  });
});
