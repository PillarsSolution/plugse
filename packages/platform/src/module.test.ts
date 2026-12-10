import { describe, expect, it } from "vitest";
import { createRegistry, defineModule } from "./module";

const m = (key: string, dependsOn: string[] = []) =>
  defineModule({ key, name: key, description: key, dependsOn });

describe("createRegistry", () => {
  it("recusa chave duplicada", () => {
    expect(() => createRegistry([m("a"), m("a")])).toThrow(/duplicado/);
  });
  it("recusa dependência inexistente", () => {
    expect(() => createRegistry([m("a", ["b"])])).toThrow(/não existe/);
  });
  it("recusa dependência circular", () => {
    expect(() => createRegistry([m("a", ["b"]), m("b", ["a"])])).toThrow(/circular/);
  });
  it("encontra módulos pela chave", () => {
    const r = createRegistry([m("a"), m("b", ["a"])]);
    expect(r.get("b")?.dependsOn).toEqual(["a"]);
    expect(r.keys()).toEqual(["a", "b"]);
  });
});
