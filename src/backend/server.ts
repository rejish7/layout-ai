import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initializeDatabase } from '../database/init';
import { providerManager } from '../providers/manager';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize database
initializeDatabase();

// Routes

// GET /api/providers - List all providers
app.get('/api/providers', (req, res) => {
  const providers = providerManager.getAllProviders().map((p: any) => ({
    id: p.config.id,
    name: p.config.name,
    type: p.config.type,
    description: p.config.description,
    isLocal: p.config.isLocal,
    isConnected: !!p.credentials,
  }));
  res.json(providers);
});

// POST /api/providers/:id/authenticate - Authenticate provider
app.post('/api/providers/:id/authenticate', async (req, res) => {
  try {
    const { id } = req.params;
    const credentials = await providerManager.authenticateProvider(id, req.body);
    res.json({ success: true, credentials });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// GET /api/providers/:id/models - List models for provider
app.get('/api/providers/:id/models', async (req, res) => {
  try {
    const provider = providerManager.getProvider(req.params.id);
    if (!provider) {
      return res.status(404).json({ error: 'Provider not found' });
    }

    const models = await provider.listModels();
    res.json(models);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// POST /api/chat - Send message
app.post('/api/chat', async (req, res) => {
  try {
    const { providerId, model, messages } = req.body;

    const provider = providerManager.getProvider(providerId);
    if (!provider) {
      return res.status(404).json({ error: 'Provider not found' });
    }

    const response = await provider.sendMessage({
      model,
      messages,
    });

    res.json(response);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// GET /api/health - Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
