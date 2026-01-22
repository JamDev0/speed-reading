#!/bin/bash
# Usage: ./loop.sh [plan] [max_iterations] [-q|--quiet] [-m|--minimal]
# Examples:
#   ./loop.sh              # Build mode, unlimited iterations (verbose)
#   ./loop.sh 20           # Build mode, max 20 iterations (verbose)
#   ./loop.sh plan         # Plan mode, unlimited iterations (verbose)
#   ./loop.sh plan 5       # Plan mode, max 5 iterations (verbose)
#   ./loop.sh -q           # Build mode, quiet logging (minimal output)
#   ./loop.sh plan 10 -q   # Plan mode, max 10 iterations, quiet logging
#   ./loop.sh -m           # Build mode, minimal mode (shows prompt & changes)
#   ./loop.sh plan 5 -m    # Plan mode, max 5 iterations, minimal mode

# Color codes for better readability
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
MAGENTA='\033[0;35m'
NC='\033[0m' # No Color
BOLD='\033[1m'

# Default to verbose mode
QUIET_MODE=0
MINIMAL_MODE=0

# Parse arguments for mode flags
ARGS=()
for arg in "$@"; do
    if [ "$arg" = "-q" ] || [ "$arg" = "--quiet" ]; then
        QUIET_MODE=1
    elif [ "$arg" = "-m" ] || [ "$arg" = "--minimal" ]; then
        MINIMAL_MODE=1
    else
        ARGS+=("$arg")
    fi
done

# Minimal mode overrides quiet mode
[ $MINIMAL_MODE -eq 1 ] && QUIET_MODE=0

# Logging functions (conditional based on mode)
log_info() {
    [ $QUIET_MODE -eq 0 ] && echo -e "${CYAN}[$(date +'%H:%M:%S')]${NC} ${BOLD}INFO:${NC} $1"
}

log_success() {
    if [ $QUIET_MODE -eq 1 ]; then
        echo -e "${GREEN}✓${NC} $1"
    elif [ $MINIMAL_MODE -eq 1 ]; then
        echo -e "${GREEN}✓${NC} $1"
    else
        echo -e "${GREEN}[$(date +'%H:%M:%S')]${NC} ${BOLD}✓${NC} $1"
    fi
}

log_error() {
    # Always show errors
    if [ $QUIET_MODE -eq 1 ] || [ $MINIMAL_MODE -eq 1 ]; then
        echo -e "${RED}✗${NC} $1" >&2
    else
        echo -e "${RED}[$(date +'%H:%M:%S')]${NC} ${BOLD}✗ ERROR:${NC} $1" >&2
    fi
}

log_warning() {
    [ $QUIET_MODE -eq 0 ] && echo -e "${YELLOW}[$(date +'%H:%M:%S')]${NC} ${BOLD}⚠ WARNING:${NC} $1"
}

log_iteration() {
    if [ $QUIET_MODE -eq 1 ]; then
        echo -e "${MAGENTA}▶ Iteration $ITERATION${NC}"
    elif [ $MINIMAL_MODE -eq 1 ]; then
        echo -e "\n${MAGENTA}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
        echo -e "${BOLD}${MAGENTA}  ITERATION $ITERATION${NC} ${CYAN}[$(date +'%H:%M:%S')]${NC}"
        echo -e "${MAGENTA}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
    else
        echo -e "\n${MAGENTA}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
        echo -e "${BOLD}${MAGENTA}  ITERATION $ITERATION${NC} ${CYAN}[$(date +'%Y-%m-%d %H:%M:%S')]${NC}"
        echo -e "${MAGENTA}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
    fi
}

# Show prompt information (for minimal mode)
show_prompt_info() {
    if [ $MINIMAL_MODE -eq 1 ] && [ -f "$PROMPT_FILE" ]; then
        echo -e "${CYAN}${BOLD}Prompt:${NC} ${BOLD}$PROMPT_FILE${NC}"
        # Show first few lines of prompt as summary
        FIRST_LINE=$(head -n 1 "$PROMPT_FILE" 2>/dev/null | sed 's/^#* *//' | head -c 80)
        if [ -n "$FIRST_LINE" ]; then
            echo -e "${CYAN}  →${NC} $FIRST_LINE"
        fi
        echo ""
    fi
}

# Show changes made (for minimal mode)
show_changes() {
    if [ $MINIMAL_MODE -eq 1 ]; then
        # Check if git is available and we're in a git repo
        if command -v git &> /dev/null && git rev-parse --git-dir &> /dev/null; then
            # Get changed files (tracked)
            CHANGED_FILES=$(git diff --name-status HEAD 2>/dev/null)
            # Get untracked files
            UNTRACKED_FILES=$(git ls-files --others --exclude-standard 2>/dev/null)
            
            if [ -n "$CHANGED_FILES" ] || [ -n "$UNTRACKED_FILES" ]; then
                echo -e "${GREEN}${BOLD}Changes:${NC}"
                
                # Show modified/deleted/added files (limit to 15 most recent)
                if [ -n "$CHANGED_FILES" ]; then
                    echo "$CHANGED_FILES" | head -15 | while IFS= read -r line; do
                        if [ -n "$line" ]; then
                            STATUS=$(echo "$line" | cut -c1)
                            FILE=$(echo "$line" | cut -c2- | sed 's/^[[:space:]]*//' | cut -d$'\t' -f1)
                            case "$STATUS" in
                                M) echo -e "  ${YELLOW}M${NC} $FILE" ;;
                                A) echo -e "  ${GREEN}A${NC} $FILE" ;;
                                D) echo -e "  ${RED}D${NC} $FILE" ;;
                                R*) 
                                    OLD_FILE=$(echo "$line" | cut -c2- | cut -d$'\t' -f2)
                                    NEW_FILE=$(echo "$line" | cut -c2- | cut -d$'\t' -f3)
                                    echo -e "  ${CYAN}R${NC} $OLD_FILE → $NEW_FILE" ;;
                                *) echo -e "  ${CYAN}?${NC} $FILE" ;;
                            esac
                        fi
                    done
                    REMAINING=$(echo "$CHANGED_FILES" | wc -l)
                    if [ "$REMAINING" -gt 15 ]; then
                        echo -e "  ${CYAN}... and $((REMAINING - 15)) more files${NC}"
                    fi
                fi
                
                # Show untracked files (limit to 10)
                if [ -n "$UNTRACKED_FILES" ]; then
                    UNTRACKED_COUNT=$(echo "$UNTRACKED_FILES" | wc -l)
                    echo "$UNTRACKED_FILES" | head -10 | while IFS= read -r file; do
                        if [ -n "$file" ]; then
                            echo -e "  ${BLUE}?${NC} $file (untracked)"
                        fi
                    done
                    if [ "$UNTRACKED_COUNT" -gt 10 ]; then
                        echo -e "  ${CYAN}... and $((UNTRACKED_COUNT - 10)) more untracked files${NC}"
                    fi
                fi
                
                # Show summary stats
                STATS=$(git diff --shortstat HEAD 2>/dev/null)
                if [ -n "$STATS" ]; then
                    echo -e "  ${CYAN}${STATS}${NC}"
                fi
                echo ""
            else
                echo -e "${CYAN}No changes detected${NC}\n"
            fi
        else
            echo -e "${CYAN}Git not available or not in a git repository${NC}\n"
        fi
    fi
}

# Parse remaining arguments
if [ "${ARGS[0]}" = "plan" ]; then
    # Plan mode
    MODE="plan"
    PROMPT_FILE="PROMPT_plan.md"
    MAX_ITERATIONS=${ARGS[1]:-0}
elif [[ "${ARGS[0]}" =~ ^[0-9]+$ ]]; then
    # Build mode with max iterations
    MODE="build"
    PROMPT_FILE="PROMPT_build.md"
    MAX_ITERATIONS=${ARGS[0]}
else
    # Build mode, unlimited (no arguments or invalid input)
    MODE="build"
    PROMPT_FILE="PROMPT_build.md"
    MAX_ITERATIONS=0
fi

ITERATION=0
CURRENT_BRANCH=$(git branch --show-current 2>/dev/null || echo "unknown")

if [ $QUIET_MODE -eq 0 ]; then
    echo -e "${BOLD}${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${BOLD}${BLUE}  CURSOR AGENT LOOP${NC} ${CYAN}[$(date +'%Y-%m-%d %H:%M:%S')]${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    log_info "Mode:   ${BOLD}$MODE${NC}"
    log_info "Prompt: ${BOLD}$PROMPT_FILE${NC}"
    log_info "Branch: ${BOLD}$CURRENT_BRANCH${NC}"
    [ $MAX_ITERATIONS -gt 0 ] && log_info "Max:    ${BOLD}$MAX_ITERATIONS${NC} iterations"
    [ $MINIMAL_MODE -eq 1 ] && log_info "Logging: ${BOLD}Minimal${NC} (prompt & changes)"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
fi

# Verify prompt file exists
if [ ! -f "$PROMPT_FILE" ]; then
    log_error "$PROMPT_FILE not found"
    exit 1
fi

# Determine Cursor agent command (try 'agent' first, fallback to 'cursor agent')
if command -v agent &> /dev/null; then
    AGENT_CMD="agent"
    [ $QUIET_MODE -eq 0 ] && log_success "Found agent command: ${BOLD}agent${NC}"
elif command -v cursor &> /dev/null; then
    AGENT_CMD="cursor agent"
    [ $QUIET_MODE -eq 0 ] && log_success "Found agent command: ${BOLD}cursor agent${NC}"
else
    log_error "Cursor agent command not found. Please install Cursor CLI:"
    echo -e "  ${CYAN}curl https://cursor.com/install -fsS | bash${NC}"
    exit 1
fi

while true; do
    if [ $MAX_ITERATIONS -gt 0 ] && [ $ITERATION -ge $MAX_ITERATIONS ]; then
        [ $QUIET_MODE -eq 0 ] && log_info "Reached max iterations: ${BOLD}$MAX_ITERATIONS${NC}"
        break
    fi

    ITERATION=$((ITERATION + 1))
    log_iteration

    # Capture git state before iteration (for minimal mode)
    if [ $MINIMAL_MODE -eq 1 ] && command -v git &> /dev/null && git rev-parse --git-dir &> /dev/null; then
        GIT_STATE_BEFORE=$(git diff --name-status HEAD 2>/dev/null)
    fi

    # Show prompt info in minimal mode
    show_prompt_info

    # Run agent iteration with selected prompt
    # -p: Headless mode (non-interactive, reads from stdin)
    # --force: Auto-approve all tool calls (YOLO mode)
    # --output-format=stream-json: Structured output for logging/monitoring (if supported)
    # Uses composer-1 agent by default (Cursor's primary agent)
    # Note: If flags are not supported, remove them and use: cat "$PROMPT_FILE" | $AGENT_CMD -p
    
    [ $QUIET_MODE -eq 0 ] && [ $MINIMAL_MODE -eq 0 ] && log_info "Starting agent execution..."
    START_TIME=$(date +%s)
    
    # Capture exit code
    set +e
    if [ $QUIET_MODE -eq 1 ] || [ $MINIMAL_MODE -eq 1 ]; then
        # In quiet/minimal mode, suppress agent output (still capture errors)
        cat "$PROMPT_FILE" | $AGENT_CMD -p \
            --force \
            --model composer-1 \
            --output-format=stream-json >/dev/null 2>&1
    else
        cat "$PROMPT_FILE" | $AGENT_CMD -p \
            --force \
            --model composer-1 \
            --output-format=stream-json 2>&1
    fi
    EXIT_CODE=$?
    set -e
    
    END_TIME=$(date +%s)
    DURATION=$((END_TIME - START_TIME))
    
    if [ $EXIT_CODE -eq 0 ]; then
        log_success "Iteration $ITERATION completed (${DURATION}s)"
    else
        log_error "Iteration $ITERATION failed (exit: $EXIT_CODE, ${DURATION}s)"
    fi
    
    # Show changes in minimal mode
    if [ $MINIMAL_MODE -eq 1 ]; then
        show_changes
    fi
    
    [ $QUIET_MODE -eq 0 ] && [ $MINIMAL_MODE -eq 0 ] && echo ""  # Extra blank line for readability
done

# Final summary
if [ $QUIET_MODE -eq 1 ]; then
    echo -e "${GREEN}✓ Completed: $ITERATION iterations${NC}"
elif [ $MINIMAL_MODE -eq 1 ]; then
    echo -e "\n${BOLD}${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    log_success "Loop completed. Total iterations: ${BOLD}$ITERATION${NC}"
    # Show final changes summary
    if command -v git &> /dev/null && git rev-parse --git-dir &> /dev/null; then
        STATS=$(git diff --shortstat HEAD 2>/dev/null)
        if [ -n "$STATS" ]; then
            echo -e "${CYAN}Final changes: ${STATS}${NC}"
        fi
    fi
    echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
else
    echo -e "\n${BOLD}${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    log_success "Loop completed. Total iterations: ${BOLD}$ITERATION${NC}"
    echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
fi