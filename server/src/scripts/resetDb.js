/* Reset DB by syncing with force=true. */
import dotenv from 'dotenv';
dotenv.config();
import { sequelize } from '../config/db.js';
import '../models/index.js';

(async () => {
  try {
    await sequelize.authenticate();
    console.log('⚠  Dropping and recreating all tables...');
    await sequelize.sync({ force: true });
    console.log('✓ Schema reset done.');
    process.exit(0);
  } catch (err) {
    console.error('Reset failed:', err);
    process.exit(1);
  }
})();
