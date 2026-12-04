import './styles/base.css';
import './styles/theme-github.css';
import './styles/theme-night.css';
import './styles/theme-newsprint.css';
import './styles/theme-gothic.css';
import './styles/theme-pixyll.css';
import './styles/theme-whitey.css';
import './styles/editor.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

const root = document.getElementById('root');
if (root !== null) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
