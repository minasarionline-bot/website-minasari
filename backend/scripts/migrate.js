const migrate = require('../../database/migrate_v2_features');

migrate()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
