import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { Button } from "@particle-academy/react-fancy";

import { Walkthrough } from "./Walkthrough";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * Classes are resolved the way Tailwind and the browser do: `/NN` is the alpha, and
 * `var(--token, fallback)` is the token when a host sets it, else the fallback.
 */
type Tokens = Record<string, string>;

function resolveVar(value: string, tokens: Tokens): string {
  const match = /^var\((--fancy-[a-z0-9-]+),(.*)\)$/.exec(value);
  if (!match) return value;
  return tokens[match[1] as string] ?? resolveVar(match[2] as string, tokens);
}

/** `dark:bg-[color:var(--fancy-p-x-500,var(--color-rose-500))]/10` to `dark:bg-rose-500/10`. */
function paint(cls: string, tokens: Tokens = {}): string {
  const match = /^(.*)-\[color:(.*)\](\/\d+)?$/.exec(cls);
  if (!match) return cls;
  const colour = resolveVar(match[2] as string, tokens).replace(/^var\(--color-([a-z]+-\d+)\)$/, "$1");
  return `${match[1]}-${colour}${match[3] ?? ""}`;
}

/** Every class of `el`, painted and sorted, so two elements can be compared whole. */
const classes = (el: Element, tokens?: Tokens) => [...el.classList].map((c) => paint(c, tokens)).sort();
/** The classes that still name a fixed palette colour once every token is set. */
const FIXED = /-(?:zinc|green|violet|indigo|blue)-\d+/;
/** Every token `el` reads, each set to a colour of its own. */
const allTokens = (el: Element): Tokens =>
  Object.fromEntries([...el.className.matchAll(/--fancy-[a-z0-9-]+/g)].map(([t], i) => [t, `#0000${String(i).padStart(2, "0")}`]));

const roots: Root[] = [];
afterEach(() => {
  act(() => roots.splice(0).forEach((r) => r.unmount()));
  document.body.innerHTML = "";
  localStorage.clear();
});
function mount(el: ReactElement): void {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => root.render(el));
}
function next(): Element {
  mount(<Walkthrough id="t" steps={[{ id: "a", title: "A" }, { id: "b", title: "B" }]} defaultStep={0} animate={false}><p /></Walkthrough>);
  return document.querySelector('[data-walkthrough-action="next"]')!;
}

describe("the Next button follows the kit's accent scale", () => {
  it("with no token set, it is exactly the indigo button react-fancy paints", () => {
    const painted = classes(next());
    mount(<Button size="sm" color="indigo" data-old="">x</Button>);
    // The plain Button changes its border on hover and the indigo one does not,
    // so the hover border is named here, at the colour the border already has.
    const held = ["hover:border-indigo-600", "dark:hover:border-indigo-500", "dark:text-white"];
    expect(painted).toEqual([...classes(document.querySelector("[data-old]")!), ...held].sort());
    expect(painted).toContain("border-indigo-600");
    expect(painted).toContain("dark:border-indigo-500");
  });

  it("setting the scale repaints every colour but the white label, in light and dark", () => {
    const button = next();
    const tokens = allTokens(button);
    expect(Object.keys(tokens).sort()).toEqual(["--fancy-p-accent-500", "--fancy-p-accent-600"]);
    expect(classes(button, tokens).filter((c) => FIXED.test(c))).toEqual([]);
  });
});
