const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

let sequelize;
if (process.env.DATABASE_NAME && process.env.DATABASE_USER) {
  // Use MySQL when credentials are provided
  sequelize = new Sequelize(
    process.env.DATABASE_NAME,
    process.env.DATABASE_USER,
    process.env.DATABASE_PASSWORD,
    {
      host: process.env.DATABASE_HOST || '127.0.0.1',
      port: process.env.DATABASE_PORT || 3306,
      dialect: 'mysql',
      logging: false,
    }
  );
} else {
  // Fallback to SQLite for local dev when no DB credentials provided
  const storagePath = path.join(__dirname, '..', 'dev.sqlite');
  console.warn('DATABASE_NAME or DATABASE_USER not set; falling back to SQLite at', storagePath);
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: storagePath,
    logging: false,
  });
}

const Optimization = sequelize.define('Optimization', {
  asin: { type: DataTypes.STRING, allowNull: false },
  original: { type: DataTypes.JSON, allowNull: false },
  optimized: { type: DataTypes.JSON, allowNull: false },
}, {
  timestamps: true,
});

module.exports = { sequelize, Optimization };
