import express from 'express';
import cors from 'cors';
import nodesRoutes from './routes/nodes';
import edgesRoutes from './routes/edges';
import contextRoutes from './routes/context';
import setupDb from './db/setupDb';

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'https://your-frontend-domain.com'], // Whitelist specific origins
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Rate limiting
import rateLimit from 'express-rate-limit';
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Initialize SQLite database
setupDb();

// Routes
import { authMiddleware } from './middleware/authMiddleware';

// Routes with authentication for data manipulation
app.use('/nodes', nodesRoutes);
app.use('/edges', edgesRoutes);
app.use('/context', contextRoutes);

// Apply auth middleware to specific HTTP methods for data manipulation
app.use('/nodes', (req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    authMiddleware(req, res, next);
  } else {
    next();
  }
});

app.use('/edges', (req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    authMiddleware(req, res, next);
  } else {
    next();
  }
});

app.use('/context', (req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    authMiddleware(req, res, next);
  } else {
    next();
  }
});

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