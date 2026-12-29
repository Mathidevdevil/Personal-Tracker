import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getToken } from '../api/client';

const ThemeContext = createContext(null);
const THEME_KEY = 'plan_tracker_theme';

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const applyServerTheme = useCallback((preference) => {
    if (!preference) return;
    setTheme(preference.toLowerCase() === 'dark' ? 'dark' : 'light');
  }, []);

  const toggleTheme = async () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    if (getToken()) {
      try {
        await apiRequest('/users/me/preferences', {
          method: 'PATCH',
          body: JSON.stringify({ themePreference: next.toUpperCase() }),
        });
      } catch {
        // Keep local preference active even if preference sync fails
      }
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, applyServerTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
