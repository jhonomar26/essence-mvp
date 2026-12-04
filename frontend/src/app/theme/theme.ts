import { createTheme } from '@mui/material/styles';

// Neutral elevation per scheme: built from the text color (light) or pure black (dark),
// so shadows never tint the UI with the primary color.
export const shadows = {
  light: {
    soft: '0 1px 2px rgba(42, 45, 62, 0.06), 0 1px 3px rgba(42, 45, 62, 0.08)',
    raised: '0 4px 12px -2px rgba(42, 45, 62, 0.10)',
  },
  dark: {
    soft: '0 1px 2px rgba(0, 0, 0, 0.30), 0 1px 3px rgba(0, 0, 0, 0.40)',
    raised: '0 6px 16px -4px rgba(0, 0, 0, 0.50)',
  },
} as const;

export const theme = createTheme({
  // CSS variables + a `.dark` class on <html> let the mode switch at runtime.
  // ThemeProvider defaults to "system" and persists the choice in localStorage ("mui-mode").
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: '#5B6BBF', light: '#8F9BD6', dark: '#3E4A8C', contrastText: '#FFFFFF' },
        secondary: { main: '#7FA8A3', contrastText: '#FFFFFF' },
        background: { default: '#F6F7FB', paper: '#FFFFFF' },
        text: { primary: '#2A2D3E', secondary: '#6E7287' },
        divider: '#E4E6EF',
      },
    },
    dark: {
      palette: {
        primary: { main: '#8F9BD6', light: '#B4BCE6', dark: '#5B6BBF', contrastText: '#14161F' },
        secondary: { main: '#9CC2BD', contrastText: '#14161F' },
        background: { default: '#14161F', paper: '#1C1F2B' },
        text: { primary: '#E6E8F2', secondary: '#A3A7BD' },
        divider: '#2C3040',
      },
    },
  },
  shape: {
    borderRadius: 10,
  },
  typography: {
    fontFamily: [
      '"Inter"',
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      'Helvetica',
      'Arial',
      'sans-serif',
    ].join(','),
    h4: { fontWeight: 700, letterSpacing: '-0.01em' },
    h5: { fontWeight: 700, letterSpacing: '-0.01em' },
    h6: { fontWeight: 600 },
    button: { fontWeight: 600, textTransform: 'none' },
  },
  components: {
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: 8,
          paddingTop: 9,
          paddingBottom: 9,
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        variant: 'outlined',
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 8,
          backgroundColor: theme.vars.palette.background.paper,
        }),
        notchedOutline: ({ theme }) => ({
          borderColor: theme.vars.palette.divider,
        }),
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
        elevation1: ({ theme }) => ({
          boxShadow: shadows.light.soft,
          ...theme.applyStyles('dark', { boxShadow: shadows.dark.soft }),
        }),
        elevation2: ({ theme }) => ({
          boxShadow: shadows.light.raised,
          ...theme.applyStyles('dark', { boxShadow: shadows.dark.raised }),
        }),
      },
    },
    MuiAppBar: {
      defaultProps: {
        elevation: 0,
        color: 'inherit',
      },
      styleOverrides: {
        root: ({ theme }) => ({
          backgroundColor: theme.vars.palette.background.paper,
          borderBottom: `1px solid ${theme.vars.palette.divider}`,
        }),
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: ({ theme }) => ({
          borderRight: `1px solid ${theme.vars.palette.divider}`,
        }),
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 8,
          '&.Mui-selected': {
            backgroundColor: `rgba(${theme.vars.palette.primary.mainChannel} / 0.12)`,
            color: theme.vars.palette.primary.dark,
            ...theme.applyStyles('dark', { color: theme.vars.palette.primary.light }),
          },
          '&.Mui-selected:hover': {
            backgroundColor: `rgba(${theme.vars.palette.primary.mainChannel} / 0.18)`,
          },
        }),
      },
    },
  },
});
