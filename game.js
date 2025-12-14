// Number Link Puzzle Game - Pure JavaScript Version

// Game Colors
const COLORS = [
    '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
    '#06b6d4', '#ec4899', '#14b8a6', '#f97316', '#6366f1'
];

// Game State
let gameState = {
    difficulty: 'easy',
    puzzle: null,
    grid: [],
    paths: {},
    activePath: null,
    isDrawing: false,
    history: [],
    historyIndex: -1,
    timer: 0,
    isRunning: false,
    isCompleted: false,
    hintsRemaining: 3,
    hintCells: [],
    showingHint: false,
    isSolutionShown: false,
    timerInterval: null
};

// Initialize game when page loads
window.addEventListener('DOMContentLoaded', function() {
    init();
});

function init() {
    loadNewPuzzle();
    setupEventListeners();
}

function setupEventListeners() {
    const grid = document.getElementById('grid');
    
    grid.addEventListener('mouseup', handleMouseUp);
    grid.addEventListener('mouseleave', handleMouseUp);
    grid.addEventListener('touchend', handleTouchEnd);
    grid.addEventListener('touchcancel', handleTouchEnd);
    grid.addEventListener('touchmove', handleTouchMove, { passive: false });
}

function setDifficulty(diff) {
    gameState.difficulty = diff;
    document.querySelectorAll('.difficulty-selector .btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    loadNewPuzzle();
}

function loadNewPuzzle() {
    const size = gameState.difficulty === 'easy' ? 5 : gameState.difficulty === 'medium' ? 6 : 7;
    const pairCount = gameState.difficulty === 'easy' ? 4 : gameState.difficulty === 'medium' ? 5 : 6;
    
    gameState.puzzle = generatePuzzle(size, pairCount);
    initializeGrid(gameState.puzzle);
    gameState.paths = {};
    gameState.history = [];
    gameState.historyIndex = -1;
    gameState.timer = 0;
    gameState.isRunning = false;
    gameState.isCompleted = false;
    gameState.hintsRemaining = 3;
    gameState.hintCells = [];
    gameState.showingHint = false;
    gameState.isSolutionShown = false;
    
    if (gameState.timerInterval) {
        clearInterval(gameState.timerInterval);
    }
    
    updateDisplay();
    renderGrid();
}

// Puzzle Generation
function generatePuzzle(size, pairCount) {
    for (let attempt = 0; attempt < 50; attempt++) {
        const puzzle = generateSolvablePuzzle(size, pairCount);
        if (puzzle) {
            return { id: Date.now(), size, pairs: puzzle };
        }
    }
    return generateFallbackPuzzle(size, pairCount);
}

function generateSolvablePuzzle(size, pairCount) {
    const grid = Array(size).fill(null).map(() => Array(size).fill(null));
    const pairs = [];
    
    for (let num = 1; num <= pairCount; num++) {
        const availableCells = [];
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                if (grid[r][c] === null) {
                    availableCells.push([r, c]);
                }
            }
        }
        
        if (availableCells.length < 2) return null;
        
        const startIdx = Math.floor(Math.random() * availableCells.length);
        const start = availableCells[startIdx];
        grid[start[0]][start[1]] = num;
        
        const path = [start];
        let current = start;
        const targetLength = Math.max(2, Math.floor((size * size - pairs.length * 2) / (pairCount - num + 1)));
        
        while (path.length < targetLength) {
            const neighbors = getEmptyNeighbors(grid, current[0], current[1], size);
            if (neighbors.length === 0) break;
            
            const next = neighbors[Math.floor(Math.random() * neighbors.length)];
            grid[next[0]][next[1]] = num;
            path.push(next);
            current = next;
        }
        
        if (path.length < 2) return null;
        
        pairs.push({
            number: num,
            start: path[0],
            end: path[path.length - 1]
        });
    }
    
    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            if (grid[r][c] === null) return null;
        }
    }
    
    return pairs;
}

function getEmptyNeighbors(grid, row, col, size) {
    const neighbors = [];
    const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    
    for (const [dr, dc] of directions) {
        const nr = row + dr;
        const nc = col + dc;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size && grid[nr][nc] === null) {
            neighbors.push([nr, nc]);
        }
    }
    
    return neighbors;
}

function generateFallbackPuzzle(size, pairCount) {
    const pairs = [];
    const corners = [[0, 0], [0, size - 1], [size - 1, 0], [size - 1, size - 1]];
    
    for (let i = 0; i < Math.min(pairCount, 2); i++) {
        pairs.push({
            number: i + 1,
            start: corners[i * 2],
            end: corners[i * 2 + 1]
        });
    }
    
    const mid = Math.floor(size / 2);
    for (let i = 2; i < pairCount; i++) {
        pairs.push({
            number: i + 1,
            start: [mid, 0],
            end: [mid, size - 1]
        });
    }
    
    return { id: Date.now(), size, pairs };
}

function initializeGrid(puzzle) {
    gameState.grid = Array(puzzle.size).fill(null).map(() => Array(puzzle.size).fill(null));
    
    puzzle.pairs.forEach(pair => {
        gameState.grid[pair.start[0]][pair.start[1]] = { number: pair.number, isEndpoint: true };
        gameState.grid[pair.end[0]][pair.end[1]] = { number: pair.number, isEndpoint: true };
    });
}

// Grid Rendering
function renderGrid() {
    const gridEl = document.getElementById('grid');
    const size = gameState.puzzle.size;
    
    gridEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
    gridEl.style.gridTemplateRows = `repeat(${size}, 1fr)`;
    gridEl.innerHTML = '';
    
    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.row = r;
            cell.dataset.col = c;
            
            const cellKey = getCellKey(r, c);
            const color = getCellColor(r, c);
            const isHint = gameState.hintCells.includes(cellKey);
            
            if (color) {
                cell.style.backgroundColor = color;
                cell.classList.add('filled');
            }
            
            if (isHint) {
                cell.classList.add('hint-highlight');
            }
            
            const gridCell = gameState.grid[r][c];
            if (gridCell && gridCell.isEndpoint) {
                cell.classList.add('endpoint');
                const numEl = document.createElement('div');
                numEl.className = 'endpoint-number';
                numEl.textContent = gridCell.number;
                numEl.style.backgroundColor = COLORS[gridCell.number - 1];
                cell.appendChild(numEl);
            } else if (isHint && !gridCell?.isEndpoint) {
                const dot = document.createElement('div');
                dot.className = 'hint-dot';
                cell.appendChild(dot);
            }
            
            cell.addEventListener('mousedown', () => handleMouseDown(r, c));
            cell.addEventListener('mouseenter', () => handleMouseEnter(r, c));
            cell.addEventListener('touchstart', (e) => handleTouchStart(e, r, c));
            
            gridEl.appendChild(cell);
        }
    }
}

function getCellKey(row, col) {
    return `${row},${col}`;
}

function parseCellKey(key) {
    return key.split(',').map(Number);
}

function getCellColor(row, col) {
    const cellKey = getCellKey(row, col);
    
    if (gameState.activePath && gameState.activePath.cells.includes(cellKey)) {
        return COLORS[gameState.activePath.number - 1];
    }
    
    for (const [number, cells] of Object.entries(gameState.paths)) {
        if (cells.includes(cellKey)) {
            return COLORS[number - 1];
        }
    }
    
    return null;
}

// User Interaction
function handleMouseDown(row, col) {
    handleCellInteraction(row, col, true);
}

function handleMouseEnter(row, col) {
    if (gameState.isDrawing) {
        handleCellInteraction(row, col, false);
    }
}

function handleMouseUp() {
    finishPath();
}

function handleTouchStart(e, row, col) {
    e.preventDefault();
    handleCellInteraction(row, col, true);
}

function handleTouchMove(e) {
    e.preventDefault();
    if (!gameState.isDrawing) return;
    
    const touch = e.touches[0];
    const element = document.elementFromPoint(touch.clientX, touch.clientY);
    
    if (element && element.dataset.row !== undefined) {
        const row = parseInt(element.dataset.row);
        const col = parseInt(element.dataset.col);
        handleCellInteraction(row, col, false);
    }
}

function handleTouchEnd(e) {
    e.preventDefault();
    finishPath();
}

function handleCellInteraction(row, col, isStart) {
    if (gameState.isCompleted || gameState.isSolutionShown) return;
    
    if (!gameState.isRunning) startTimer();
    
    const cellKey = getCellKey(row, col);
    const cell = gameState.grid[row][col];
    
    if (isStart) {
        if (cell && cell.isEndpoint) {
            const number = cell.number;
            delete gameState.paths[number];
            
            gameState.activePath = {
                number,
                cells: [cellKey],
                startCell: cellKey
            };
            gameState.isDrawing = true;
            renderGrid();
        }
    } else if (gameState.isDrawing && gameState.activePath) {
        const lastCell = gameState.activePath.cells[gameState.activePath.cells.length - 1];
        const cellIndexInPath = gameState.activePath.cells.indexOf(cellKey);
        
        if (cellIndexInPath !== -1 && cellIndexInPath < gameState.activePath.cells.length - 1) {
            gameState.activePath.cells = gameState.activePath.cells.slice(0, cellIndexInPath + 1);
            renderGrid();
            return;
        }
        
        if (isAdjacent(lastCell, cellKey) && !gameState.activePath.cells.includes(cellKey)) {
            if (canMoveTo(cellKey, gameState.activePath.number)) {
                gameState.activePath.cells.push(cellKey);
                
                if (cell && cell.isEndpoint && cell.number === gameState.activePath.number) {
                    gameState.paths[gameState.activePath.number] = gameState.activePath.cells;
                    saveToHistory();
                    gameState.activePath = null;
                    gameState.isDrawing = false;
                    checkCompletion();
                }
                
                renderGrid();
                updateDisplay();
            }
        }
    }
}

function finishPath() {
    if (gameState.activePath && gameState.activePath.cells.length > 1) {
        gameState.paths[gameState.activePath.number] = gameState.activePath.cells;
        saveToHistory();
    }
    gameState.isDrawing = false;
    gameState.activePath = null;
    renderGrid();
    updateDisplay();
}

function isAdjacent(cell1, cell2) {
    const [r1, c1] = parseCellKey(cell1);
    const [r2, c2] = parseCellKey(cell2);
    return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
}

function canMoveTo(cellKey, currentNumber) {
    const [row, col] = parseCellKey(cellKey);
    const cell = gameState.grid[row][col];
    
    for (const [pathNumber, pathCells] of Object.entries(gameState.paths)) {
        if (pathCells.includes(cellKey)) {
            return false;
        }
    }
    
    if (!cell) return true;
    if (cell.isEndpoint && cell.number === currentNumber) return true;
    
    return false;
}

// History Management
function saveToHistory() {
    gameState.history = gameState.history.slice(0, gameState.historyIndex + 1);
    gameState.history.push(JSON.parse(JSON.stringify(gameState.paths)));
    gameState.historyIndex = gameState.history.length - 1;
    updateDisplay();
}

function undo() {
    if (gameState.historyIndex > 0) {
        gameState.historyIndex--;
        gameState.paths = gameState.history[gameState.historyIndex];
        renderGrid();
        updateDisplay();
    }
}

function redo() {
    if (gameState.historyIndex < gameState.history.length - 1) {
        gameState.historyIndex++;
        gameState.paths = gameState.history[gameState.historyIndex];
        renderGrid();
        updateDisplay();
    }
}

function reset() {
    gameState.paths = {};
    gameState.history = [];
    gameState.historyIndex = -1;
    gameState.timer = 0;
    gameState.isRunning = false;
    gameState.isCompleted = false;
    gameState.hintsRemaining = 3;
    gameState.hintCells = [];
    gameState.showingHint = false;
    gameState.isSolutionShown = false;
    
    if (gameState.timerInterval) {
        clearInterval(gameState.timerInterval);
    }
    
    renderGrid();
    updateDisplay();
}

// Hint System
function getHint() {
    if (gameState.hintsRemaining <= 0 || gameState.isSolutionShown) {
        showHintMessage(gameState.hintsRemaining <= 0 ? 
            '⚠️ No more hints available for this puzzle!' : 
            '✨ Solution already displayed!');
        return;
    }
    
    const incompletePair = gameState.puzzle.pairs.find(pair => {
        const path = gameState.paths[pair.number];
        if (!path) return true;
        
        const startKey = getCellKey(pair.start[0], pair.start[1]);
        const endKey = getCellKey(pair.end[0], pair.end[1]);
        
        return !((path[0] === startKey && path[path.length - 1] === endKey) ||
                (path[0] === endKey && path[path.length - 1] === startKey));
    });
    
    if (!incompletePair) {
        showHintMessage('✨ All pairs connected! Fill remaining cells.');
        return;
    }
    
    const hintPath = findHintPath(incompletePair.start, incompletePair.end);
    gameState.hintCells = hintPath;
    gameState.hintsRemaining--;
    
    showHintMessage(`💡 Follow the highlighted path! (${gameState.hintsRemaining} hints remaining)`);
    renderGrid();
    
    setTimeout(() => {
        gameState.hintCells = [];
        gameState.showingHint = false;
        document.getElementById('hint-container').innerHTML = '';
        renderGrid();
    }, 4000);
}

function findHintPath(start, end) {
    const [startR, startC] = start;
    const [endR, endC] = end;
    const hintPath = [getCellKey(startR, startC)];
    
    let currentR = startR;
    let currentC = startC;
    let steps = 0;
    const maxSteps = 3;
    
    while (steps < maxSteps && (currentR !== endR || currentC !== endC)) {
        if (currentR < endR) currentR++;
        else if (currentR > endR) currentR--;
        else if (currentC < endC) currentC++;
        else if (currentC > endC) currentC--;
        
        const cellKey = getCellKey(currentR, currentC);
        const canUse = !Object.values(gameState.paths).some(path => 
            path.includes(cellKey) && !path.includes(getCellKey(startR, startC))
        );
        
        if (canUse) {
            hintPath.push(cellKey);
            steps++;
        } else {
            break;
        }
    }
    
    hintPath.push(getCellKey(endR, endC));
    return hintPath.slice(0, 4);
}

function showHintMessage(message) {
    const container = document.getElementById('hint-container');
    container.innerHTML = `<div class="hint-message">${message}</div>`;
    gameState.showingHint = true;
    
    setTimeout(() => {
        if (gameState.showingHint) {
            container.innerHTML = '';
            gameState.showingHint = false;
        }
    }, 3000);
}

// Solution System
function showSolution() {
    if (gameState.isSolutionShown) return;
    
    const solution = solvePuzzle(gameState.puzzle);
    
    if (solution) {
        gameState.paths = solution;
        saveToHistory();
        gameState.isSolutionShown = true;
        gameState.isRunning = false;
        
        if (gameState.timerInterval) {
            clearInterval(gameState.timerInterval);
        }
        
        showHintMessage('✨ Solution displayed! Try solving the next puzzle on your own.');
        renderGrid();
        updateDisplay();
    } else {
        alert('Unable to find a solution for this puzzle. Try generating a new puzzle.');
    }
}

function solvePuzzle(puzzle) {
    const size = puzzle.size;
    const grid = Array(size).fill(null).map(() => Array(size).fill(null));
    const solution = {};
    
    puzzle.pairs.forEach(pair => {
        grid[pair.start[0]][pair.start[1]] = { number: pair.number, isEndpoint: true };
        grid[pair.end[0]][pair.end[1]] = { number: pair.number, isEndpoint: true };
    });
    
    const sortedPairs = [...puzzle.pairs].sort((a, b) => {
        const distA = Math.abs(a.start[0] - a.end[0]) + Math.abs(a.start[1] - a.end[1]);
        const distB = Math.abs(b.start[0] - b.end[0]) + Math.abs(b.start[1] - b.end[1]);
        return distA - distB;
    });
    
    if (solveBacktrack(sortedPairs, 0, grid, solution, size, puzzle.pairs)) {
        return solution;
    }
    
    return null;
}

function solveBacktrack(pairs, pairIndex, grid, solution, size, originalPairs) {
    if (pairIndex >= pairs.length) {
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                if (grid[r][c] === null) return false;
            }
        }
        return true;
    }
    
    const pair = pairs[pairIndex];
    const paths = findAllPaths(pair.start, pair.end, grid, pair.number, size);
    
    for (const path of paths) {
        if (isPathValidForSolver(path, grid, pair.number)) {
            applyPathToGrid(path, grid, pair.number);
            
            const originalPair = originalPairs.find(p => 
                (p.start[0] === pair.start[0] && p.start[1] === pair.start[1] &&
                 p.end[0] === pair.end[0] && p.end[1] === pair.end[1]) ||
                (p.start[0] === pair.end[0] && p.start[1] === pair.end[1] &&
                 p.end[0] === pair.start[0] && p.end[1] === pair.start[1])
            );
            
            solution[originalPair.number] = path.map(([r, c]) => `${r},${c}`);
            
            if (solveBacktrack(pairs, pairIndex + 1, grid, solution, size, originalPairs)) {
                return true;
            }
            
            removePathFromGrid(path, grid, pair.number);
            delete solution[originalPair.number];
        }
    }
    
    return false;
}

function findAllPaths(start, end, grid, number, size) {
    const paths = [];
    const maxDepth = size * size;
    
    function dfs(current, target, path, depth) {
        if (paths.length >= 100 || depth > maxDepth) return;
        
        const [r, c] = current;
        
        if (r === target[0] && c === target[1]) {
            paths.push([...path, current]);
            if (paths.length >= 10) return;
            return;
        }
        
        if (path.some(([pr, pc]) => pr === r && pc === c)) return;
        
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        directions.sort((a, b) => {
            const distA = Math.abs(r + a[0] - target[0]) + Math.abs(c + a[1] - target[1]);
            const distB = Math.abs(r + b[0] - target[0]) + Math.abs(c + b[1] - target[1]);
            return distA - distB;
        });
        
        for (const [dr, dc] of directions) {
            const nr = r + dr;
            const nc = c + dc;
            
            if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
                const cell = grid[nr][nc];
                if (cell === null || (cell.isEndpoint && cell.number === number && nr === target[0] && nc === target[1])) {
                    dfs([nr, nc], target, [...path, current], depth + 1);
                }
            }
        }
    }
    
    dfs(start, end, [], 0);
    paths.sort((a, b) => a.length - b.length);
    return paths;
}

function isPathValidForSolver(path, grid, number) {
    for (let i = 1; i < path.length - 1; i++) {
        const [r, c] = path[i];
        const cell = grid[r][c];
        if (cell !== null && !(cell.isEndpoint && cell.number === number)) {
            return false;
        }
    }
    return true;
}

function applyPathToGrid(path, grid, number) {
    for (let i = 1; i < path.length - 1; i++) {
        const [r, c] = path[i];
        grid[r][c] = { number, isPath: true };
    }
}

function removePathFromGrid(path, grid, number) {
    for (let i = 1; i < path.length - 1; i++) {
        const [r, c] = path[i];
        const cell = grid[r][c];
        if (cell && cell.number === number && cell.isPath) {
            grid[r][c] = null;
        }
    }
}

// Win Condition
function checkCompletion() {
    const pathCells = new Set();
    Object.values(gameState.paths).forEach(path => {
        path.forEach(cell => pathCells.add(cell));
    });
    
    const totalCells = gameState.puzzle.size * gameState.puzzle.size;
    const allFilled = pathCells.size === totalCells;
    
    if (!allFilled) return;
    
    const allConnected = gameState.puzzle.pairs.every(pair => {
        const path = gameState.paths[pair.number];
        if (!path) return false;
        
        const startKey = getCellKey(pair.start[0], pair.start[1]);
        const endKey = getCellKey(pair.end[0], pair.end[1]);
        
        return (path[0] === startKey && path[path.length - 1] === endKey) ||
               (path[0] === endKey && path[path.length - 1] === startKey);
    });
    
    if (allConnected && allFilled) {
        gameState.isCompleted = true;
        gameState.isRunning = false;
        
        if (gameState.timerInterval) {
            clearInterval(gameState.timerInterval);
        }
        
        showWinModal();
    }
}

function showWinModal() {
    document.getElementById('final-time').textContent = formatTime(gameState.timer);
    document.getElementById('final-difficulty').textContent = 
        gameState.difficulty.charAt(0).toUpperCase() + gameState.difficulty.slice(1);
    document.getElementById('win-modal').classList.add('show');
}

function closeModal() {
    document.getElementById('win-modal').classList.remove('show');
}

// Timer
function startTimer() {
    if (gameState.isRunning) return;
    gameState.isRunning = true;
    
    gameState.timerInterval = setInterval(() => {
        if (gameState.isRunning) {
            gameState.timer++;
            updateDisplay();
        }
    }, 1000);
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// Display Update
function updateDisplay() {
    document.getElementById('timer').textContent = formatTime(gameState.timer);
    document.getElementById('connected').textContent = 
        `${Object.keys(gameState.paths).length}/${gameState.puzzle.pairs.length} Connected`;
    
    const pathCells = new Set();
    Object.values(gameState.paths).forEach(path => {
        path.forEach(cell => pathCells.add(cell));
    });
    document.getElementById('cells-filled').textContent = 
        `${pathCells.size}/${gameState.puzzle.size * gameState.puzzle.size} Cells Filled`;
    
    document.getElementById('undo-btn').disabled = gameState.historyIndex <= 0 || gameState.isSolutionShown;
    document.getElementById('redo-btn').disabled = gameState.historyIndex >= gameState.history.length - 1 || gameState.isSolutionShown;
    document.getElementById('hint-btn').disabled = gameState.hintsRemaining === 0 || gameState.isSolutionShown;
    document.getElementById('hint-btn').textContent = `💡 Hint (${gameState.hintsRemaining})`;
    document.getElementById('solution-btn').disabled = gameState.isSolutionShown;
}