/**
 * Migration: Create normalized schema for QuestN backend
 */
exports.up = function(knex) {
  return knex.schema
    // Core nodes table
    .createTable('core_nodes', table => {
      table.string('id').primary();
      table.string('level').notNullable();
      table.float('weight').notNullable();
      table.text('content').notNullable();
      table.text('embeds').notNullable();
      table.text('meta').notNullable();
      table.text('backside').notNullable();
      table.text('children').notNullable();
      table.string('parent').nullable();
      table.string('status').notNullable();
      table.text('kinds').notNullable();
      table.timestamps(true, true);
    })

    // Task nodes table
    .createTable('task_nodes', table => {
      table.string('node_id').primary();
      table.text('task_start').nullable();
      table.text('task_due').nullable();
      table.string('task_effort').nullable();
      table.text('task_assignees').notNullable().defaultTo('[]');
      table.string('task_priority').notNullable();
      table.string('task_status').notNullable();
      table.text('task_deps').notNullable().defaultTo('[]');
      table.foreign('node_id').references('id').inTable('core_nodes').onDelete('CASCADE');
    })

    // Decision nodes table
    .createTable('decision_nodes', table => {
      table.string('node_id').primary();
      table.text('choices').notNullable();
      table.string('selection').nullable();
      table.string('custom_text').nullable();
      table.text('routes').notNullable().defaultTo('{}');
      table.foreign('node_id').references('id').inTable('core_nodes').onDelete('CASCADE');
    })

    // Edges table
    .createTable('edges', table => {
      table.string('id').primary();
      table.string('from').notNullable();
      table.string('to').notNullable();
      table.string('kind').notNullable();
      table.float('strength').notNullable();
      table.string('label').nullable();
      table.timestamps(true, true);
      table.foreign('from').references('id').inTable('core_nodes').onDelete('CASCADE');
      table.foreign('to').references('id').inTable('core_nodes').onDelete('CASCADE');
    })

    // Contexts table
    .createTable('contexts', table => {
      table.string('id').primary();
      table.string('root').nullable();
      table.text('chain').notNullable().defaultTo('[]');
      table.text('weights').notNullable().defaultTo('{}');
      table.text('flags').notNullable().defaultTo('{}');
      table.timestamps(true, true);
    });
};

exports.down = function(knex) {
  return knex.schema
    .dropTableIfExists('contexts')
    .dropTableIfExists('edges')
    .dropTableIfExists('decision_nodes')
    .dropTableIfExists('task_nodes')
    .dropTableIfExists('core_nodes');
};
