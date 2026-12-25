import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

describe("Focus-visible accessibility styles", () => {
  it("defines a global two-color :focus-visible outline in @layer base in src/styles.css", () => {
    const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");
    const baseLayerMatch = css.match(/@layer base\s*\{([\s\S]*?)\n\}/);
    expect(baseLayerMatch).not.toBeNull();
    const baseLayer = baseLayerMatch?.[1] ?? "";

    for (const selector of [
      "a:focus-visible",
      "button:focus-visible",
      "input:focus-visible",
      "textarea:focus-visible",
      "select:focus-visible",
      '[role="button"]:focus-visible',
      '[role="option"]:focus-visible',
      '[tabindex]:not([tabindex="-1"]):focus-visible',
    ]) {
      expect(baseLayer).toContain(selector);
    }

    expect(baseLayer).toContain("outline: 2px solid var(--ring);");
    expect(baseLayer).toContain("outline-offset: 2px;");
    expect(baseLayer).toContain("box-shadow: 0 0 0 2px var(--background);");
  });

  it("removes outline-hidden and low-contrast focus rings from Navbar and ReviewComposer", () => {
    const navbarSource = readFileSync(resolve(process.cwd(), "src/components/navbar.tsx"), "utf8");
    const composerSource = readFileSync(
      resolve(process.cwd(), "src/components/review-composer.tsx"),
      "utf8",
    );

    for (const source of [navbarSource, composerSource]) {
      expect(source).not.toContain("outline-hidden");
      expect(source).not.toContain("focus:ring-primary/10");
      expect(source).not.toContain("focus:border-primary/60");
    }
  });

  it("applies two-color focus-visible rings on Button, Input, and Textarea primitives", () => {
    render(
      <div>
        <Button>Save</Button>
        <Input aria-label="Course title" />
        <Textarea aria-label="Course verdict" />
      </div>,
    );

    for (const element of [
      screen.getByRole("button", { name: "Save" }),
      screen.getByLabelText("Course title"),
      screen.getByLabelText("Course verdict"),
    ]) {
      expect(element.className).toContain("focus-visible:ring-2");
      expect(element.className).toContain("focus-visible:ring-ring");
      expect(element.className).toContain("focus-visible:ring-offset-2");
      expect(element.className).toContain("focus-visible:ring-offset-background");
      expect(element.className).not.toContain("focus-visible:ring-1");
    }
  });

  it("applies focus-visible outlines on SelectTrigger and inset outlines on SelectItem", () => {
    render(
      <Select defaultOpen defaultValue="4">
        <SelectTrigger aria-label="Minimum rating">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="4">4+ stars</SelectItem>
        </SelectContent>
      </Select>,
    );

    const trigger = screen.getByRole("combobox", { name: "Minimum rating", hidden: true });
    expect(trigger.className).not.toContain("focus:outline-hidden");
    expect(trigger.className).not.toContain("focus:ring-1");
    expect(trigger.className).toContain("focus-visible:outline-2");
    expect(trigger.className).toContain("focus-visible:outline-ring");
    expect(trigger.className).toContain("focus-visible:outline-offset-2");

    const option = screen.getByRole("option", { name: "4+ stars" });
    expect(option.className).not.toContain("focus:outline-hidden");
    expect(option.className).toContain("focus-visible:outline-2");
    expect(option.className).toContain("focus-visible:outline-ring");
    expect(option.className).toContain("focus-visible:-outline-offset-2");
  });
});
