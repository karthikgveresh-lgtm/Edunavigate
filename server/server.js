import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import apiRouter from './routes.js';
import { getDb } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS for frontend flexibility
app.use(cors());

// Parse JSON request bodies
app.use(express.json());

// Serve static frontend files from 'public' directory
app.use(express.static(path.join(__dirname, '../public')));

// Register API Routes
app.use('/api', apiRouter);

// Initialize DB and startup server
async function startServer() {
  try {
    // Initialize DB tables
    await getDb();
    console.log("Database connected successfully.");

    app.listen(PORT, () => {
      console.log(`===============================================`);
      console.log(`EduNavigate Server running at http://localhost:${PORT}`);
      console.log(`Press Ctrl+C to stop.`);
      console.log(`===============================================`);
    });
  } catch (error) {
    console.error("Failed to start database or server:", error);
    process.exit(1);
  }
}

startServer();
