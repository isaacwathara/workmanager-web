import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { authInterceptor } from './core/http/auth.interceptor';

// Dates, nombres et pluriels en français (pipes `date`, `number`…).
registerLocaleData(localeFr);

/**
 * Configuration globale (équivalent des "providers" racine).
 * - withComponentInputBinding : les paramètres/données de route ET les paramètres d'URL (?nouveau=…)
 *   arrivent directement dans les input() des composants.
 * - withInterceptors : chaîne d'interceptors HTTP (JWT, gestion des 401).
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: LOCALE_ID, useValue: 'fr' },
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
};
