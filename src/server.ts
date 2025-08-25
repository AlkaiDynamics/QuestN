import express from 'express';
import cors from 'cors';
import nodesRoutes from './routes/nodes';
import edgesRoutes from './routes/edges';
import contextRoutes from './routes/context';
import setupDb from './db/setupDb';

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize SQLite database
setupDb();

// Routes
app.use('/nodes', nodesRoutes);
app.use('/edges', edgesRoutes);
app.use('/context', contextRoutes);

// Simple health check route
app.get('/', (req, res) => {
  res.json({ 
    message: 'QuestN MVP Backend is running!',
    version: '1.0.0',
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    message: 'Route not found',
    path: req.originalUrl,
    method: req.method
  });
});

// Global error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ 
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

app.listen(PORT, () => {
  console.log(`🚀 QuestN Server is running on http://localhost:${PORT}`);
  console.log(`📊 Health check available at http://localhost:${PORT}/`);
  console.log(`🗂️  Nodes API available at http://localhost:${PORT}/nodes`);
  console.log(`🔗 Edges API available at http://localhost:${PORT}/edges`);
  console.log(`🧠 Context API available at http://localhost:${PORT}/context`);
});

export default app;