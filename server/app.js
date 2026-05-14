import express from 'express';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'node:path';
import { config } from './config.js';
import { errorHandler, notFound } from './lib/http.js';
import { apiRouter } from './routes/api.js';
import { authRouter } from './routes/auth.js';
import { JsonDatabase } from './services/database.js';
import { LocalFabricGateway } from './services/fabricGateway.js';
import { LocalIpfsStore } from './services/ipfsStore.js';
import { TraceabilityService } from './services/traceabilityService.js';

export async function createApp(options = {}) {
  const database = new JsonDatabase(options.dataFile || config.dataFile);
  await database.init();

  const ipfs = new LocalIpfsStore(options.storageDir || config.storageDir);
  await ipfs.init();

  const traceability = new TraceabilityService(database);
  const fabricGateway = new LocalFabricGateway(database);

  const app = express();
  app.locals.database = database;
  app.locals.ipfs = ipfs;
  app.locals.traceability = traceability;
  app.locals.fabricGateway = fabricGateway;

  app.use(helmet({
    contentSecurityPolicy: false
  }));
  app.use(cors({
    origin: config.clientOrigin,
    credentials: true
  }));
  app.use(compression());
  app.use(express.json({ limit: '2mb' }));
  app.use(morgan(process.env.NODE_ENV === 'test' ? 'tiny' : 'dev'));

  app.use('/api/auth', authRouter(database));
  app.use('/api', apiRouter({ database, traceability, ipfs }));

  const staticDir = path.join(config.rootDir, 'dist/client');
  app.use(express.static(staticDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      next();
      return;
    }
    res.sendFile(path.join(staticDir, 'index.html'), (error) => {
      if (error) {
        next();
      }
    });
  });

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
