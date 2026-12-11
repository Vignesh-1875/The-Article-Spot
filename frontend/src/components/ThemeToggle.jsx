export default function ThemeToggle({ theme, onToggle, className = "" }) {
  const targetTheme = theme === "dark" ? "light" : "dark";

  return <button
    className={`theme-toggle ${className}`.trim()}
    type="button"
    onClick={onToggle}
    aria-label={`Switch to ${targetTheme} mode`}
    aria-pressed={theme === "dark"}
    title={`Switch to ${targetTheme} mode`}
  >
    <span className="theme-icon" aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
    <span className="theme-label">{theme === "dark" ? "Light mode" : "Dark mode"}</span>
  </button>;
}
