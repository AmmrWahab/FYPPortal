// logger.js
const { createLogger, format, transports } = require('winston');

const env = process.env.NODE_ENV || 'development';
const isDev = env !== 'production';

const logger = createLogger({
    level: isDev ? 'debug' : 'info', // show debug logs only in dev
    format: format.combine(
        format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        format.printf(({ timestamp, level, message }) => {
            return `[${timestamp}] ${level.toUpperCase()}: ${message}`;
        })
    ),
    transports: [
        new transports.Console({
            silent: !isDev // hide console logs in production if needed
        }),
        new transports.File({ filename: 'logs/app.log' }) // logs everything
    ]
});

module.exports = logger;
