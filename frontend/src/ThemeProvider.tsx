import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ThemeContext, type Theme } from "./theme";

function getInitialTheme(): { theme: Theme; hasOverride: boolean } {
  try {
    const savedTheme = window.localStorage.getItem("taskelite-theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      return { theme: savedTheme, hasOverride: true };
    }
  } catch (error) {
    console.error("Could not read the saved theme preference.", error);
  }

  return {
    theme: window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light",
    hasOverride: false,
  };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeState, setThemeState] = useState(getInitialTheme);
  const { theme, hasOverride } = themeState;

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (hasOverride) {
      try {
        window.localStorage.setItem("taskelite-theme", theme);
      } catch (error) {
        console.error("Could not save the theme preference.", error);
      }
    } else {
      try {
        window.localStorage.removeItem("taskelite-theme");
      } catch (error) {
        console.error("Could not clear the saved theme preference.", error);
      }
    }
  }, [hasOverride, theme]);

  useEffect(() => {
    if (hasOverride) return;

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handlePreferenceChange = (event: MediaQueryListEvent) => {
      setThemeState({ theme: event.matches ? "dark" : "light", hasOverride: false });
    };

    mediaQuery.addEventListener("change", handlePreferenceChange);
    return () => mediaQuery.removeEventListener("change", handlePreferenceChange);
  }, [hasOverride]);

  const value = useMemo(
    () => ({
      theme,
      toggleTheme: () =>
        setThemeState((current) => ({
          theme: current.theme === "light" ? "dark" : "light",
          hasOverride: true,
        })),
    }),
    [theme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
