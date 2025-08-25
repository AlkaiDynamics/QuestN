"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const nodes_1 = __importDefault(require("./routes/nodes"));
const edges_1 = __importDefault(require("./routes/edges"));
const context_1 = __importDefault(require("./routes/context"));
const setupDb_1 = __importDefault(require("./db/setupDb"));
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3002;
// Middleware
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// Initialize SQLite database
(0, setupDb_1.default)();
// Routes
app.use('/nodes', nodes_1.default);
app.use('/edges', edges_1.default);
app.use('/context', context_1.default);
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
app.use((err, req, res, next) => {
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
exports.default = app;
//# sourceMappingURL=server.js.map