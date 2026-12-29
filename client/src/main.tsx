import { createRoot } from 'react-dom/client';
// All three typefaces are by Ek Type, a foundry in Mumbai.
import '@fontsource/modak/400.css';
import '@fontsource/baloo-2/700.css';
import '@fontsource/baloo-2/800.css';
import '@fontsource/mukta/400.css';
import '@fontsource/mukta/600.css';
import './styles.css';
import { App } from './App.tsx';
import { printHalftones } from './halftone.ts';
import { followKeyboard } from './viewport.ts';

followKeyboard();
void printHalftones();
createRoot(document.getElementById('root')!).render(<App />);
