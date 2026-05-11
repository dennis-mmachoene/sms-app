import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';
dotenv.config();

export const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    dialect: 'mysql',
    logging: process.env.SQL_DEBUG === '1' ? (msg) => console.log(`[sql] ${msg}`) : false,
    define: {
      timestamps: true,
      underscored: false,
      freezeTableName: false,
    },
    pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
  }
);

export const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('✓ MySQL connection established');
  } catch (err) {
    console.error('✗ MySQL connection failed:', err.message);
    throw err;
  }
};
