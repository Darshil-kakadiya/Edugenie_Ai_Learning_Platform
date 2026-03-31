const { join } = require('path');

/**
 * @type {import("puppeteer").Configuration}
 */
module.exports = {
  // Use process.cwd() to ensure it points to the project root in Next.js
  cacheDirectory: join(process.cwd(), '.cache', 'puppeteer'),
};