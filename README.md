# Telegram Bot Generator

A web application that uses Claude AI to generate custom Telegram bots based on user prompts, then deploys them in Docker containers.

## Features

- **AI-Powered Bot Generation**: Describe what you want your bot to do, and Claude generates the code
- **Code Review**: Review and approve the generated code before deployment
- **One-Click Deployment**: Enter your Telegram BotFather token and deploy instantly
- **Docker Isolation**: Each bot runs in its own Docker container
- **Live Logs**: Monitor your bot's activity in real-time

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   React UI      │────▶│  FastAPI        │────▶│  Claude API     │
│   (Frontend)    │     │  (Backend)      │     │  (Code Gen)     │
└─────────────────┘     └────────┬────────┘     └─────────────────┘
                                 │
                                 ▼
                        ┌─────────────────┐
                        │  Docker         │
                        │  (Bot Containers)│
                        └─────────────────┘
```

## Prerequisites

- Docker and Docker Compose
- Anthropic API Key (optional if using mock mode)
- Telegram Bot Token (from @BotFather)

## Quick Start

1. **Clone and configure**:
   ```bash
   cd telegram-bot-generator
   cp .env.example .env
   # Edit .env and add your ANTHROPIC_API_KEY
   ```

2. **Start the application**:
   ```bash
   docker-compose up --build
   ```

   Or start in **mock mode** (no Anthropic API key required):
   ```bash
   MOCK_MODE=true docker-compose up --build
   ```

3. **Open the UI**:
   - Navigate to http://localhost:3000
   - Describe your bot
   - Review the generated code
   - Enter your Telegram token
   - Deploy!

## Development Setup

### Backend (FastAPI)

```bash
cd backend
python -m venv venv
source venv/bin/activate  # or `venv\Scripts\activate` on Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/generate` | Generate bot code from prompt |
| POST | `/api/deploy` | Deploy bot with Telegram token |
| GET | `/api/session/{id}` | Get session status |
| POST | `/api/stop/{id}` | Stop a running bot |
| GET | `/api/logs/{id}` | Get bot container logs |
| GET | `/api/bots` | List all bot sessions |

## Project Structure

```
telegram-bot-generator/
├── backend/
│   ├── app/
│   │   ├── main.py           # FastAPI application
│   │   ├── claude_service.py # Claude API integration
│   │   ├── docker_service.py # Docker management
│   │   └── bot_builder.py    # Bot file generation
│   ├── generated_bots/       # Generated bot files
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/       # React components
│   │   ├── services/         # API service
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── Dockerfile
│   └── package.json
├── docker/
│   └── bot_template/         # Bot Docker template
├── docker-compose.yml
└── README.md
```

## How It Works

1. **User Input**: User describes the desired bot functionality
2. **Code Generation**: Backend sends prompt to Claude API with bot-specific instructions
3. **Review**: Generated Python code is displayed for user approval
4. **Token Input**: User provides their Telegram BotFather token
5. **Deployment**: Backend creates bot files, builds Docker image, and starts container
6. **Monitoring**: User can view logs and stop the bot from the UI

## Security Notes

- Telegram tokens are stored only in the bot's `.env` file within its Docker container
- Each bot runs in an isolated Docker container
- The backend requires access to Docker socket for container management
- Never commit `.env` files with real API keys

## Customization

### Modify the Bot Generation Prompt

Edit `backend/app/claude_service.py` to customize how bots are generated:

```python
BOT_GENERATION_PROMPT = """Your custom prompt here..."""
```

### Add New Bot Dependencies

Edit `backend/app/bot_builder.py` to add packages to `requirements.txt`:

```python
def _create_requirements(self):
    requirements = """
python-telegram-bot==20.7
your-package==1.0.0
"""
```

## License

MIT
