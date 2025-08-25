# QuestN Backend - Quick Start Guide

## 🚀 Get Started in 60 Seconds

### 1. Install Dependencies
```bash
npm install
```

### 2. Build the Project
```bash
npm run build
```

### 3. Start the Server
```bash
npm start
```

The server will start on port 3002 and automatically create the SQLite database.

### 4. Test the API
```bash
# Health check
curl http://localhost:3002/

# Get all nodes (empty initially)
curl http://localhost:3002/nodes

# Create your first node
curl -X POST http://localhost:3002/nodes \
  -H "Content-Type: application/json" \
  -d '{
    "nodeData": {
      "level": "mid",
      "weight": 0.7,
      "content": "Welcome to QuestN!",
      "kinds": ["text"],
      "status": "active",
      "meta": {
        "title": "First Node",
        "owner": "system"
      }
    }
  }'
```

## 📋 Basic API Examples

### Create a Task Node
```bash
curl -X POST http://localhost:3002/nodes \
  -H "Content-Type: application/json" \
  -d '{
    "nodeData": {
      "level": "mid",
      "weight": 0.8,
      "content": "Build amazing things with QuestN",
      "kinds": ["task"],
      "status": "todo",
      "task": {
        "priority": "H",
        "status": "todo",
        "assignees": ["developer"],
        "deps": []
      },
      "meta": {
        "title": "Build QuestN Features",
        "owner": "developer"
      }
    }
  }'
```

### Create an Edge Between Nodes
```bash
curl -X POST http://localhost:3002/edges \
  -H "Content-Type: application/json" \
  -d '{
    "from": "ECS::questn::text::timestamp1",
    "to": "ECS::questn::task::timestamp2",
    "kind": "requisite-dependent",
    "strength": 0.9
  }'
```

## 🔧 Development Mode

For development with auto-reload:
```bash
npm run dev
```

## 🗄️ Database Location

The SQLite database is automatically created at:
```
questn-backend/questn_mvp.db
```

You can use SQLite browser tools to inspect the database structure.

## 🚨 Troubleshooting

### Port Already in Use
If port 3002 is occupied, change the port in `src/server.ts`:
```typescript
const PORT = process.env.PORT || 3003; // Change to available port
```

### Dependency Issues
If you encounter module errors:
```bash
# Clear npm cache and reinstall
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

## 📖 Next Steps

1. Explore the API endpoints documented in README.md
2. Check the TypeScript interfaces in `src/types/questn.ts`
3. Review the database schema in `src/db/setupDb.ts`
4. Start building your frontend application!

---

**Happy Coding!** 🎉