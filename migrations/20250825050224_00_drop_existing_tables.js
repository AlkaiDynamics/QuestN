/**
 * Migration: Drop existing MVP denormalized tables for a clean slate
 */
exports.up = function(knex) {
  return knex.schema
    .dropTableIfExists('nodes')
    .dropTableIfExists('edges')
    .dropTableIfExists('contexts');
};

exports.down = function(knex) {
  // No rollback, as these tables will be replaced by normalized schema
  return Promise.resolve();
};
