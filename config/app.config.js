const path = require('path');

module.exports = {
  PORT: parseInt(process.env.PORT || '3000', 10),
  DATA_DIR: process.env.DATA_DIR || path.resolve(__dirname, '../../data'),
  STATE_DIR: process.env.STATE_DIR || path.resolve(__dirname, '../../app/state/session'),
  DEFAULT_MODE: process.env.DEFAULT_MODE || 'dm',
  MAX_PLAYERS: parseInt(process.env.MAX_PLAYERS || '6', 10),
  MYSQL: {
    host: process.env.MYSQL_HOST || 'localhost',
    port: parseInt(process.env.MYSQL_PORT || '3306', 10),
    user: process.env.MYSQL_USER || 'daid',
    password: process.env.MYSQL_PASSWORD || 'daid_secret',
    database: process.env.MYSQL_DATABASE || 'daid_srd',
  },
};
