import { createTheme } from '@mui/material';

/* MUI needs real colour values, so these repeat the ones in gofox-text-theme.css
   and host-theme-dark.css. Change both places together. */
const COLORS = {
  light: {
    text: '#1f2020', textSecondary: '#4b5563', textDisabled: '#9ca3af', label: '#202c4b',
    page: '#f3f5f8', paper: '#ffffff', divider: '#e5e7eb',
  },
  dark: {
    text: '#d8dfee', textSecondary: '#94a3b8', textDisabled: 'rgba(216, 223, 238, 0.45)', label: '#d6dade',
    page: '#030318', paper: '#0c0c20', divider: '#ffffff1a',
  },
};

/** Your brand colour. The two CSS files only define text and dark surfaces. */
const PRIMARY = { light: '#fe5f00', dark: '#ff7a2b' };

export function createAppTheme(mode = 'light') {
  const c = COLORS[mode];
  return createTheme({
    palette: {
      mode,
      primary: { main: PRIMARY[mode] },
      text: { primary: c.text, secondary: c.textSecondary, disabled: c.textDisabled },
      background: { default: c.page, paper: c.paper },
      divider: c.divider,
    },
    typography: { fontFamily: 'Inter, system-ui, sans-serif' },
    shape: { borderRadius: 8 },
    components: {
      MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { textTransform: 'none' }, containedPrimary: { color: '#fff' } } },
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
      MuiFormLabel: { styleOverrides: { root: { color: c.label } } },
    },
  });
}
