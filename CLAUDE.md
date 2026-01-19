# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Telegram Bot Generator - a web application that uses Claude AI to generate custom Telegram bots from user prompts and deploys them in isolated Docker containers.

## Running the Application

**IMPORTANT: Always use Docker to run this application. Do not install packages or run services directly.**

**NOTE: Docker commands must be run on the host machine terminal, not through Claude Code (Docker is not available in the Claude Code environment).**

### Start the App
```bash
docker-compose up --build          # Start entire application
```
- Backend runs on: http://localhost:8001
- Frontend runs on: http://localhost:3001

### Start in Mock Mode (no Anthropic API key required)
```bash
MOCK_MODE=true docker-compose up --build
```

### Stop the App
```bash
docker-compose down                # Stop all services
```

### View Logs
```bash
docker-compose logs -f backend     # Backend logs
docker-compose logs -f frontend    # Frontend logs
```

## Architecture

### Request Flow
1. User submits bot description → Frontend (`App.tsx`)
2. `POST /api/generate` → `main.py` creates session, calls `claude_service.py`
3. Claude API generates Python bot code using `BOT_GENERATION_PROMPT`
4. User reviews code, provides Telegram token → `POST /api/deploy`
5. `bot_builder.py` creates bot files (bot.py, Dockerfile, requirements.txt, .env)
6. `docker_service.py` builds image and runs container on `telegram-bots-network`

### Backend Services (`backend/app/`)
- **main.py**: FastAPI endpoints, session management (in-memory `bot_sessions` dict)
- **claude_service.py**: Anthropic API integration, `generate_bot_code()` with code extraction
- **docker_service.py**: `DockerManager` class - builds images, runs/stops containers, fetches logs
- **bot_builder.py**: `BotBuilder` class - creates bot directory with all deployment files in `generated_bots/`

### Frontend Flow (`frontend/src/`)
- **App.tsx**: Main state machine with steps: `prompt` → `review` → `token` → `deploying` → `running`
- **services/api.ts**: Axios wrapper for all API endpoints
- Components: `PromptStep`, `CodeReview`, `TokenStep`, `StatusDisplay`

### Session States
`generating` → `awaiting_token` → `deploying` → `running` | `stopped` | `error`

## Environment Variables
- `ANTHROPIC_API_KEY`: Required for Claude API (not needed if `MOCK_MODE=true`)
- `CLAUDE_MODEL`: Defaults to `claude-sonnet-4-20250514`
- `MOCK_MODE`: Set to `true` to run without Anthropic API (returns sample bot code)
- `TELEGRAM_BOT_TOKEN`: Injected into each bot's container `.env`

## Key Files for Customization
- Bot generation prompt: `backend/app/claude_service.py` (`BOT_GENERATION_PROMPT`)
- Bot dependencies: `backend/app/bot_builder.py` (`_create_requirements()`)
- Bot Dockerfile template: `backend/app/bot_builder.py` (`_create_dockerfile()`)
