"""
Docker management service for running generated Telegram bots
"""
import asyncio
import os
from pathlib import Path
from typing import Optional


class DockerManager:
    """Manages Docker containers for running Telegram bots"""

    def __init__(self):
        self.network_name = "telegram-bots-network"

    async def _run_command(self, cmd: str) -> tuple[int, str, str]:
        """Run a shell command asynchronously"""
        process = await asyncio.create_subprocess_shell(
            cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        stdout, stderr = await process.communicate()
        return process.returncode, stdout.decode(), stderr.decode()

    async def ensure_network(self):
        """Ensure the Docker network exists"""
        await self._run_command(
            f"docker network create {self.network_name} 2>/dev/null || true"
        )

    async def build_and_run(self, bot_name: str, bot_path: Path) -> str:
        """
        Build Docker image and run container for a bot
        Returns the container ID
        """
        await self.ensure_network()

        image_name = f"telegram-bot-{bot_name}".lower()
        container_name = f"bot-{bot_name}".lower()

        # Stop and remove existing container if exists
        await self._run_command(f"docker stop {container_name} 2>/dev/null || true")
        await self._run_command(f"docker rm {container_name} 2>/dev/null || true")

        # Build the image
        returncode, stdout, stderr = await self._run_command(
            f"docker build -t {image_name} {bot_path}"
        )
        if returncode != 0:
            raise Exception(f"Docker build failed: {stderr}")

        # Run the container
        returncode, stdout, stderr = await self._run_command(
            f"docker run -d --name {container_name} "
            f"--network {self.network_name} "
            f"--restart unless-stopped "
            f"{image_name}"
        )
        if returncode != 0:
            raise Exception(f"Docker run failed: {stderr}")

        container_id = stdout.strip()
        return container_id

    async def stop_container(self, container_id: str):
        """Stop a running container"""
        await self._run_command(f"docker stop {container_id}")

    async def remove_container(self, container_id: str):
        """Remove a container"""
        await self._run_command(f"docker rm -f {container_id}")

    async def get_logs(self, container_id: str, tail: int = 100) -> str:
        """Get logs from a container"""
        returncode, stdout, stderr = await self._run_command(
            f"docker logs --tail {tail} {container_id}"
        )
        return stdout + stderr

    async def get_container_status(self, container_id: str) -> Optional[str]:
        """Get the status of a container"""
        returncode, stdout, stderr = await self._run_command(
            f"docker inspect -f '{{{{.State.Status}}}}' {container_id}"
        )
        if returncode == 0:
            return stdout.strip()
        return None

    async def list_bot_containers(self) -> list[dict]:
        """List all bot containers"""
        returncode, stdout, stderr = await self._run_command(
            "docker ps -a --filter 'name=bot-' --format '{{.ID}}|{{.Names}}|{{.Status}}'"
        )
        containers = []
        if returncode == 0 and stdout:
            for line in stdout.strip().split("\n"):
                if line:
                    parts = line.split("|")
                    if len(parts) == 3:
                        containers.append({
                            "id": parts[0],
                            "name": parts[1],
                            "status": parts[2],
                        })
        return containers

    async def cleanup_old_containers(self, max_age_hours: int = 24):
        """Remove containers older than specified hours"""
        # This is a simplified cleanup - in production, track creation times
        containers = await self.list_bot_containers()
        for container in containers:
            if "Exited" in container["status"]:
                await self.remove_container(container["id"])
