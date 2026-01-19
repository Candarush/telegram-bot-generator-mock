#!/bin/bash
#
# Telegram Bot Generator - Application Launcher
#
# Usage:
#   ./run-app.sh [command]
#
# Commands:
#   start       Start the application (default)
#   stop        Stop all services
#   restart     Restart all services
#   logs        Show logs
#   build       Rebuild containers
#   status      Show container status
#
set -e

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Check prerequisites
check_prerequisites() {
    if ! command -v docker &> /dev/null; then
        echo -e "${RED}Error: Docker is not installed${NC}"
        exit 1
    fi

    if ! docker info > /dev/null 2>&1; then
        echo -e "${RED}Error: Docker is not running${NC}"
        exit 1
    fi

    if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
        echo -e "${RED}Error: Docker Compose is not installed${NC}"
        exit 1
    fi
}

# Determine docker-compose command
get_compose_cmd() {
    if docker compose version &> /dev/null; then
        echo "docker compose"
    else
        echo "docker-compose"
    fi
}

# Check for API key
check_api_key() {
    if [ -z "$ANTHROPIC_API_KEY" ]; then
        if [ -f .env ] && grep -q "ANTHROPIC_API_KEY" .env; then
            export $(grep "ANTHROPIC_API_KEY" .env | xargs)
        fi
    fi

    if [ -z "$ANTHROPIC_API_KEY" ]; then
        echo -e "${YELLOW}Warning: ANTHROPIC_API_KEY is not set${NC}"
        echo -e "Set it with: ${BLUE}export ANTHROPIC_API_KEY=your-key${NC}"
        echo -e "Or create a .env file with: ${BLUE}ANTHROPIC_API_KEY=your-key${NC}"
        echo ""
        read -p "Enter your Anthropic API key (or press Enter to skip): " api_key
        if [ -n "$api_key" ]; then
            export ANTHROPIC_API_KEY="$api_key"
            echo "ANTHROPIC_API_KEY=$api_key" > .env
            echo -e "${GREEN}API key saved to .env${NC}"
        fi
    fi
}

# Create telegram-bots-network if it doesn't exist
ensure_network() {
    if ! docker network ls --format '{{.Name}}' | grep -q "^telegram-bots-network$"; then
        echo -e "${GREEN}Creating telegram-bots-network...${NC}"
        docker network create telegram-bots-network
    fi
}

show_help() {
    cat << EOF
${GREEN}Telegram Bot Generator - Application Launcher${NC}

${YELLOW}USAGE:${NC}
    ./run-app.sh [COMMAND]

${YELLOW}COMMANDS:${NC}
    start       Start the application (default)
    stop        Stop all services
    restart     Restart all services
    logs        Show logs (follow mode)
    build       Rebuild and start containers
    status      Show container status
    clean       Stop and remove all containers, networks, volumes
    help        Show this help message

${YELLOW}ENVIRONMENT:${NC}
    ANTHROPIC_API_KEY    Required for Claude API access
    CLAUDE_MODEL         Model to use (default: claude-sonnet-4-20250514)

${YELLOW}EXAMPLES:${NC}
    ./run-app.sh                    # Start the app
    ./run-app.sh logs               # View logs
    ./run-app.sh stop               # Stop the app
    ANTHROPIC_API_KEY=sk-... ./run-app.sh   # Start with API key

${YELLOW}ACCESS:${NC}
    Frontend:  http://localhost:3000
    Backend:   http://localhost:8000
    API Docs:  http://localhost:8000/docs

EOF
}

start_app() {
    check_prerequisites
    check_api_key
    ensure_network

    local COMPOSE_CMD=$(get_compose_cmd)

    echo -e "${GREEN}Starting Telegram Bot Generator...${NC}"
    echo -e "Frontend: ${YELLOW}http://localhost:3001${NC}"
    echo -e "Backend:  ${YELLOW}http://localhost:8001${NC}"
    echo -e "API Docs: ${YELLOW}http://localhost:8001/docs${NC}"
    echo ""

    $COMPOSE_CMD up -d

    echo -e "\n${GREEN}Application started!${NC}"
    echo -e "Use ${YELLOW}./run-app.sh logs${NC} to view logs"
    echo -e "Use ${YELLOW}./run-app.sh stop${NC} to stop"
}

stop_app() {
    local COMPOSE_CMD=$(get_compose_cmd)
    echo -e "${YELLOW}Stopping services...${NC}"
    $COMPOSE_CMD down
    echo -e "${GREEN}Services stopped${NC}"
}

show_logs() {
    local COMPOSE_CMD=$(get_compose_cmd)
    $COMPOSE_CMD logs -f
}

build_app() {
    check_prerequisites
    check_api_key
    ensure_network

    local COMPOSE_CMD=$(get_compose_cmd)
    echo -e "${GREEN}Building and starting services...${NC}"
    $COMPOSE_CMD up --build -d
    echo -e "${GREEN}Build complete!${NC}"
}

show_status() {
    local COMPOSE_CMD=$(get_compose_cmd)
    echo -e "${GREEN}Service Status:${NC}"
    $COMPOSE_CMD ps
}

clean_app() {
    local COMPOSE_CMD=$(get_compose_cmd)
    echo -e "${YELLOW}Stopping and cleaning up...${NC}"
    $COMPOSE_CMD down -v --remove-orphans

    # Remove telegram-bots-network if empty
    if docker network ls --format '{{.Name}}' | grep -q "^telegram-bots-network$"; then
        docker network rm telegram-bots-network 2>/dev/null || true
    fi

    echo -e "${GREEN}Cleanup complete${NC}"
}

# Main
case "${1:-start}" in
    start)
        start_app
        ;;
    stop)
        stop_app
        ;;
    restart)
        stop_app
        start_app
        ;;
    logs)
        show_logs
        ;;
    build)
        build_app
        ;;
    status)
        show_status
        ;;
    clean)
        clean_app
        ;;
    help|--help|-h)
        show_help
        ;;
    *)
        echo -e "${RED}Unknown command: $1${NC}"
        show_help
        exit 1
        ;;
esac
