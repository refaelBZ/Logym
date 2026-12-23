const express = require('express');
const cors = require('cors');
require('dotenv').config();

// This server only takes early-access (waitlist) signups for the landing page.
const app = express();

// The host's proxy appends the address it sees to X-Forwarded-For, so with one
// trusted hop req.ip is that address and a client cannot choose it.
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
});

app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send('User-agent: *\nDisallow: /\n');
});

// Prevent unhandled errors from crashing the process silently
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception — shutting down:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection — shutting down:', reason);
  process.exit(1);
});

const db = require('./db');
db.connect();

// Origins from ENV: CLIENT_ORIGIN or CLIENT_ORIGINS (comma-separated)
const configured = process.env.CLIENT_ORIGIN || process.env.CLIENT_ORIGINS || '';
const allowedOrigins = new Set([
  'https://www.logym.fit',
  'https://logym.fit',
  ...configured.split(',').map((o) => o.trim()).filter((o) => o.length > 0),
]);

function isOriginAllowed(origin) {
  return (
    allowedOrigins.has(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin) ||
    origin.endsWith('.vercel.app') ||
    origin.endsWith('.netlify.app')
  );
}

app.use(cors({
  origin: function (origin, callback) {
    // Allow non-browser clients (no Origin header) and health checks
    if (!origin || isOriginAllowed(origin)) return callback(null, true);
    console.error(`CORS Blocked Origin: ${origin}`);
    const error = new Error('Not allowed by CORS');
    error.statusCode = 403;
    return callback(error);
  },
}));

app.use(express.json({ limit: '10kb' }));

app.get('/', (req, res) => {
  res.send('Hello world!');
});

const waitlistRouter = require('./waitlist/waitlist.router');
app.use('/waitlist', waitlistRouter);

app.use((req, res) => {
  res.status(404).json({ status: 'error', message: 'Not found.' });
});

// Centralized error handling. Request bodies hold email addresses: log only
// server errors, and never the message of a client error.
app.use((error, req, res, next) => {
  const statusCode = error.statusCode || error.status || 500;
  if (statusCode >= 500) console.error(error);
  res.status(statusCode).json({
    status: 'error',
    message: statusCode >= 500 ? 'An unexpected error occurred.' : 'Request rejected.',
  });
});

const PORT = process.env.PORT || 2500;
app.listen(PORT, () => console.log(`Server is up and running on port ${PORT}!`));
