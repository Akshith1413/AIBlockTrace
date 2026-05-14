import path from 'node:path';

const rootDir = process.cwd();

export const config = {
  rootDir,
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || 'local-development-secret-change-me',
  dataFile: path.resolve(rootDir, process.env.DATA_FILE || 'server/data/db.json'),
  storageDir: path.resolve(rootDir, process.env.STORAGE_DIR || 'server/storage'),
  fabricMode: process.env.FABRIC_MODE || 'local',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173'
};
