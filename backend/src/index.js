require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { sequelize } = require('./models');
const asinRouter = require('./routes/asin');
const historyRouter = require('./routes/history');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/asin', asinRouter);
app.use('/api/history', historyRouter);

const PORT = process.env.PORT || 4000;

async function start() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    app.listen(PORT, () => console.log(`Backend listening on http://localhost:${PORT}`));
  } catch (err) {
    console.error('Failed to start server', err);
    process.exit(1);
  }
}

start();
