/**
 * Mock Backend Server (Node.js)
 * Used when Python is not available for demos
 */
const http = require('http');

const sessions = new Map();

// Simple router
const routes = {
  'GET /health': () => ({ status: 'healthy' }),

  'POST /api/generate': async (body) => {
    const sessionId = `session_${Date.now()}`;
    const mockCode = generateMockBotCode(body.prompt);

    sessions.set(sessionId, {
      session_id: sessionId,
      status: 'awaiting_token',
      prompt: body.prompt,
      generated_code: mockCode,
      bot_name: body.bot_name || `bot_${sessionId.slice(-8)}`,
    });

    return sessions.get(sessionId);
  },

  'POST /api/deploy': async (body) => {
    const session = sessions.get(body.session_id);
    if (!session) {
      throw { status: 404, message: 'Session not found' };
    }

    session.status = 'deploying';

    // Simulate deployment delay
    setTimeout(() => {
      session.status = 'running';
      session.container_id = `container_${Date.now().toString(16)}`;
    }, 3000);

    return { session_id: body.session_id, status: 'deploying' };
  },

  'POST /api/stop/': async (_, sessionId) => {
    const session = sessions.get(sessionId);
    if (session) {
      session.status = 'stopped';
    }
    return { status: 'stopped' };
  },

  'GET /api/session/': async (_, sessionId) => {
    const session = sessions.get(sessionId);
    if (!session) {
      throw { status: 404, message: 'Session not found' };
    }
    return session;
  },

  'GET /api/logs/': async (_, sessionId) => {
    return { logs: `[${new Date().toISOString()}] Bot started\n[${new Date().toISOString()}] Listening for messages...\n[${new Date().toISOString()}] Received /start command` };
  },

  'GET /api/bots': async () => {
    return { bots: Array.from(sessions.values()) };
  },
};

function generateMockBotCode(prompt) {
  return `"""
Telegram Bot - Generated from prompt:
${prompt}
"""
import os
import logging
from telegram import Update
from telegram.ext import Application, CommandHandler, MessageHandler, filters, ContextTypes

logging.basicConfig(
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    level=logging.INFO
)
logger = logging.getLogger(__name__)

BOT_TOKEN = os.getenv('TELEGRAM_BOT_TOKEN')

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    """Handle /start command"""
    await update.message.reply_text(
        "Hello! I'm your custom bot.\\n"
        "Based on: ${prompt.slice(0, 50)}...\\n\\n"
        "Use /help to see available commands."
    )

async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    """Handle /help command"""
    await update.message.reply_text(
        "Available commands:\\n"
        "/start - Start the bot\\n"
        "/help - Show this message"
    )

async def handle_message(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    """Handle incoming messages"""
    text = update.message.text
    # Custom logic based on prompt would go here
    await update.message.reply_text(f"Received: {text}")

def main() -> None:
    application = Application.builder().token(BOT_TOKEN).build()

    application.add_handler(CommandHandler("start", start))
    application.add_handler(CommandHandler("help", help_command))
    application.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, handle_message))

    logger.info("Starting bot...")
    application.run_polling()

if __name__ == '__main__':
    main()
`;
}

const server = http.createServer(async (req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host}`);
  let body = {};

  if (req.method === 'POST') {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    try {
      body = JSON.parse(Buffer.concat(chunks).toString());
    } catch {}
  }

  // Find matching route
  let handler = null;
  let param = null;

  for (const [route, fn] of Object.entries(routes)) {
    const [method, path] = route.split(' ');
    if (req.method === method) {
      if (path.endsWith('/') && url.pathname.startsWith(path)) {
        handler = fn;
        param = url.pathname.slice(path.length);
        break;
      } else if (url.pathname === path) {
        handler = fn;
        break;
      }
    }
  }

  if (handler) {
    try {
      const result = await handler(body, param);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(err.status || 500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ detail: err.message || 'Internal error' }));
    }
  } else {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ detail: 'Not found' }));
  }
});

const PORT = 8000;
server.listen(PORT, () => {
  console.log(`Mock backend running at http://localhost:${PORT}`);
  console.log('Note: This is a mock server for demo purposes');
});
