import * as dotenv from 'dotenv';
dotenv.config();

import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { getCorsOrigins } from './cors-origins';
import helmet from 'helmet';
import * as express from 'express';
import { onRequest } from 'firebase-functions/v2/https';

const server = express();
server.set('trust proxy', 1);
server.disable('x-powered-by');
let isInitialized = false;

server.use(express.json({ limit: '10mb' }));
server.use(express.urlencoded({ limit: '10mb', extended: true }));

const SSR_PATH_PREFIXES = ['/product/', '/ar/product/', '/category/', '/ar/category/', '/shop', '/ar/shop', '/ar'];
server.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  const isSsrRoute =
    req.url === '/' ||
    req.url.startsWith('/?') ||
    SSR_PATH_PREFIXES.some((p) => req.url === p || req.url.startsWith(p + '/') || req.url.startsWith(p + '?') || (p.endsWith('/') && req.url.startsWith(p)));

  if (req.url.startsWith('/api/api/')) {
    req.url = req.url.replace('/api/api/', '/api/');
  } else if (!isSsrRoute && !req.url.startsWith('/api') && !req.url.startsWith('/favicon.ico')) {
    req.url = '/api' + req.url;
  }
  next();
});

export const createNestServer = async (expressInstance: express.Express) => {
  const app = await NestFactory.create(AppModule, new ExpressAdapter(expressInstance));

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: false,
    }),
  );

  app.enableCors({
    origin: getCorsOrigins(),
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type,Accept,Authorization,X-Requested-With',
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  await app.init();
  return app;
};

export const api = onRequest(
  {
    region: 'us-central1',
    // Browsers reach the API same-origin via Firebase Hosting (/api/** rewrite); only allow known origins.
    cors: getCorsOrigins(),
    memory: '1GiB',
    timeoutSeconds: 60,
    minInstances: 0,
    maxInstances: 10,
  },
  async (req, res) => {
    if (!isInitialized) {
      await createNestServer(server);
      isInitialized = true;
    }
    server(req, res);
  },
);
