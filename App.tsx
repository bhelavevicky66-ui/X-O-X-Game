
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  GameState, 
  Player, 
  GameStatus, 
  GameMode, 
  Difficulty, 
  Stats 
} from './types';
import { checkWinner, getAiMove } from './services/gameLogic';
import { getAiTaunt } from './services/geminiService';

// Constants
const TIMED_LIMIT = 5;

const App: React.FC = () => {
  const [state, setState] = useState<GameState>({
    board: Array(9).fill(null),
    blocked: [],
    size: 3,
    winner: null,
    winningPath: null,
    turn: 'X',
    timeLeft: TIMED_LIMIT,
    status: GameStatus.MENU,
    isAiGame: true,
    difficulty: Difficulty.MEDIUM,
    mode: GameMode.CLASSIC
  });

  const [stats, setStats] = useState<Stats>(() => {
    const saved = localStorage.getItem('neon-xox-stats');
    return saved ? JSON.parse(saved) : { wins: 0, losses: 0, draws: 0, streak: 0, bestStreak: 0 };
  });

  const [taunt, setTaunt] = useState<string>("WELCOME, CHALLENGER.");
  
  // FIX: Use ReturnType<typeof setInterval> instead of NodeJS.Timeout to resolve the namespace error in the browser environment.
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Sync Stats to LocalStorage
  useEffect(() => {
    localStorage.setItem('neon-xox-stats', JSON.stringify(stats));
  }, [stats]);

  // Handle Game Over Logic
  const handleGameOver = useCallback((winner: Player | 'DRAW', path: number[] | null) => {
    setState(prev => ({ ...prev, status: GameStatus.GAMEOVER, winner, winningPath: path }));
    
    if (winner === 'X') {
      setStats(prev => ({
        ...prev,
        wins: prev.wins + 1,
        streak: prev.streak + 1,
        bestStreak: Math.max(prev.bestStreak, prev.streak + 1)
      }));
      setTaunt("CRITICAL ERROR: USER PERFORMANCE EXCEEDS EXPECTATIONS.");
    } else if (winner === 'O') {
      setStats(prev => ({
        ...prev,
        losses: prev.losses + 1,
        streak: 0
      }));
      setTaunt("LOGIC PREVAILS. USER DEFEATED.");
    } else {
      setStats(prev => ({ ...prev, draws: prev.draws + 1, streak: 0 }));
      setTaunt("STALEMATE DETECTED. OPTIMIZING STRATEGY.");
    }
  }, []);

  // Timer logic for Timed Mode
  useEffect(() => {
    if (state.status === GameStatus.PLAYING && state.mode === GameMode.TIMED && !state.winner) {
      timerRef.current = setInterval(() => {
        setState(prev => {
          if (prev.timeLeft <= 1) {
            // Force turn switch on timeout
            const nextPlayer = prev.turn === 'X' ? 'O' : 'X';
            return { ...prev, turn: nextPlayer, timeLeft: TIMED_LIMIT };
          }
          return { ...prev, timeLeft: prev.timeLeft - 1 };
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [state.status, state.mode, state.winner]);

  // Handle Move Logic
  const handleMove = useCallback((index: number) => {
    setState(prev => {
      if (prev.board[index] || prev.winner || prev.blocked.includes(index)) return prev;

      const newBoard = [...prev.board];
      newBoard[index] = prev.turn;
      
      const winResult = checkWinner(newBoard, prev.size);
      if (winResult) {
        // Trigger game over logic with new board state
        setTimeout(() => handleGameOver(winResult.winner, winResult.path), 0);
        return { ...prev, board: newBoard };
      } else {
        // Dynamic taunt on every few moves
        if (Math.random() > 0.7) {
          getAiTaunt(`The board is filling up. It is currently ${prev.turn === 'X' ? 'O' : 'X'}'s turn.`).then(setTaunt);
        }
        return {
          ...prev,
          board: newBoard,
          turn: prev.turn === 'X' ? 'O' : 'X',
          timeLeft: TIMED_LIMIT
        };
      }
    });
  }, [handleGameOver]);

  // AI Turn Handling
  useEffect(() => {
    if (state.status === GameStatus.PLAYING && state.isAiGame && state.turn === 'O' && !state.winner) {
      const timeout = setTimeout(() => {
        const move = getAiMove(state.board, state.size, state.difficulty, state.blocked);
        if (move !== -1) handleMove(move);
      }, 600);
      return () => clearTimeout(timeout);
    }
  }, [state.turn, state.status, state.isAiGame, state.board, state.size, state.difficulty, state.blocked, state.winner, handleMove]);

  const startGame = (size: number, mode: GameMode, diff: Difficulty, isAi: boolean) => {
    let blocked: number[] = [];
    if (mode === GameMode.CHALLENGE) {
      const numBlocks = Math.floor(size * size * 0.15);
      while (blocked.length < numBlocks) {
        const r = Math.floor(Math.random() * (size * size));
        if (!blocked.includes(r)) blocked.push(r);
      }
    }

    setState({
      board: Array(size * size).fill(null),
      blocked,
      size,
      winner: null,
      winningPath: null,
      turn: 'X',
      timeLeft: TIMED_LIMIT,
      status: GameStatus.PLAYING,
      isAiGame: isAi,
      difficulty: diff,
      mode
    });
    setTaunt("SYSTEMS ONLINE. COMMENCING GAME.");
  };

  const renderCell = (idx: number) => {
    const value = state.board[idx];
    const isWinningCell = state.winningPath?.includes(idx);
    const isBlocked = state.blocked.includes(idx);

    return (
      <button
        key={idx}
        disabled={!!value || isBlocked || !!state.winner || (state.isAiGame && state.turn === 'O')}
        onClick={() => handleMove(idx)}
        className={`
          aspect-square flex items-center justify-center text-4xl font-orbitron 
          border border-slate-800 cell-glow relative overflow-hidden
          ${isBlocked ? 'bg-slate-900 cursor-not-allowed opacity-50' : 'cursor-pointer'}
          ${isWinningCell ? 'winning-line animate-pulse-glow' : ''}
        `}
      >
        {isBlocked && <div className="text-slate-700 text-sm">BLOCK</div>}
        {value === 'X' && (
          <span className="neon-text-cyan text-cyan-400 drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]">X</span>
        )}
        {value === 'O' && (
          <span className="neon-text-pink text-pink-500 drop-shadow-[0_0_8px_rgba(236,72,153,0.8)]">O</span>
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-cyan-900/10 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-pink-900/10 blur-[120px] rounded-full"></div>
      </div>

      {state.status === GameStatus.MENU && (
        <div className="w-full max-w-lg bg-slate-900/40 backdrop-blur-xl border border-slate-800 p-8 rounded-2xl neon-border flex flex-col items-center space-y-8">
          <h1 className="text-5xl font-orbitron text-center tracking-widest text-cyan-400 neon-text-cyan">
            NEON-XOX
          </h1>
          
          <div className="w-full space-y-6">
            <div>
              <label className="text-xs uppercase tracking-widest text-slate-400 block mb-2">Select Board Size</label>
              <div className="grid grid-cols-3 gap-2">
                {[3, 4, 5].map(s => (
                  <button 
                    key={s} 
                    onClick={() => setState(prev => ({ ...prev, size: s }))}
                    className={`p-3 rounded-lg border font-orbitron transition-all ${state.size === s ? 'border-cyan-400 bg-cyan-400/20 text-cyan-400' : 'border-slate-800 bg-slate-800/50 hover:bg-slate-700'}`}
                  >
                    {s}x{s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs uppercase tracking-widest text-slate-400 block mb-2">Game Mode</label>
              <div className="grid grid-cols-3 gap-2">
                {Object.values(GameMode).map(m => (
                  <button 
                    key={m} 
                    onClick={() => setState(prev => ({ ...prev, mode: m }))}
                    className={`p-3 text-[10px] rounded-lg border font-orbitron transition-all ${state.mode === m ? 'border-pink-500 bg-pink-500/20 text-pink-500' : 'border-slate-800 bg-slate-800/50 hover:bg-slate-700'}`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 space-y-3">
              <button 
                onClick={() => startGame(state.size, state.mode, Difficulty.HARD, true)}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-orbitron py-4 rounded-lg transition-all shadow-[0_0_15px_rgba(6,182,212,0.4)]"
              >
                PLAY VS AI (HARD)
              </button>
              <button 
                onClick={() => startGame(state.size, state.mode, Difficulty.MEDIUM, false)}
                className="w-full border border-slate-700 hover:bg-slate-800 font-orbitron py-4 rounded-lg transition-all"
              >
                LOCAL MULTIPLAYER
              </button>
            </div>
          </div>

          <div className="w-full border-t border-slate-800 pt-6 flex justify-around text-center">
            <div>
              <div className="text-2xl font-orbitron text-cyan-400">{stats.wins}</div>
              <div className="text-[10px] uppercase text-slate-500 tracking-tighter">Wins</div>
            </div>
            <div>
              <div className="text-2xl font-orbitron text-pink-500">{stats.streak}</div>
              <div className="text-[10px] uppercase text-slate-500 tracking-tighter">Streak</div>
            </div>
            <div>
              <div className="text-2xl font-orbitron text-white">{stats.losses}</div>
              <div className="text-[10px] uppercase text-slate-500 tracking-tighter">Losses</div>
            </div>
          </div>
        </div>
      )}

      {state.status === GameStatus.PLAYING && (
        <div className="w-full max-w-xl flex flex-col items-center">
          {/* HUD Top */}
          <div className="w-full flex justify-between items-end mb-6 font-orbitron">
            <div className="flex flex-col">
              <span className="text-[10px] text-cyan-400 uppercase tracking-widest">Player X</span>
              <span className={`text-2xl ${state.turn === 'X' ? 'neon-text-cyan animate-pulse' : 'opacity-40'}`}>
                {state.isAiGame ? 'YOU' : 'P1'}
              </span>
            </div>
            
            <div className="flex flex-col items-center">
              {state.mode === GameMode.TIMED && (
                <div className={`text-3xl font-orbitron ${state.timeLeft <= 2 ? 'text-red-500 animate-bounce' : 'text-slate-300'}`}>
                  00:0{state.timeLeft}
                </div>
              )}
              <div className="text-[8px] text-slate-500 uppercase mt-1">STATUS: OPERATIONAL</div>
            </div>

            <div className="flex flex-col items-end">
              <span className="text-[10px] text-pink-500 uppercase tracking-widest">Player O</span>
              <span className={`text-2xl ${state.turn === 'O' ? 'neon-text-pink animate-pulse' : 'opacity-40'}`}>
                {state.isAiGame ? 'AI-BOT' : 'P2'}
              </span>
            </div>
          </div>

          {/* AI Terminal Output */}
          <div className="w-full mb-6 bg-slate-900/80 border-l-4 border-cyan-400 p-3 font-mono text-xs text-cyan-300">
            <span className="text-cyan-600 mr-2">[BOT]:</span>
            {taunt}
          </div>

          {/* Board */}
          <div 
            className="grid gap-2 bg-slate-900/20 p-2 rounded-lg border border-slate-800"
            style={{ 
              gridTemplateColumns: `repeat(${state.size}, minmax(0, 1fr))`,
              width: '100%',
              maxWidth: '450px'
            }}
          >
            {state.board.map((_, i) => renderCell(i))}
          </div>

          <button 
            onClick={() => setState(prev => ({ ...prev, status: GameStatus.MENU }))}
            className="mt-8 text-slate-500 hover:text-white transition-colors text-xs uppercase tracking-widest flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 15l-3-3m0 0l3-3m-3 3h8M3 12a9 9 0 1118 0 8.959 8.959 0 01-9 9m9-9H3"></path></svg>
            Abort Mission
          </button>
        </div>
      )}

      {state.status === GameStatus.GAMEOVER && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 p-8 rounded-2xl neon-border flex flex-col items-center text-center">
            <div className="mb-6">
              {state.winner === 'DRAW' ? (
                <div className="text-4xl font-orbitron text-slate-300">STALEMATE</div>
              ) : (
                <>
                  <div className={`text-6xl font-orbitron mb-2 ${state.winner === 'X' ? 'text-cyan-400 neon-text-cyan' : 'text-pink-500 neon-text-pink'}`}>
                    {state.winner} WINS
                  </div>
                  <div className="text-slate-500 uppercase tracking-widest text-sm">VICTORY SECURED</div>
                </>
              )}
            </div>

            <p className="text-slate-400 mb-8 italic">"{taunt}"</p>

            <div className="w-full space-y-3">
              <button 
                onClick={() => startGame(state.size, state.mode, state.difficulty, state.isAiGame)}
                className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-orbitron py-4 rounded-lg transition-all"
              >
                RE-ENGAGE
              </button>
              <button 
                onClick={() => setState(prev => ({ ...prev, status: GameStatus.MENU }))}
                className="w-full border border-slate-700 hover:bg-slate-800 font-orbitron py-4 rounded-lg transition-all"
              >
                RETURN TO LOBBY
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer Branding */}
      <footer className="mt-auto py-8 opacity-30 text-[10px] font-orbitron tracking-widest uppercase">
        Ver 2.5 // CORE-XOX-NETWORK
      </footer>
    </div>
  );
};

export default App;
