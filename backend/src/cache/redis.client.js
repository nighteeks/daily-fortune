const { createClient } = require('redis');
const { env } = require('../../config');
const logger = require('../utils/logger');

let client = null;
let connectPromise = null;

const isEnabled = () => Boolean(String(env.redisUrl || '').trim());

const getOrCreateClient = () => {
  if (!isEnabled()) {
    return null;
  }

  if (client) {
    return client;
  }

  client = createClient({
    url: env.redisUrl
  });

  client.on('error', (error) => {
    logger.error('Redis client error:', error && error.message ? error.message : error);
  });

  client.on('reconnecting', () => {
    logger.info('Redis reconnecting...');
  });

  return client;
};

const ensureConnected = async () => {
  if (!isEnabled()) {
    return null;
  }

  const redisClient = getOrCreateClient();
  if (!redisClient) return null;

  if (redisClient.isOpen) {
    return redisClient;
  }

  if (!connectPromise) {
    connectPromise = redisClient
      .connect()
      .then(() => {
        logger.info('Redis connected');
        return redisClient;
      })
      .catch((error) => {
        logger.error('Redis connect failed:', error && error.message ? error.message : error);
        return null;
      })
      .finally(() => {
        connectPromise = null;
      });
  }

  return connectPromise;
};

const getClient = async () => {
  const redisClient = await ensureConnected();
  if (!redisClient || !redisClient.isOpen) {
    return null;
  }

  return redisClient;
};

module.exports = {
  isEnabled,
  ensureConnected,
  getClient
};
