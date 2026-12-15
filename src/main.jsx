import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import {prepareInitialPublicRoute} from './components/LokerPublicRoutes'
import {initialPageBootstrap} from './utils/haloPageBootstrap.mjs'
import './styles/HaloProfessionalUI.css'
import './styles/HaloNationalUI.css'
import './styles/HaloCatalystUI.css'
import './styles/HaloPublicMarketingV13.css'
import './styles/HaloFinalUIV15.css'
import './styles/HaloEditorialV16.css'
import './styles/HaloUltraCleanV191410.css'
import './styles/HaloProductionPolish.css'
import './styles/HaloJourneyV3.css'
import './styles/HaloMobileExperience.css'

const root = document.getElementById('root');
function mount(){
  createRoot(root).render(<StrictMode><App /></StrictMode>);
}
// Only wait on a direct public entry that has real server HTML to display.
// Home is eager; private routes and development retain normal startup.
if(initialPageBootstrap && root?.querySelector(':scope > .halo-initial-page')){
  void prepareInitialPublicRoute(window.location).then(mount,mount);
}else mount();

import './styles/HaloAlertsV16d.css';

import './styles/HaloUatPolish.css';
import './styles/HaloFoundation.css';
import './styles/PublicExperience.css';
import './styles/ReleaseExperience.css';
