/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipBack, SkipForward, Disc3 } from 'lucide-react';

// --- Constants ---
const GAME_WIDTH = 400;
const GAME_HEIGHT = 800;
const PUCK_RADIUS = 15;
const PADDLE_RADIUS = 30;
const GOAL_WIDTH = 140;
const FRICTION = 0.992;
const MAX_AI_SPEED = 4;
const MAX_PUCK_SPEED = 25;

const TRACKS = [
  { title: "Neon Skyline", artist: "Cyberwave", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { title: "Midnight Pursuit", artist: "Synth Rider", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { title: "Quantum Reactor", artist: "Holo Deck", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" }
];

// --- Types ---
type GameState = {
  puck: { x: number; y: number; vx: number; vy: number };
  player: { x: number; y: number; vx: number; vy: number; prevX: number; prevY: number; targetX: number; targetY: number };
  ai: { x: number; y: number; vx: number; vy: number; prevX: number; prevY: number };
  state: 'paused' | 'playing' | 'scored';
  difficulty: 'Easy' | 'Normal' | 'Hard';
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // React State for UI updates
  const [scores, setScores] = useState({ player: 0, ai: 0 });
  const [gameStatus, setGameStatus] = useState<'paused' | 'playing' | 'scored'>('paused');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Normal' | 'Hard'>('Normal');
  const [activeTab, setActiveTab] = useState<'game' | 'dashboard'>('game');
  
  // Audio State
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // Mutable Game State for high-performance physics loop (avoids re-renders)
  const gameState = useRef<GameState>({
    puck: { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2, vx: 0, vy: 0 },
    player: { x: GAME_WIDTH / 2, y: GAME_HEIGHT - 50, vx: 0, vy: 0, prevX: GAME_WIDTH / 2, prevY: GAME_HEIGHT - 50, targetX: GAME_WIDTH / 2, targetY: GAME_HEIGHT - 50 },
    ai: { x: GAME_WIDTH / 2, y: 50, vx: 0, vy: 0, prevX: GAME_WIDTH / 2, prevY: 50 },
    state: 'paused',
    difficulty: 'Normal'
  });

  const handleDifficultyChange = (level: 'Easy' | 'Normal' | 'Hard') => {
    setDifficulty(level);
    gameState.current.difficulty = level;
  };

  // --- Audio Setup ---
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio(TRACKS[0].url);
      audioRef.current.volume = 0.4;
    }
    
    const audio = audioRef.current;
    const handleEnded = () => {
      setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    };
    
    audio.addEventListener('ended', handleEnded);
    return () => audio.removeEventListener('ended', handleEnded);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.src = TRACKS[currentTrackIndex].url;
      if (isPlaying) {
        audio.play().catch(e => console.error("Audio playback error:", e));
      }
    }
  }, [currentTrackIndex]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      if (isPlaying) {
        audio.play().catch(e => console.error("Audio playback error:", e));
      } else {
        audio.pause();
      }
    }
  }, [isPlaying]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  const skipForward = () => setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
  const skipBackward = () => setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);

  // --- Game Controls ---
  const startGame = () => {
    setGameStatus('playing');
    gameState.current.state = 'playing';
    gameState.current.puck = {
      x: GAME_WIDTH / 2,
      y: GAME_HEIGHT / 2,
      vx: (Math.random() - 0.5) * 4,
      vy: 4 // Serve to player
    };
    
    if (!isPlaying && audioRef.current) {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const handlePointerMove = useCallback((clientX: number, clientY: number) => {
    if (gameStatus !== 'playing' || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = GAME_WIDTH / rect.width;
    const scaleY = GAME_HEIGHT / rect.height;

    let mouseX = (clientX - rect.left) * scaleX;
    let mouseY = (clientY - rect.top) * scaleY;

    // Constrain paddle to player's half
    mouseX = Math.max(PADDLE_RADIUS, Math.min(GAME_WIDTH - PADDLE_RADIUS, mouseX));
    mouseY = Math.max(GAME_HEIGHT / 2 + PADDLE_RADIUS, Math.min(GAME_HEIGHT - PADDLE_RADIUS, mouseY));

    gameState.current.player.targetX = mouseX;
    gameState.current.player.targetY = mouseY;
  }, [gameStatus]);

  const onMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => handlePointerMove(e.clientX, e.clientY);
  const onTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);

  // --- Physics & Rendering Loop ---
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    let animationFrameId: number;

    const handleGoal = (scorer: 'player' | 'ai') => {
      if (gameState.current.state === 'scored') return;
      
      gameState.current.state = 'scored';
      setGameStatus('scored');
      
      setScores(prev => {
        const next = { ...prev };
        next[scorer] += 1;
        return next;
      });

      setTimeout(() => {
        gameState.current.puck = {
          x: GAME_WIDTH / 2,
          y: GAME_HEIGHT / 2,
          vx: (Math.random() - 0.5) * 4,
          vy: scorer === 'player' ? -4 : 4 // Serve to the one who got scored on
        };
        
        // Reset paddles to center horizontally
        gameState.current.player.x = GAME_WIDTH / 2;
        gameState.current.player.y = GAME_HEIGHT - 50;
        gameState.current.ai.x = GAME_WIDTH / 2;
        gameState.current.ai.y = 50;

        gameState.current.state = 'playing';
        setGameStatus('playing');
      }, 2000);
    };

    const updatePhysics = () => {
      const state = gameState.current;
      if (state.state !== 'playing') return;

      const { puck, player, ai } = state;

      // Lerp player towards target (simulates mass)
      const PLAYER_SPEED = 0.3;
      player.x += (player.targetX - player.x) * PLAYER_SPEED;
      player.y += (player.targetY - player.y) * PLAYER_SPEED;

      // Calculate instantaneous paddle velocities based on position changes
      player.vx = player.x - player.prevX;
      player.vy = player.y - player.prevY;
      player.prevX = player.x;
      player.prevY = player.y;

      ai.vx = ai.x - ai.prevX;
      ai.vy = ai.y - ai.prevY;
      ai.prevX = ai.x;
      ai.prevY = ai.y;

      // --- AI Logic Scaling ---
      let aiMaxSpeed = 4;
      let targetAiX = GAME_WIDTH / 2;
      let targetAiY = 50;
      
      const isPuckBehindAI = puck.y < ai.y - 10;

      if (state.difficulty === 'Easy') {
        aiMaxSpeed = 2.5;
        if (!isPuckBehindAI && (puck.vy < 0 || puck.y < GAME_HEIGHT / 2 + 50)) {
          targetAiX = puck.x + (Math.sin(Date.now() / 500) * 30); // wobble
          targetAiX = Math.max(PADDLE_RADIUS + 40, Math.min(GAME_WIDTH - PADDLE_RADIUS - 40, targetAiX)); // Leave corners open
        }
      } else if (state.difficulty === 'Normal') {
        aiMaxSpeed = 4.5;
        if (!isPuckBehindAI && (puck.vy < 0 || puck.y < GAME_HEIGHT / 2 + 50)) {
          targetAiX = puck.x;
        }
      } else if (state.difficulty === 'Hard') {
        aiMaxSpeed = 8;
        if (!isPuckBehindAI && (puck.vy < 0 || puck.y < GAME_HEIGHT / 2 + 150)) {
          targetAiX = puck.x;
        }
      }

      if (isPuckBehindAI && puck.y < GAME_HEIGHT / 2) {
        // Retreat to give the puck space
        targetAiY = Math.min(GAME_HEIGHT / 2 - PADDLE_RADIUS, ai.y + 15);
        // Move X away from puck to unblock the corner
        if (puck.x < GAME_WIDTH / 2) {
          targetAiX = Math.min(GAME_WIDTH - PADDLE_RADIUS, puck.x + 80);
        } else {
          targetAiX = Math.max(PADDLE_RADIUS, puck.x - 80);
        }
      } else if (puck.y < GAME_HEIGHT / 2 && Math.abs(puck.x - ai.x) < 40) {
        // Slight aggressive pushing if in front
        targetAiY = Math.max(50, puck.y - 25);
      }

      // Move AI X
      if (ai.x < targetAiX - 5) ai.x += Math.min(aiMaxSpeed, targetAiX - ai.x);
      else if (ai.x > targetAiX + 5) ai.x -= Math.min(aiMaxSpeed, ai.x - targetAiX);
      
      // Move AI Y
      if (ai.y < targetAiY - 5) ai.y += aiMaxSpeed;
      else if (ai.y > targetAiY + 5) ai.y -= aiMaxSpeed;

      // Constrain AI
      ai.x = Math.max(PADDLE_RADIUS, Math.min(GAME_WIDTH - PADDLE_RADIUS, ai.x));
      ai.y = Math.max(PADDLE_RADIUS, Math.min(GAME_HEIGHT / 2 - PADDLE_RADIUS, ai.y));

      // --- Puck Movement ---
      puck.vx *= FRICTION;
      puck.vy *= FRICTION;
      puck.x += puck.vx;
      puck.y += puck.vy;

      // --- Wall Bouncing & Goals ---
      // Left/Right Walls
      if (puck.x <= PUCK_RADIUS) {
        puck.x = PUCK_RADIUS;
        puck.vx *= -1;
      } else if (puck.x >= GAME_WIDTH - PUCK_RADIUS) {
        puck.x = GAME_WIDTH - PUCK_RADIUS;
        puck.vx *= -1;
      }

      // Top Wall & Goal
      if (puck.y <= PUCK_RADIUS) {
        const inGoal = puck.x > GAME_WIDTH / 2 - GOAL_WIDTH / 2 + PUCK_RADIUS && 
                       puck.x < GAME_WIDTH / 2 + GOAL_WIDTH / 2 - PUCK_RADIUS;
        if (inGoal) {
          if (puck.y < -PUCK_RADIUS) handleGoal('player');
        } else {
          puck.y = PUCK_RADIUS;
          puck.vy *= -1;
        }
      } 
      // Bottom Wall & Goal
      else if (puck.y >= GAME_HEIGHT - PUCK_RADIUS) {
        const inGoal = puck.x > GAME_WIDTH / 2 - GOAL_WIDTH / 2 + PUCK_RADIUS && 
                       puck.x < GAME_WIDTH / 2 + GOAL_WIDTH / 2 - PUCK_RADIUS;
        if (inGoal) {
          if (puck.y > GAME_HEIGHT + PUCK_RADIUS) handleGoal('ai');
        } else {
          puck.y = GAME_HEIGHT - PUCK_RADIUS;
          puck.vy *= -1;
        }
      }

      // --- Paddle Collisions ---
      const checkPaddleCollision = (paddle: typeof player) => {
        const dx = puck.x - paddle.x;
        const dy = puck.y - paddle.y;
        let dist = Math.sqrt(dx * dx + dy * dy);
        if (dist === 0) dist = 0.1;
        
        const minDist = PUCK_RADIUS + PADDLE_RADIUS;

        if (dist < minDist) {
          // Collision Normal
          const nx = dx / dist;
          const ny = dy / dist;

          // Relative velocity
          const relVx = puck.vx - paddle.vx;
          const relVy = puck.vy - paddle.vy;
          const speed = relVx * nx + relVy * ny;

          // Only bounce if moving towards each other
          if (speed < 0) {
            let restitution = 0.85; // Bounciness
            
            // Dampen hard hits to prevent physics breaking
            const paddleSpeed = Math.sqrt(paddle.vx * paddle.vx + paddle.vy * paddle.vy);
            if (paddleSpeed > 15) {
              restitution = 0.4;
            } else if (paddleSpeed > 8) {
              restitution = 0.6;
            }

            const impulse = -(1 + restitution) * speed;

            puck.vx += impulse * nx;
            puck.vy += impulse * ny;
          }

          // Positional correction to prevent sticking
          const overlap = minDist - dist;
          puck.x += nx * overlap;
          puck.y += ny * overlap;
        }
      };

      checkPaddleCollision(player);
      checkPaddleCollision(ai);

      // --- Cap Speed ---
      const currentSpeed = Math.sqrt(puck.vx * puck.vx + puck.vy * puck.vy);
      if (currentSpeed > MAX_PUCK_SPEED) {
        puck.vx = (puck.vx / currentSpeed) * MAX_PUCK_SPEED;
        puck.vy = (puck.vy / currentSpeed) * MAX_PUCK_SPEED;
      }
    };

    const drawGame = () => {
      if (!ctx) return;
      const state = gameState.current;

      // Clear Canvas
      ctx.fillStyle = '#0f172a'; // bg-slate-900
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

      // Center Line
      ctx.beginPath();
      ctx.moveTo(0, GAME_HEIGHT / 2);
      ctx.lineTo(GAME_WIDTH, GAME_HEIGHT / 2);
      ctx.strokeStyle = '#334155'; // slate-700
      ctx.lineWidth = 2;
      ctx.stroke();
      
      // Center Circle
      ctx.beginPath();
      ctx.arc(GAME_WIDTH / 2, GAME_HEIGHT / 2, 60, 0, Math.PI * 2);
      ctx.stroke();
      
      // Center Circle Dot
      ctx.beginPath();
      ctx.arc(GAME_WIDTH / 2, GAME_HEIGHT / 2, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#334155';
      ctx.fill();

      // Draw Goals
      ctx.fillStyle = '#020617'; // slate-950
      
      // Top Goal
      ctx.beginPath();
      ctx.rect(GAME_WIDTH / 2 - GOAL_WIDTH / 2, 0, GOAL_WIDTH, 16);
      ctx.fill();
      ctx.strokeStyle = 'rgba(236, 72, 153, 0.4)'; // pink-500/40
      ctx.lineWidth = 2;
      ctx.stroke();
      
      // Bottom Goal
      ctx.beginPath();
      ctx.rect(GAME_WIDTH / 2 - GOAL_WIDTH / 2, GAME_HEIGHT - 16, GOAL_WIDTH, 16);
      ctx.fill();
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.4)'; // blue-500/40
      ctx.lineWidth = 2;
      ctx.stroke();

      // Draw helper function for entities
      const drawEntity = (x: number, y: number, radius: number, color: string, glowColor: string, isPaddle: boolean) => {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 20;
        ctx.fill();
        ctx.shadowBlur = 0; // Reset
        
        if (isPaddle) {
          ctx.lineWidth = 4;
          ctx.strokeStyle = color === '#ec4899' ? '#f9a8d4' : '#93c5fd';
          ctx.stroke();
        }
      };

      // Draw Paddles & Puck
      drawEntity(state.ai.x, state.ai.y, PADDLE_RADIUS, '#ec4899', 'rgba(236,72,153,0.8)', true); // Pink AI
      drawEntity(state.player.x, state.player.y, PADDLE_RADIUS, '#3b82f6', 'rgba(59,130,246,0.8)', true); // Blue Player
      drawEntity(state.puck.x, state.puck.y, PUCK_RADIUS, '#ffffff', '#ffffff', false); // White Puck
    };

    const loop = () => {
      updatePhysics();
      drawGame();
      animationFrameId = requestAnimationFrame(loop);
    };

    loop();
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#020617] text-slate-100 font-sans flex items-center justify-center p-4 sm:p-8 relative">
      
      {/* Background Grid Effect */}
      <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#3b82f6 1px, transparent 1px)', backgroundSize: '32px 32px' }}></div>

      {/* Mobile Tab Switcher */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 flex md:hidden bg-slate-900/80 p-1 rounded-full border border-slate-700 shadow-xl backdrop-blur-md">
        <button onClick={() => setActiveTab('game')} className={`px-5 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-colors ${activeTab === 'game' ? 'bg-blue-500 text-slate-950' : 'text-slate-400'}`}>Game</button>
        <button onClick={() => setActiveTab('dashboard')} className={`px-5 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-colors ${activeTab === 'dashboard' ? 'bg-pink-500 text-slate-950' : 'text-slate-400'}`}>Dashboard</button>
      </div>

      <div className="w-full h-full max-w-[1024px] flex flex-row gap-4 md:gap-12 items-center justify-center z-10 pt-16 md:pt-0">
          
        {/* Left Sidebar (Score & Audio) */}
        <div className={`flex-col gap-4 md:gap-6 w-full max-w-[320px] md:w-80 shrink-0 z-20 ${activeTab === 'dashboard' ? 'flex' : 'hidden md:flex'}`}>
          
          {/* Header */}
          <div className="flex flex-col gap-1 mb-2 text-center md:text-left">
            <h1 className="text-4xl font-black tracking-tighter italic text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-pink-500">
              NEON STRIKE <span className="text-xs font-mono font-normal tracking-widest text-slate-500 ml-2">v2.0.4 ARCADE</span>
            </h1>
          </div>
          
          {/* Scoreboard */}
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 backdrop-blur-md shadow-xl w-full flex flex-col relative group">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-6">Scoreboard</h3>
            <div className="flex justify-between items-center gap-4">
              <div className="flex flex-col items-center">
                <div className="text-xs text-pink-500 mb-1 font-bold tracking-wider">CPU</div>
                <div className="text-5xl font-mono text-pink-500 shadow-[0_0_10px_rgba(236,72,153,0.3)]">{(scores.ai).toString().padStart(2, '0')}</div>
              </div>
              <div className="text-2xl text-slate-700">:</div>
              <div className="flex flex-col items-center">
                <div className="text-xs text-blue-500 mb-1 font-bold tracking-wider">YOU</div>
                <div className="text-5xl font-mono text-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.3)]">{(scores.player).toString().padStart(2, '0')}</div>
              </div>
            </div>
          </div>

          {/* Difficulty Toggle */}
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 backdrop-blur-md shadow-xl w-full flex flex-col items-center">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">Difficulty</h3>
            <div className="flex gap-2 w-full justify-between">
              {(['Easy', 'Normal', 'Hard'] as const).map(level => (
                <button 
                  key={level}
                  onClick={() => handleDifficultyChange(level)}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition-colors ${difficulty === level ? (level === 'Easy' ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : level === 'Normal' ? 'bg-blue-500/20 border-blue-500 text-blue-400' : 'bg-pink-500/20 border-pink-500 text-pink-400') : 'bg-slate-800/50 border-slate-700 text-slate-500 hover:text-slate-300'}`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {/* Music Player */}
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 flex flex-col gap-4 backdrop-blur-md shadow-xl w-full relative group">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-1 h-4 bg-blue-500 rounded-full"></div>
              <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Now Playing</span>
            </div>
            
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-3">
                <div className={`text-blue-500 ${isPlaying ? 'animate-[spin_4s_linear_infinite]' : ''}`}>
                  <Disc3 size={32} strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="text-lg font-bold truncate max-w-[180px] text-slate-100">
                    {TRACKS[currentTrackIndex].title}
                  </h3>
                  <p className="text-sm text-slate-400">
                    {TRACKS[currentTrackIndex].artist}
                  </p>
                </div>
              </div>
            </div>
            
            {/* Visualizer bars */}
            <div className="flex items-end gap-1 h-12 py-2">
              <div className={`flex-1 bg-blue-500/40 transition-all duration-150 ${isPlaying ? 'h-1/2 animate-pulse' : 'h-1'}`} />
              <div className={`flex-1 bg-blue-500/60 transition-all duration-150 ${isPlaying ? 'h-3/4 animate-pulse delay-75' : 'h-1'}`} />
              <div className={`flex-1 bg-blue-500 transition-all duration-150 ${isPlaying ? 'h-full animate-pulse delay-150' : 'h-1'}`} />
              <div className={`flex-1 bg-pink-500 shadow-[0_0_10px_rgba(236,72,153,0.5)] transition-all duration-150 ${isPlaying ? 'h-4/5 animate-pulse delay-75' : 'h-1'}`} />
              <div className={`flex-1 bg-blue-500 transition-all duration-150 ${isPlaying ? 'h-2/3 animate-pulse delay-150' : 'h-1'}`} />
              <div className={`flex-1 bg-blue-500/60 transition-all duration-150 ${isPlaying ? 'h-1/2 animate-pulse' : 'h-1'}`} />
              <div className={`flex-1 bg-blue-500/40 transition-all duration-150 ${isPlaying ? 'h-1/3 animate-pulse delay-75' : 'h-1'}`} />
            </div>
            
            <div className="flex items-center justify-between px-2 mt-2">
              <button onClick={skipBackward} className="text-slate-400 hover:text-white transition-colors">
                <SkipBack size={20} />
              </button>
              <button onClick={togglePlay} className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center text-slate-950 shadow-[0_0_20px_rgba(59,130,246,0.6)] hover:scale-105 transition-transform">
                {isPlaying ? <Pause size={24} className="fill-current" /> : <Play size={24} className="fill-current ml-1" />}
              </button>
              <button onClick={skipForward} className="text-slate-400 hover:text-white transition-colors">
                <SkipForward size={20} />
              </button>
            </div>
          </div>
          
        </div>

        {/* Right Content (Game Board) */}
        <div className={`relative shrink-0 items-center justify-center h-full max-h-[75vh] md:max-h-[80vh] sm:max-h-[800px] aspect-[1/2] mx-auto md:mx-0 ${activeTab === 'game' ? 'flex' : 'hidden md:flex'}`}>
          
          <div className="w-full h-full bg-slate-900 border-[4px] border-slate-700 rounded-[40px] relative overflow-hidden shadow-[0_0_60px_rgba(0,0,0,1)] group">
            
            {/* Neon Borders */}
            <div className="absolute inset-0 border-2 border-blue-500/20 rounded-[36px] pointer-events-none"></div>
            <div className="absolute inset-x-0 top-0 h-1 bg-pink-500/50 shadow-[0_0_15px_rgba(236,72,153,0.8)] pointer-events-none"></div>
            <div className="absolute inset-x-0 bottom-0 h-1 bg-blue-500/50 shadow-[0_0_15px_rgba(59,130,246,0.8)] pointer-events-none"></div>
            
            <canvas
              ref={canvasRef}
              width={GAME_WIDTH}
              height={GAME_HEIGHT}
              onMouseMove={onMouseMove}
              onTouchMove={onTouchMove}
              className="absolute inset-0 w-full h-full cursor-none touch-none z-10"
              style={{ touchAction: 'none' }}
            />

            {/* Overlays */}
            {gameStatus === 'paused' && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 z-20 backdrop-blur-sm">
                <button 
                  onClick={startGame}
                  className="px-8 py-4 bg-blue-500 text-slate-950 font-black tracking-widest uppercase hover:scale-105 transition-transform shadow-[0_0_30px_rgba(59,130,246,0.6)] rounded-full"
                >
                  Start Match
                </button>
              </div>
            )}

            {gameStatus === 'scored' && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/40 z-20 pointer-events-none">
                <span className="text-5xl md:text-6xl font-black tracking-[0.2em] text-white drop-shadow-[0_0_20px_rgba(255,255,255,0.9)] animate-pulse uppercase">
                  Goal!
                </span>
              </div>
            )}

            {/* Hint overlay on hover before start */}
            {gameStatus === 'playing' && (
              <div className="absolute top-4 left-0 w-full text-center pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-20">
                <span className="bg-slate-950/50 text-slate-300 text-[10px] px-3 py-1 rounded-full uppercase tracking-widest font-bold backdrop-blur-md border border-slate-800">
                  Mouse/Touch to Move
                </span>
              </div>
            )}
            
          </div>
        </div>
        
      </div>
    </div>
  );
}
