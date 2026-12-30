const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const mpesa = require('./services/mpesa');
const sms = require('./services/sms');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

function scoreRiskFallback(features = {}) {
  const tf = Number(features.transaction_frequency) || 0;
  const rr = Number(features.repayment_rate) || 0;
  const ic = Number(features.income_consistency) || 0;
  const score = Math.round(tf * 0.3 + rr * 0.5 + ic * 0.2);
  if (score > 75) return { approved: true, interest: 5.0, score };
  if (score > 50) return { approved: true, interest: 10.0, score };
  return { approved: false, score };
}

function runRiskModel(input) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (val) => {
      if (!settled) {
        settled = true;
        resolve(val);
      }
    };
    try {
      const py = spawn('python3', ['ai/risk_model.py']);
      let out = '';
      py.on('error', () => done(scoreRiskFallback(input.features)));
      py.stdin.on('error', () => {});
      py.stdin.write(JSON.stringify(input));
      py.stdin.end();
      py.stdout.on('data', (d) => (out += d.toString()));
      py.on('close', () => {
        try {
          done(JSON.parse(out));
        } catch {
          done(scoreRiskFallback(input.features));
        }
      });
    } catch {
      done(scoreRiskFallback(input.features));
    }
  });
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Hauzral Multi-Chama Platform API',
    mpesaConfigured: Boolean(process.env.SAFARICOM_CONSUMER_KEY && process.env.SAFARICOM_CONSUMER_SECRET),
    smsConfigured: Boolean(process.env.TWILIO_SID && process.env.TWILIO_AUTH_TOKEN),
  });
});

// AI Risk Scoring endpoint (reuses Python model when available, deterministic formula otherwise)
app.post('/api/chama/loans/score', async (req, res) => {
  try {
    const decision = await runRiskModel({
      userId: req.body?.memberId || 'applicant',
      amount: Number(req.body?.amount) || 0,
      features: req.body?.features || {},
    });
    res.json({ decision });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Real Safaricom Daraja STK Push proxy (never exposes server credentials to client)
app.post('/api/mpesa/stk', async (req, res) => {
  const { phone, amount, accountReference, description } = req.body;
  if (!phone || !amount) return res.status(400).json({ error: 'Phone and amount are required.' });
  if (!process.env.SAFARICOM_CONSUMER_KEY || !process.env.SAFARICOM_CONSUMER_SECRET) {
    return res.status(503).json({
      error: 'M-PESA Daraja credentials are not configured on the server. Record the M-PESA receipt reference manually until credentials are added.',
    });
  }
  try {
    const result = await mpesa.stkPush({ phone, amount, accountReference, description });
    res.json({ result });
  } catch (err) {
    res.status(500).json({ error: err.message || 'M-PESA request failed' });
  }
});

// Real Safaricom Daraja callback receiver
app.post('/api/mpesa/callback', (req, res) => {
  console.log('M-PESA callback received:', JSON.stringify(req.body).slice(0, 500));
  res.status(200).json({ Received: true });
});

// Real SMS dispatch proxy (Twilio when configured)
app.post('/api/alerts/sms', async (req, res) => {
  const { to, message } = req.body;
  if (!to || !message) return res.status(400).json({ error: 'Recipient and message are required.' });
  if (!process.env.TWILIO_SID || !process.env.TWILIO_AUTH_TOKEN) {
    return res.status(503).json({
      error: 'SMS provider (Twilio) credentials are not configured on the server.',
    });
  }
  try {
    const result = await sms.sendSms(to, message);
    res.json({ ok: true, result });
  } catch (err) {
    res.status(500).json({ error: err.message || 'SMS send failed' });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const distPath = path.join(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(distPath, 'index.html'));

  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hauzral server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
