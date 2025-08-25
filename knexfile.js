/**
 * Knex configuration for QuestN backend
 * Uses SQLite for persistence
 */
module.exports = {
  development: {
    client: 'sqlite3',
    connection: {
      filename: './questn_mvp.db'
    },
    useNullAsDefault: true,
    migrations: {
      directory: './migrations'
    }
  },
  production: {
    client: 'sqlite3',
    connection: {
      filename: './questn_mvp.db'
    },
    useNullAsDefault: true,
    migrations: {
      directory: './migrations'
    }
  }
};
