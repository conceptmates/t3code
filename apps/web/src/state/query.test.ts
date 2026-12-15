import * as Cause from "effect/Cause";
import { AsyncResult, Atom, AtomRegistry } from "effect/reactivity";
import { mSource } from "gt-react";
import { describe, expect, it, vi } from "vite-plus/test";

import { environmentQueryDataAtom, formatEnvironmentQueryError } from "./query";

describe("formatEnvironmentQueryError", () => {
  it("prefers the error's own message", () => {
    const cause = Cause.fail(new Error("Failed to read .vscode/launch.json."));
    expect(formatEnvironmentQueryError(cause, mSource)).toBe("Failed to read .vscode/launch.json.");
  });

  // A remote environment too old to know an RPC fails outside the declared error
  // channel, so the reader used to get a bare "The environment request failed."
  it("names a cause that carries no message", () => {
    const cause = Cause.die({ _tag: "RpcNotFound", method: "launch.listConfigs" });
    const message = formatEnvironmentQueryError(cause, mSource);
    expect(message).not.toBe("The environment request failed.");
    expect(message).toContain("launch.listConfigs");
  });

  it("falls back when the cause describes nothing", () => {
    const cause = Cause.die("");
    expect(formatEnvironmentQueryError(cause, mSource)).toBe("The environment request failed.");
  });
});

interface Metadata {
  readonly kind: "file" | "directory";
  readonly byteLength?: number;
}

describe("environmentQueryDataAtom", () => {
  it("holds through a refetch that brings the same data back, and passes a change on", () => {
    const loaded = AsyncResult.success<Metadata>(
      { kind: "file", byteLength: 12 },
      { timestamp: 1 },
    );
    const query = Atom.make<AsyncResult.AsyncResult<Metadata, Error>>(loaded);
    const data = environmentQueryDataAtom(query);
    expect(environmentQueryDataAtom(query)).toBe(data);

    const registry = AtomRegistry.make();
    const heard = vi.fn<(value: Metadata | null) => void>();
    const unsubscribe = registry.subscribe(data, heard);
    const first = registry.get(data);
    expect(first).toEqual({ kind: "file", byteLength: 12 });

    registry.set(query, AsyncResult.waiting(loaded));
    registry.set(query, AsyncResult.success({ kind: "file", byteLength: 12 }, { timestamp: 2 }));
    expect(registry.get(data)).toBe(first);
    expect(heard).not.toHaveBeenCalled();

    registry.set(query, AsyncResult.success({ kind: "file", byteLength: 13 }, { timestamp: 3 }));
    expect(heard).toHaveBeenCalledExactlyOnceWith({ kind: "file", byteLength: 13 });

    unsubscribe();
    registry.dispose();
  });
});
