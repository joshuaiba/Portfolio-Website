import './styles/main.css';
import { initSolar } from './solar.js';
import {
  initStars, initAxis, initTheme, initNav, initReveal, initObserverCount,
} from './ui.js';

initStars();
initReveal();
initObserverCount();

const axis = initAxis();
const nav = initNav();

const solar = initSolar({
  onSelect: nav.setActive,
  getView: axis.getView,
});

initTheme(() => solar.refreshHalos());
