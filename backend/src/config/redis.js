const Redis  = require('ioredis')
const logger = require('../utils/logger')

let redis

async function connectRedis() {
  redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    maxRetriesPerRequest: 3,
    retryStrategy: (times) => Math.min(times * 150, 3000),
    lazyConnect: true,
  })
  redis.on('connect',      () => logger.info('[Redis] Connected'))
  redis.on('error',        (e) => logger.warn('[Redis] Error:', e.message))
  redis.on('reconnecting', () => logger.warn('[Redis] Reconnecting…'))

  await redis.connect()
  await redis.ping()
  return redis
}

function getRedis() { return redis }

module.exports = { connectRedis, getRedis, get redis() { return redis } }
