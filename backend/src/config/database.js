// ── config/database.js ──────────────────────────────────────
const { PrismaClient } = require('@prisma/client')
const logger = require('../utils/logger')

const client = new PrismaClient({
  log: process.env.NODE_ENV === 'development'
    ? [{ emit: 'event', level: 'query' }, 'warn', 'error']
    : ['warn', 'error'],
})

if (process.env.NODE_ENV === 'development' && process.env.LOG_QUERIES === 'true') {
  client.$on('query', (e) => logger.debug(`[DB] ${e.query}  (${e.duration}ms)`))
}

async function connectPrisma() {
  await client.$connect()
  logger.info('[DB] PostgreSQL connected via Prisma')
}

module.exports = { client, connectPrisma }
