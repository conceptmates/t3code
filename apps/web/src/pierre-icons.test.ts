import { assert, describe, it } from "vite-plus/test";

import { MATERIAL_ICON_SPRITE } from "./materialIcons.generated";
import { T3_PIERRE_ICONS } from "./pierre-icons";

const spriteSymbolIds = new Set(
  [...MATERIAL_ICON_SPRITE.matchAll(/<symbol id="([^"]+)"/g)].map((match) => match[1]),
);

describe("generated Material sprite", () => {
  it("ships a symbol for every icon the rules can return", () => {
    const referenced = new Set([
      ...Object.values(T3_PIERRE_ICONS.byFileName),
      ...Object.values(T3_PIERRE_ICONS.byFileExtension),
      T3_PIERRE_ICONS.remap["file-tree-icon-file"],
    ]);
    for (const symbolId of referenced) {
      assert.isTrue(spriteSymbolIds.has(symbolId), `sprite is missing ${symbolId}`);
    }
  });

  it("keeps every id unique, so one icon's gradient cannot capture another's", () => {
    const ids = [...MATERIAL_ICON_SPRITE.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(new Set(ids).size, ids.length);
  });

  it("keeps internal references pointing inside their own icon", () => {
    for (const match of MATERIAL_ICON_SPRITE.matchAll(/url\(#([^)]+)\)/g)) {
      assert.include(match[1] ?? "", "__", `${match[0]} was not namespaced`);
    }
  });
});
