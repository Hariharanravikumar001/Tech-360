'use strict';

const path = require('path');
const { createApp } = require('./src/app');

const defaultPersistPath =
  process.env.TECHCARE_DATA_FILE || path.join(__dirname, 'data', 'techcare360-db.json');
const { app } = createApp({ persistPath: defaultPersistPath });

if (require.main === module) {
  const port = Number(process.env.PORT || 3001);
  app.listen(port, () => {
    console.log(`TechCare 360 Catalyst API listening on http://localhost:${port}/api/v1`);
  });
}

module.exports = app;
