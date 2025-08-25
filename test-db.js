// Test script to verify database setup works
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'questn_mvp.db');
console.log('Testing database at:', dbPath);

// Create a new database connection
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to database:', err.message);
    process.exit(1);
  }
  console.log('Connected to SQLite database successfully');
});

// Test basic database operations
db.serialize(() => {
  // Check if tables exist
  db.all("SELECT name FROM sqlite_master WHERE type='table'", (err, tables) => {
    if (err) {
      console.error('Error checking tables:', err.message);
    } else {
      console.log('Tables found:', tables.map(t => t.name).join(', '));
    }
    
    // Test inserting a simple node
    const testNode = {
      id: 'test-node-1',
      level: 'mid',
      weight: 0.5,
      content: 'Test node content',
      embeds: JSON.stringify([]),
      meta: JSON.stringify({
        title: 'Test Node',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        owner: 'test',
        tags: ['test']
      }),
      backside: JSON.stringify({ prompts: [], negativePrompts: [], variables: {} }),
      children: JSON.stringify([]),
      parent: null,
      status: 'active',
      kinds: JSON.stringify(['text'])
    };

    db.run(`
      INSERT OR IGNORE INTO nodes 
      (id, level, weight, content, embeds, meta, backside, children, parent, status, kinds)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      testNode.id, testNode.level, testNode.weight, testNode.content,
      testNode.embeds, testNode.meta, testNode.backside, testNode.children,
      testNode.parent, testNode.status, testNode.kinds
    ], function(err) {
      if (err) {
        console.error('Error inserting test node:', err.message);
      } else {
        console.log('Test node inserted successfully');
        
        // Verify the node was inserted
        db.get('SELECT * FROM nodes WHERE id = ?', [testNode.id], (err, row) => {
          if (err) {
            console.error('Error retrieving test node:', err.message);
          } else if (row) {
            console.log('Test node retrieved successfully:', row.id);
          } else {
            console.log('Test node not found after insertion');
          }
          
          // Clean up
          db.run('DELETE FROM nodes WHERE id = ?', [testNode.id], (err) => {
            if (err) {
              console.error('Error cleaning up test node:', err.message);
            } else {
              console.log('Test node cleaned up successfully');
            }
            
            db.close((err) => {
              if (err) {
                console.error('Error closing database:', err.message);
              } else {
                console.log('Database connection closed');
              }
              process.exit(0);
            });
          });
        });
      }
    });
  });
});