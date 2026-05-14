import { config } from '../config.js';
import { createSeedData } from '../data/seed.js';
import { JsonDatabase } from '../services/database.js';

const database = new JsonDatabase(config.dataFile);
await database.write(createSeedData());
console.log(`Seeded demo data at ${config.dataFile}`);
