#!/bin/bash
# Usage: ./loop.sh [options] [plan] [max_iterations]
# Examples:
#   ./loop.sh              # Build mode, unlimited iterations, verbose output
#   ./loop.sh 20           # Build mode, max 20 iterations
#   ./loop.sh plan         # Plan mode, unlimited iterations
#   ./loop.sh plan 5       # Plan mode, max 5 iterations
#   ./loop.sh -m           # Build mode, minimal output (loop + agent actions)
#   ./loop.sh -q           # Build mode, quiet output (loop info only)
#   ./loop.sh -m plan 10   # Plan mode, minimal output, max 10 iterations
#
# Verbosity levels:
#   (default)  Full agent output (verbose)
#   -m, --minimal  Show loop info + current agent action summary
#   -q, --quiet    Show loop info only (no agent output)

# Default verbosity: verbose (0=verbose, 1=minimal, 2=quiet)
VERBOSITY=0

# Parse options first
while [[ "$1" =~ ^- ]]; do
    case "$1" in
        -m|--minimal)
            VERBOSITY=1
            shift
            ;;
        -q|--quiet)
            VERBOSITY=2
            shift
            ;;
        -h|--help)
            echo "Usage: ./loop.sh [options] [plan] [max_iterations]"
            echo ""
            echo "Options:"
            echo "  -m, --minimal  Show loop info + agent action summary"
            echo "  -q, --quiet    Show loop info only"
            echo "  -h, --help     Show this help message"
            echo ""
            echo "Examples:"
            echo "  ./loop.sh              # Verbose build mode"
            echo "  ./loop.sh -m plan 5    # Minimal plan mode, max 5 iterations"
            echo "  ./loop.sh -q 10        # Quiet build mode, max 10 iterations"
            exit 0
            ;;
        *)
            echo "Unknown option: $1"
            exit 1
            ;;
    esac
done

# Parse remaining arguments (mode and max_iterations)
if [ "$1" = "plan" ]; then
    # Plan mode
    MODE="plan"
    PROMPT_FILE="PROMPT_plan.md"
    MAX_ITERATIONS=${2:-0}
elif [[ "$1" =~ ^[0-9]+$ ]]; then
    # Build mode with max iterations
    MODE="build"
    PROMPT_FILE="PROMPT_build.md"
    MAX_ITERATIONS=$1
else
    # Build mode, unlimited (no arguments or invalid input)
    MODE="build"
    PROMPT_FILE="PROMPT_build.md"
    MAX_ITERATIONS=0
fi

ITERATION=0
CURRENT_BRANCH=$(git branch --show-current)

# Verbosity level names
case $VERBOSITY in
    0) VERBOSITY_NAME="verbose" ;;
    1) VERBOSITY_NAME="minimal" ;;
    2) VERBOSITY_NAME="quiet" ;;
esac

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Mode:      $MODE"
echo "Prompt:    $PROMPT_FILE"
echo "Branch:    $CURRENT_BRANCH"
echo "Output:    $VERBOSITY_NAME"
[ $MAX_ITERATIONS -gt 0 ] && echo "Max:       $MAX_ITERATIONS iterations"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Filter function for minimal mode - extracts key actions from JSON stream
# Shows only: tool names being invoked
filter_minimal() {
    # Split concatenated JSON objects (add newline before each '{'), then extract tool names
    # The stream-json format outputs {"type":...}{"type":...} without newlines
    sed 's/}{/}\n{/g' | \
    grep -o '"type":"tool_use"[^}]*"name":"[^"]*"' | \
    sed 's/.*"name":"\([^"]*\)".*/  → \1/' | \
    uniq
}

# Filter function for quiet mode - shows nothing, just timing
filter_quiet() {
    cat > /dev/null
}

# Verify prompt file exists
if [ ! -f "$PROMPT_FILE" ]; then
    echo "Error: $PROMPT_FILE not found"
    exit 1
fi

# Determine Cursor agent command (try 'agent' first, fallback to 'cursor agent')
if command -v agent &> /dev/null; then
    AGENT_CMD="agent"
elif command -v cursor &> /dev/null; then
    AGENT_CMD="cursor agent"
else
    echo "Error: Cursor agent command not found. Please install Cursor CLI:"
    echo "  curl https://cursor.com/install -fsS | bash"
    exit 1
fi

while true; do
    ITERATION=$((ITERATION + 1))
    
    if [ $MAX_ITERATIONS -gt 0 ] && [ $ITERATION -gt $MAX_ITERATIONS ]; then
        echo ""
        echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
        echo "Reached max iterations: $MAX_ITERATIONS"
        echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
        break
    fi

    # Show loop header
    echo ""
    if [ $MAX_ITERATIONS -gt 0 ]; then
        LOOP_TEXT="LOOP $ITERATION/$MAX_ITERATIONS"
    else
        LOOP_TEXT="LOOP $ITERATION"
    fi
    BOX_WIDTH=41
    TEXT_LEN=${#LOOP_TEXT}
    PAD_LEFT=$(( (BOX_WIDTH - 2 - TEXT_LEN) / 2 ))
    PAD_RIGHT=$(( BOX_WIDTH - 2 - TEXT_LEN - PAD_LEFT ))
    echo "┌─────────────────────────────────────────┐"
    printf "│%*s%s%*s│\n" "$PAD_LEFT" "" "$LOOP_TEXT" "$PAD_RIGHT" ""
    echo "└─────────────────────────────────────────┘"

    # Run agent with selected prompt and verbosity filter
    # -p: Headless mode (non-interactive, reads from stdin)
    # --force: Auto-approve all tool calls (YOLO mode)
    # --model composer-1: Cursor's primary agent
    case $VERBOSITY in
        0)
            # Verbose: show full JSON stream output
            cat "$PROMPT_FILE" | $AGENT_CMD -p \
                --force \
                --model composer-1 \
                --output-format=stream-json
            ;;
        1)
            # Minimal: filter to show only tool calls
            START_TIME=$(date +%s)
            cat "$PROMPT_FILE" | $AGENT_CMD -p \
                --force \
                --model composer-1 \
                --output-format=stream-json 2>&1 | filter_minimal
            END_TIME=$(date +%s)
            DURATION=$((END_TIME - START_TIME))
            printf "  ── completed in %ds\n" "$DURATION"
            ;;
        2)
            # Quiet: suppress agent output entirely
            echo "  Running agent..."
            START_TIME=$(date +%s)
            cat "$PROMPT_FILE" | $AGENT_CMD -p \
                --force \
                --model composer-1 \
                --output-format=stream-json 2>&1 | filter_quiet
            END_TIME=$(date +%s)
            DURATION=$((END_TIME - START_TIME))
            echo "  ✓ Completed in ${DURATION}s"
            ;;
    esac

    # # Push changes after each iteration
    # # Use -u to set upstream (safe even if already set)
    # PUSH_OUTPUT=$(git push -u origin "$CURRENT_BRANCH" 2>&1)
    # PUSH_EXIT=$?
    # if [ $PUSH_EXIT -ne 0 ]; then
    #     # Check if it's just "nothing to push" (exit code 1) vs real error
    #     if echo "$PUSH_OUTPUT" | grep -q "Everything up-to-date\|nothing to commit"; then
    #         : # Silently ignore "nothing to push"
    #     else
    #         echo "Warning: Failed to push: $PUSH_OUTPUT"
    #     fi
    # fi
done

echo ""
echo "Loop finished after $((ITERATION - 1)) iterations"