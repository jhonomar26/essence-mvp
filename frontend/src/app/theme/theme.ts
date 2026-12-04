import { createTheme } from '@mui/material/styles';

// Neutral shadows built from the text color, so elevation never tints the UI blue.
const softShadow = '0 1px 2px rgba(42, 45, 62, 0.06), 0 1px 3px rgba(42, 45, 62, 0.08)';
const raisedShadow = '0 4px 12px -2px rgba(42, 45, 62, 0.10)';
const divider = '#E4E6EF';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#5B6BBF',
      light: '#8F9BD6',
      dark: '#3E4A8C',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#7FA8A3',
      contrastText: '#FFFFFF',
    },
    background: {
      default: '#F6F7FB',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#2A2D3E',
      secondary: '#6E7287',
    },
    divider,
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
        root: {
          borderRadius: 8,
          backgroundColor: '#FFFFFF',
        },
        notchedOutline: {
          borderColor: divider,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
        elevation1: {
          boxShadow: softShadow,
        },
        elevation2: {
          boxShadow: raisedShadow,
        },
      },
    },
    MuiAppBar: {
      defaultProps: {
        elevation: 0,
        color: 'inherit',
      },
      styleOverrides: {
        root: {
          backgroundColor: '#FFFFFF',
          borderBottom: `1px solid ${divider}`,
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderRight: `1px solid ${divider}`,
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          '&.Mui-selected': {
            backgroundColor: 'rgba(91, 107, 191, 0.10)',
            color: '#3E4A8C',
          },
          '&.Mui-selected:hover': {
            backgroundColor: 'rgba(91, 107, 191, 0.14)',
          },
        },
      },
    },
  },
});
