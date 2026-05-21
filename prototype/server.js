import express from 'express';
import { createServer as createViteServer } from 'vite';
import { fileURLToPath } from 'url';
import path from 'path';

const app = express();
const port = process.env.PORT || 5173;

// Middleware
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// CORS headers for API routes
app.use('/api', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  next();
});

// Rate limiting (simple in-memory implementation)
const rateLimiter = new Map();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 30;

function checkRateLimit(identifier) {
  const now = Date.now();
  const userRequests = rateLimiter.get(identifier) || [];

  // Remove old requests outside the window
  const validRequests = userRequests.filter(time => now - time < RATE_LIMIT_WINDOW);

  if (validRequests.length >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }

  validRequests.push(now);
  rateLimiter.set(identifier, validRequests);
  return true;
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Chat endpoint (existing functionality)
app.post('/api/chat', async (req, res) => {
  const clientIp = req.ip || req.connection.remoteAddress;

  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      error: 'rate_limit_exceeded',
      message: '请求过于频繁，请稍后再试'
    });
  }

  const { messages, apiKey, model = 'deepseek-v4-flash' } = req.body || {};
  const key = apiKey || process.env.DEEPSEEK_API_KEY;

  if (!key) {
    return res.status(400).json({
      error: 'missing_api_key',
      message: '请提供 API Key'
    });
  }

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({
      error: 'invalid_messages',
      message: '请提供有效的对话消息'
    });
  }

  try {
    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.25,
        stream: false
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: 'api_error',
        message: data.message || 'API 请求失败',
        details: data
      });
    }

    return res.json(data);
  } catch (error) {
    console.error('Chat API error:', error);
    return res.status(500).json({
      error: 'request_failed',
      message: '网络请求失败，请稍后重试',
      details: error.message
    });
  }
});

// Lead form submission endpoint
app.post('/api/lead', async (req, res) => {
  const clientIp = req.ip || req.connection.remoteAddress;

  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      error: 'rate_limit_exceeded',
      message: '提交过于频繁，请稍后再试'
    });
  }

  const { name, company, contact, industry, needs } = req.body;

  // Basic validation
  if (!name || !company || !contact) {
    return res.status(400).json({
      error: 'validation_error',
      message: '请填写所有必填字段'
    });
  }

  // Phone number validation (basic)
  const phoneRegex = /^1[3-9]\d{9}$/;
  if (!phoneRegex.test(contact)) {
    return res.status(400).json({
      error: 'invalid_phone',
      message: '请输入有效的手机号码'
    });
  }

  try {
    // Here you would typically:
    // 1. Save to database
    // 2. Send email notification
    // 3. Send to CRM system

    // For demo purposes, just log the data
    console.log('[lead] New lead submitted:', {
      name,
      company,
      contact,
      industry,
      needs,
      timestamp: new Date().toISOString(),
      ip: clientIp
    });

    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 500));

    return res.json({
      success: true,
      message: '提交成功，我们会尽快联系您'
    });
  } catch (error) {
    console.error('Lead submission error:', error);
    return res.status(500).json({
      error: 'submission_failed',
      message: '提交失败，请稍后重试或直接联系我们'
    });
  }
});

// Create Vite server for development
const vite = await createViteServer({
  server: { middlewareMode: true },
  appType: 'spa',
  root: fileURLToPath(new URL('.', import.meta.url))
});

app.use(vite.middlewares);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    error: 'internal_error',
    message: '服务器内部错误'
  });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`工智原型已启动：http://localhost:${port}`);
  console.log(`- 开发模式: ${process.env.NODE_ENV || 'development'}`);
  console.log(`- API 端点: http://localhost:${port}/api`);
});
