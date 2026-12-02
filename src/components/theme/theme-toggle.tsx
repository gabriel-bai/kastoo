"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { ToggleGroup } from "radix-ui";
import { useEffect, useState } from "react";
import { THEME_STORAGE_KEY } from "./theme-script";

type ThemeChoice = "light" | "dark" | "system";

function apply(choice: ThemeChoice) {
  const dark =
    choice === "dark" ||
    (choice === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

export function ThemeToggle({
  labels,
}: {
  labels: { label: string; light: string; dark: string; system: string };
}) {
  const [choice, setChoice] = useState<ThemeChoice | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    // Reading browser-only storage after mount is the intended pattern here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChoice(stored === "light" || stored === "dark" ? stored : "system");
  }, []);

  useEffect(() => {
    if (choice !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => apply("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [choice]);

  const items: Array<{ value: ThemeChoice; label: string; Icon: typeof Sun }> = [
    { value: "light", label: labels.light, Icon: Sun },
    { value: "dark", label: labels.dark, Icon: Moon },
    { value: "system", label: labels.system, Icon: Monitor },
  ];

  return (
    <ToggleGroup.Root
      type="single"
      aria-label={labels.label}
      value={choice ?? ""}
      onValueChange={(value) => {
        if (value !== "light" && value !== "dark" && value !== "system") return;
        localStorage.setItem(THEME_STORAGE_KEY, value);
        apply(value);
        setChoice(value);
      }}
      className="inline-flex rounded-md border border-border p-0.5"
    >
      {items.map(({ value, label, Icon }) => (
        <ToggleGroup.Item
          key={value}
          value={value}
          aria-label={label}
          title={label}
          className="inline-flex size-7 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground data-[state=on]:bg-muted data-[state=on]:text-foreground [&_svg]:size-3.5"
        >
          <Icon aria-hidden />
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
