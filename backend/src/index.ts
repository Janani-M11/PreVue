import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { mockRouter } from './routes/mock.js';
import { recruiterRouter } from './routes/recruiter.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware — allow all localhost origins in development
app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (curl, Postman, etc.)
        if (!origin) return callback(null, true);
        // Allow any localhost origin in development
        if (origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1')) {
            return callback(null, true);
        }
        // In production, restrict to FRONTEND_URL
        const frontendUrl = process.env.FRONTEND_URL;
        if (frontendUrl && origin === frontendUrl) {
            return callback(null, true);
        }
        callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
}));
app.use(express.json({ limit: '50mb' }));

// Health check
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/mock', mockRouter);
app.use('/api/recruiter', recruiterRouter);

// Start server
app.listen(PORT, () => {
    console.log(`PreVue Backend API running on port ${PORT}`);
    console.log(`  SUPABASE_URL: ${process.env.SUPABASE_URL ? '✅ set' : '❌ MISSING'}`);
    console.log(`  SUPABASE_SERVICE_ROLE_KEY: ${process.env.SUPABASE_SERVICE_ROLE_KEY ? '✅ set' : '❌ MISSING'}`);
    console.log(`  OPENAI_API_KEY: ${process.env.OPENAI_API_KEY ? '✅ set' : '❌ MISSING'}`);
});
