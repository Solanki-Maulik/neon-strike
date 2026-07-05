# Vibe Coding with Gemini: Neon Strike

This document outlines the 8 stages of the "Vibe Coding" process used to build **Neon Strike**, reviewing how each step was successfully applied to this web app.

## Step 1: The Vision & Zero-Shot Prompting ✅
**Goal:** Define the aesthetic, stack, and core features in a single dense prompt.
**Applied:** The initial prompt established the "Dark neon/cyberpunk arcade" vibe, React/Tailwind/Canvas stack, and the dual requirement of an Air Hockey game + Music Player.

## Step 2: Scaffolding & Core Architecture ✅
**Goal:** Set up the render loop and state management.
**Applied:** A robust `requestAnimationFrame` loop was established alongside React state for the UI, keeping high-performance physics out of the React render cycle to prevent UI stuttering.

## Step 3: Core Mechanics (Physics & Audio) ✅
**Goal:** Implement the raw functionality.
**Applied:** HTML5 Audio elements were wired to tracks. Basic bounding-box and circle-collision math were implemented for the puck, walls, and paddles on the Canvas element.

## Step 4: Theming & Aesthetic Layering (Immersive UI) ✅
**Goal:** Elevate the visuals from basic shapes to a polished UI.
**Applied:** The "Immersive UI" design language was injected perfectly. We added radial gradient backgrounds, glassmorphism (`backdrop-blur-md`), and intense CSS box-shadow glows.

## Step 5: Layout Constraints & Responsiveness ✅
**Goal:** Ensure the app fits the medium perfectly.
**Applied:** The layout was strictly constrained to `h-screen w-screen overflow-hidden` to prevent scrolling. The canvas container was locked to `aspect-[1/2]` to preserve coordinate mapping and scale proportionally.

## Step 6: Mechanics Tuning & Game Feel ✅
**Goal:** Make the game fun and fair.
**Applied:** Paddle interpolation (lerping) was added to simulate physical mass. Collision dampening and max speed limits were added to prevent physics glitches from rapid mouse/finger flicks.

## Step 7: Feature Expansion & Accessibility ✅
**Goal:** Add depth and device support.
**Applied:** Three difficulty modes (Easy, Normal, Hard) were added to scale the AI. A mobile tab switcher was implemented so mobile users can easily access the audio player while the game remains touch-friendly. Background audio support was preserved.

## Step 8: System Instructions & Rebuild (The Lock-In) ✅
**Goal:** Persist the vibe for future AI agent interactions.
**Applied:** To fulfill this step, I have created an `AGENTS.md` file in the root of the project. This file acts as a persistent **System Instruction** for Gemini. It tells the agent the exact constraints (single-screen, cyberpunk theme, canvas physics) so any future rebuilds or feature additions will strictly adhere to the established vibe.
