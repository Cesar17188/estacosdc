import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

// Habilitar lectura de proxies inversos (Vercel, Cloudflare, Nginx, AWS, Heroku)
app.enable('trust proxy');

/**
 * 1. Redirección HTTP a HTTPS y Encabezados de Seguridad (HSTS / Web Security)
 */
app.use((req, res, next) => {
  const forwardedProto = req.headers['x-forwarded-proto'];
  const host = req.headers.host || '';

  // Redirigir permanentemente (301) cualquier tráfico no seguro a HTTPS en producción
  if (
    process.env['NODE_ENV'] === 'production' &&
    forwardedProto &&
    forwardedProto !== 'https' &&
    !host.includes('localhost') &&
    !host.includes('127.0.0.1')
  ) {
    return res.redirect(301, `https://${host}${req.url}`);
  }

  // Encabezados de Seguridad Web
  res.setHeader(
    'Strict-Transport-Security',
    'max-age=31536000; includeSubDomains; preload'
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  next();
});

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
