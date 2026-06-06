import { h } from './core/h';
import { render } from './core/renderer';
import { App } from './demo/App';
import './style.css';

const container = document.getElementById('app');
if (!container) {
  throw new Error('Root element #app not found');
}

render(h(App, {}), container);
