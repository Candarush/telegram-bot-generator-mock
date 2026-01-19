"""
Bot Builder - Creates bot files and Dockerfile for deployment
"""
import os
from pathlib import Path

GENERATED_BOTS_DIR = Path(__file__).parent.parent / "generated_bots"


class BotBuilder:
    """Creates bot files and Docker configuration"""

    def __init__(self, bot_name: str):
        self.bot_name = bot_name
        self.bot_dir = GENERATED_BOTS_DIR / bot_name

    def create_bot_files(
        self, code: str, telegram_token: str, extra_dependencies: list[str] = None
    ) -> Path:
        """
        Create all necessary files for the bot
        Returns the path to the bot directory
        """
        self.bot_dir.mkdir(parents=True, exist_ok=True)

        self._create_bot_py(code)
        self._create_dockerfile()
        self._create_requirements(extra_dependencies or [])
        self._create_env_file(telegram_token)

        return self.bot_dir

    def _create_bot_py(self, code: str):
        """Create the main bot.py file"""
        bot_file = self.bot_dir / "bot.py"
        bot_file.write_text(code)

    def _create_dockerfile(self):
        """Create Dockerfile for the bot"""
        dockerfile_content = """FROM python:3.11-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy bot code
COPY bot.py .
COPY .env .

# Run the bot
CMD ["python", "bot.py"]
"""
        dockerfile = self.bot_dir / "Dockerfile"
        dockerfile.write_text(dockerfile_content)

    def _create_requirements(self, extra_dependencies: list[str]):
        """Create requirements.txt with base and extra dependencies"""
        base_requirements = [
            "python-telegram-bot==20.7",
            "python-dotenv==1.0.0",
            "httpx==0.25.2",
            "aiohttp==3.9.1",
        ]

        all_requirements = base_requirements + extra_dependencies
        requirements_content = "\n".join(all_requirements) + "\n"

        req_file = self.bot_dir / "requirements.txt"
        req_file.write_text(requirements_content)

    def _create_env_file(self, telegram_token: str):
        """Create .env file with the token"""
        env_content = f"TELEGRAM_BOT_TOKEN={telegram_token}\n"
        env_file = self.bot_dir / ".env"
        env_file.write_text(env_content)

    def cleanup(self):
        """Remove the bot directory"""
        import shutil
        if self.bot_dir.exists():
            shutil.rmtree(self.bot_dir)
