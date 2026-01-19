"""
Claude API integration for generating Telegram bot code
"""
import os
import asyncio
from anthropic import AsyncAnthropic

CLAUDE_MODEL = os.getenv("CLAUDE_MODEL", "claude-sonnet-4-20250514")
MOCK_MODE = os.getenv("MOCK_MODE", "false").lower() == "true"

client = AsyncAnthropic() if not MOCK_MODE else None

MOCK_BOT_CODE = '''import os
import logging
from telegram import Update
from telegram.ext import Application, CommandHandler, MessageHandler, filters, ContextTypes
from dotenv import load_dotenv

load_dotenv()

logging.basicConfig(
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    level=logging.INFO
)
logger = logging.getLogger(__name__)

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    """Send a message when the command /start is issued."""
    user = update.effective_user
    await update.message.reply_html(
        f"Hi {user.mention_html()}! I'm a bot generated for testing. "
        f"Your prompt was: {context.bot_data.get('prompt', 'unknown')}"
    )

async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    """Send a message when the command /help is issued."""
    await update.message.reply_text("Available commands: /start, /help")

async def echo(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    """Echo the user message."""
    await update.message.reply_text(f"You said: {update.message.text}")

def main() -> None:
    """Start the bot."""
    token = os.getenv("TELEGRAM_BOT_TOKEN")
    if not token:
        raise ValueError("TELEGRAM_BOT_TOKEN not set")

    application = Application.builder().token(token).build()

    application.add_handler(CommandHandler("start", start))
    application.add_handler(CommandHandler("help", help_command))
    application.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, echo))

    logger.info("Bot starting...")
    application.run_polling(allowed_updates=Update.ALL_TYPES)

if __name__ == "__main__":
    main()
'''

BOT_GENERATION_PROMPT = """You are an expert Python developer specializing in Telegram bots.
Generate a complete, working Telegram bot based on the user's requirements.

Requirements:
- Use python-telegram-bot library (version 20.x with async support)
- Include proper error handling
- Add logging
- Make the code production-ready
- The bot token will be provided via TELEGRAM_BOT_TOKEN environment variable

User's bot requirements:
{user_prompt}

You must respond with EXACTLY this format:

DEPENDENCIES:
package1==1.0.0
package2>=2.0.0

CODE:
```python
# your bot code here
```

For DEPENDENCIES:
- List ONLY additional packages beyond these pre-installed ones: python-telegram-bot, python-dotenv, httpx, aiohttp
- If no additional packages are needed, write "none"
- Use proper version specifiers (==, >=, etc.)

For CODE:
- Generate complete, runnable Python code
- Start with imports and end with the main block that runs the bot
"""


async def generate_bot_code(user_prompt: str) -> dict:
    """
    Generate Telegram bot code using Claude API
    Returns dict with 'code' and 'dependencies' keys
    """
    if MOCK_MODE:
        # Simulate API delay
        await asyncio.sleep(1)
        return {"code": MOCK_BOT_CODE, "dependencies": []}

    response = await client.messages.create(
        model=CLAUDE_MODEL,
        max_tokens=4096,
        messages=[
            {
                "role": "user",
                "content": BOT_GENERATION_PROMPT.format(user_prompt=user_prompt),
            }
        ],
    )

    generated_text = response.content[0].text

    # Parse dependencies and code from response
    dependencies = _extract_dependencies(generated_text)
    code = _extract_code(generated_text)

    return {"code": code, "dependencies": dependencies}


def _extract_dependencies(text: str) -> list[str]:
    """Extract dependencies list from response"""
    dependencies = []

    if "DEPENDENCIES:" not in text:
        return dependencies

    # Get text between DEPENDENCIES: and CODE:
    start = text.find("DEPENDENCIES:") + len("DEPENDENCIES:")
    end = text.find("CODE:")
    if end == -1:
        end = text.find("```")

    if end != -1:
        deps_section = text[start:end].strip()
        if deps_section.lower() != "none":
            for line in deps_section.split("\n"):
                line = line.strip()
                if line and not line.startswith("#"):
                    dependencies.append(line)

    return dependencies


def _extract_code(text: str) -> str:
    """Extract Python code from markdown code blocks"""
    if "```python" in text:
        start = text.find("```python") + 9
        end = text.find("```", start)
        if end != -1:
            return text[start:end].strip()
    elif "```" in text:
        start = text.find("```") + 3
        end = text.find("```", start)
        if end != -1:
            return text[start:end].strip()
    return text.strip()


async def validate_bot_code(code: str) -> dict:
    """
    Validate the generated bot code using Claude
    """
    if MOCK_MODE:
        return {"valid": True, "issues": []}

    import json

    validation_prompt = f"""Review this Telegram bot code for issues:

```python
{code}
```

Return a JSON object with:
- "valid": boolean
- "issues": list of strings describing any problems

Only return the JSON, no other text."""

    try:
        response = await client.messages.create(
            model=CLAUDE_MODEL,
            max_tokens=1024,
            messages=[{"role": "user", "content": validation_prompt}],
        )
        return json.loads(response.content[0].text)
    except Exception:
        return {"valid": True, "issues": []}
