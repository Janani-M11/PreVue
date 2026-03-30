import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";

interface ThemeToggleProps {
    variant?: "default" | "landing";
}

export function ThemeToggle({ variant = "default" }: ThemeToggleProps) {
    const { theme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    // Avoid hydration mismatch — only render after mount
    useEffect(() => setMounted(true), []);

    if (!mounted) return null;

    const isDark = theme === "dark";

    const toggle = () => setTheme(isDark ? "light" : "dark");

    if (variant === "landing") {
        return (
            <button
                onClick={toggle}
                aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                className="p-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-all duration-300"
            >
                {isDark ? (
                    <Sun className="w-5 h-5 transition-transform duration-500 rotate-0 hover:rotate-90" />
                ) : (
                    <Moon className="w-5 h-5 transition-transform duration-500 rotate-0 hover:-rotate-12" />
                )}
            </button>
        );
    }

    return (
        <Button
            variant="ghost"
            size="icon-sm"
            onClick={toggle}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="transition-all duration-300"
        >
            {isDark ? (
                <Sun className="w-5 h-5 transition-transform duration-500 rotate-0 hover:rotate-90" />
            ) : (
                <Moon className="w-5 h-5 transition-transform duration-500 rotate-0 hover:-rotate-12" />
            )}
        </Button>
    );
}
