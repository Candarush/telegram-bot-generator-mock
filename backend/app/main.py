"""
FastAPI backend for Telegram Bot Generator
Connects to Claude API to generate bot code and manages Docker containers
"""
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import uuid
import asyncio

from .claude_service import generate_bot_code
from .docker_service import DockerManager
from .bot_builder import BotBuilder

app = FastAPI(title="Telegram Bot Generator", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage for bot sessions (use Redis/DB in production)
bot_sessions: dict = {}


class BotPromptRequest(BaseModel):
    prompt: str
    bot_name: Optional[str] = None


class BotTokenRequest(BaseModel):
    session_id: str
    telegram_token: str


class BotSession(BaseModel):
    session_id: str
    status: str
    prompt: str
    generated_code: Optional[str] = None
    container_id: Optional[str] = None
    error: Optional[str] = None


docker_manager = DockerManager()


@app.get("/health")
async def health_check():
    return {"status": "healthy"}


@app.post("/api/generate", response_model=BotSession)
async def generate_bot(request: BotPromptRequest):
    """
    Step 1: Generate bot code from user prompt using Claude
    """
    session_id = str(uuid.uuid4())

    bot_sessions[session_id] = {
        "session_id": session_id,
        "status": "generating",
        "prompt": request.prompt,
        "bot_name": request.bot_name or f"bot_{session_id[:8]}",
    }

    try:
        result = await generate_bot_code(request.prompt)
        bot_sessions[session_id]["generated_code"] = result["code"]
        bot_sessions[session_id]["dependencies"] = result["dependencies"]
        bot_sessions[session_id]["status"] = "awaiting_token"

        return BotSession(
            session_id=session_id,
            status="awaiting_token",
            prompt=request.prompt,
            generated_code=result["code"],
        )
    except Exception as e:
        bot_sessions[session_id]["status"] = "error"
        bot_sessions[session_id]["error"] = str(e)
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/deploy")
async def deploy_bot(request: BotTokenRequest, background_tasks: BackgroundTasks):
    """
    Step 2: Deploy the generated bot with the provided Telegram token
    """
    session = bot_sessions.get(request.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    if session["status"] != "awaiting_token":
        raise HTTPException(status_code=400, detail=f"Invalid session status: {session['status']}")

    session["status"] = "deploying"

    # Build and deploy in background
    background_tasks.add_task(
        _deploy_bot_task,
        request.session_id,
        session["generated_code"],
        request.telegram_token,
        session["bot_name"],
        session.get("dependencies", []),
    )

    return {"session_id": request.session_id, "status": "deploying"}


async def _deploy_bot_task(
    session_id: str, code: str, token: str, bot_name: str, dependencies: list[str]
):
    """Background task to build and deploy the bot"""
    try:
        builder = BotBuilder(bot_name)
        bot_path = builder.create_bot_files(code, token, dependencies)

        container_id = await docker_manager.build_and_run(bot_name, bot_path)

        bot_sessions[session_id]["container_id"] = container_id
        bot_sessions[session_id]["status"] = "running"
    except Exception as e:
        bot_sessions[session_id]["status"] = "error"
        bot_sessions[session_id]["error"] = str(e)


@app.get("/api/session/{session_id}", response_model=BotSession)
async def get_session(session_id: str):
    """Get the current status of a bot session"""
    session = bot_sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    return BotSession(**session)


@app.post("/api/stop/{session_id}")
async def stop_bot(session_id: str):
    """Stop a running bot container"""
    session = bot_sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    if session.get("container_id"):
        await docker_manager.stop_container(session["container_id"])
        session["status"] = "stopped"

    return {"status": "stopped"}


@app.get("/api/logs/{session_id}")
async def get_bot_logs(session_id: str):
    """Get logs from a running bot container"""
    session = bot_sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    if not session.get("container_id"):
        raise HTTPException(status_code=400, detail="No container running")

    logs = await docker_manager.get_logs(session["container_id"])
    return {"logs": logs}


@app.get("/api/bots")
async def list_bots():
    """List all bot sessions"""
    return {"bots": list(bot_sessions.values())}
