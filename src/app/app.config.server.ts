import { RenderMode, ServerRoute, provideServerRendering, withRoutes } from '@angular/ssr';
import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { appConfig } from './app.config';

const serverRoutes: ServerRoute[] = [
  // The session lives in localStorage, so pages behind a login can only be
  // rendered in the browser.
  { path: 'browse', renderMode: RenderMode.Client },
  { path: 'movies', renderMode: RenderMode.Client },
  { path: 'movies/:id', renderMode: RenderMode.Client },
  { path: 'tv', renderMode: RenderMode.Client },
  { path: 'tv/:id', renderMode: RenderMode.Client },
  { path: 'videos', renderMode: RenderMode.Client },
  { path: 'info/:topic', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Prerender },
];

const serverConfig: ApplicationConfig = {
  providers: [provideServerRendering(withRoutes(serverRoutes))],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
