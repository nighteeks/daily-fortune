const app = require('./app');
const { env } = require('../config');
const logger = require('./utils/logger');
const cacheService = require('./cache/cache.service');

const startServer = async () => {
  await cacheService.init();

  app.listen(env.port, () => {
    logger.info(`Server listening on port ${env.port}`);
  });
};

startServer().catch((error) => {
  logger.error('Failed to start server:', error && error.message ? error.message : error);
  process.exit(1);
});
