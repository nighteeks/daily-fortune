require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const errorMiddleware = require('./middleware/error.middleware');

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*'
  })
);
app.use(express.json({ limit: '1mb' }));
app.use('/static/uploads', express.static(path.resolve(__dirname, '../storage_uploads')));

app.get('/health', (req, res) => {
  res.json({
    code: 0,
    message: 'ok',
    data: {
      service: 'daily-fortune-api',
      status: 'up',
      timestamp: Math.floor(Date.now() / 1000)
    }
  });
});

app.use('/api', routes);

app.use((req, res, next) => {
  const error = new Error(`Not Found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
});

app.use(errorMiddleware);

module.exports = app;
