# QuestN Backend API

A TypeScript-based Express.js backend for the QuestN project, featuring a local-first architecture with SQLite database and comprehensive node management system.

## 🚀 Features

- **Node Management**: Create, read, update, and delete NodeCards, TaskNodes, and DecisionNodes
- **Edge Relationships**: Manage connections between nodes with different relationship types
- **Context Management**: Track active reasoning context with weights and flags
- **Type Safety**: Full TypeScript implementation with comprehensive interfaces
- **Local-First**: SQLite database for rapid prototyping and local persistence

## 📋 API Endpoints

### Nodes (`/nodes`)
- `POST /nodes` - Create a new node (NodeCard, TaskNode, or DecisionNode)
- `GET /nodes` - Get all nodes (with optional filtering by kind/status)
- `GET /nodes/:id` - Get a specific node by ID
- `PUT /nodes/:id` - Update a node
- `DELETE /nodes/:id` - Delete a node

### Edges (`/edges`)
- `POST /edges` - Create a new edge between nodes
- `GET /edges` - Get all edges (with optional filtering)
- `GET /edges/:id` - Get a specific edge by ID
- `GET /edges/from/:nodeId` - Get edges originating from a node
- `GET /edges/to/:nodeId` - Get edges pointing to a node
- `DELETE /edges/:id` - Delete an edge

### Context (`/context`)
- `GET /context` - Get the active context
- `POST /context/set-root` - Set the root node of the context
- `POST /context/update-chain` - Update the context chain and weights
- `POST /context/update-flags` - Update context flags
- `POST /context/reset` - Reset context to default values

## 🛠️ Installation & Setup

1. **Clone and navigate to the project:**
   ```bash
   cd questn-backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Build the TypeScript code:**
   ```bash
   npm run build
   ```

4. **Start the server:**
   ```bash
   npm start
   ```

   For development with auto-reload:
   ```bash
   npm run dev
   ```

## 📁 Project Structure

```
questn-backend/
├── src/
│   ├── db/
│   │   ├── sqlite.ts          # Database connection
│   │   └── setupDb.ts         # Database schema initialization
│   ├── routes/
│   │   ├── nodes.ts           # Node management endpoints
│   │   ├── edges.ts           # Edge management endpoints
│   │   └── context.ts         # Context management endpoints
│   ├── types/
│   │   └── questn.ts          # TypeScript interfaces and types
│   └── server.ts              # Main server file
├── dist/                      # Compiled JavaScript files
├── questn_mvp.db             # SQLite database (auto-created)
├── package.json
├── tsconfig.json
└── README.md
```

## 🗄️ Database Schema

The database uses a denormalized structure with three main tables:

### Nodes Table
Stores all node types (NodeCard, TaskNode, DecisionNode) with optional fields for specific types.

### Edges Table
Stores relationships between nodes with strength and kind attributes.

### Contexts Table
Manages the active reasoning context with chain, weights, and flags.

## 📝 Usage Examples

### Creating a NodeCard
```bash
curl -X POST http://localhost:3002/nodes \
  -H "Content-Type: application/json" \
  -d '{
    "nodeData": {
      "level": "mid",
      "weight": 0.7,
      "content": "This is a sample node",
      "kinds": ["text"],
      "status": "active",
      "meta": {
        "title": "Sample Node",
        "owner": "user123"
      }
    }
  }'
```

### Creating a TaskNode
```bash
curl -X POST http://localhost:3002/nodes \
  -H "Content-Type: application/json" \
  -d '{
    "nodeData": {
      "level": "mid",
      "weight": 0.8,
      "content": "Complete this task",
      "kinds": ["task"],
      "status": "todo",
      "task": {
        "priority": "H",
        "status": "todo",
        "assignees": ["user123"],
        "deps": []
      },
      "meta": {
        "title": "Important Task",
        "owner": "user123"
      }
    }
  }'
```

### Creating an Edge
```bash
curl -X POST http://localhost:3002/edges \
  -H "Content-Type: application/json" \
  -d '{
    "from": "node-id-1",
    "to": "node-id-2", 
    "kind": "requisite-dependent",
    "strength": 0.9
  }'
```

## 🔧 Development

### Scripts
- `npm run dev` - Start development server with ts-node
- `npm run build` - Compile TypeScript to JavaScript
- `npm start` - Start production server
- `npm test` - Run tests (to be implemented)

### TypeScript Configuration
The project uses strict TypeScript configuration with:
- ES2020 target
- CommonJS modules
- Source maps for debugging
- Declaration files for type definitions

## 🚧 Known Issues & Limitations

1. **Port Conflicts**: If port 3002 is in use, modify `src/server.ts` to use a different port
2. **Express Version**: Using Express 4.18.2 for stability (Express 5.x has path-to-regexp issues)
3. **Database Schema**: Current implementation uses denormalized tables for MVP simplicity

## 🔮 Future Enhancements

- [ ] Normalized database schema
- [ ] Service layer abstraction
- [ ] Input validation with Zod/Joi
- [ ] Authentication & authorization
- [ ] Pagination for large datasets
- [ ] Caching layer
- [ ] Database migrations
- [ ] Unit and integration tests

## 📄 License

ISC License - see package.json for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For issues and questions, please check the GitHub issues or create a new one.

---

**Note**: This is an MVP implementation focused on local-first architecture. Production deployments would require additional security, validation, and architectural improvements.