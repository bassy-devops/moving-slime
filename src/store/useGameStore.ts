import { create } from 'zustand'

type GameStatus = 'playing' | 'won' | 'lost'

interface GameState {
    tiltX: number
    tiltZ: number
    status: GameStatus
    startTime: number
    endTime: number | null
    triggerJump: number // Timestamp of last jump trigger
    setTilt: (x: number, z: number) => void
    setStatus: (status: GameStatus) => void
    setTriggerJump: () => void
    restart: () => void
}

export const useGameStore = create<GameState>((set) => ({
    tiltX: 0,
    tiltZ: 0,
    status: 'playing',
    startTime: Date.now(),
    endTime: null,
    triggerJump: 0,
    setTilt: (x, z) => set({ tiltX: x, tiltZ: z }),
    setStatus: (status) => set((state) => {
        if (status === 'won' && state.status !== 'won') {
            return { status, endTime: Date.now() }
        }
        return { status }
    }),
    setTriggerJump: () => set({ triggerJump: Date.now() }),
    restart: () => set({ status: 'playing', tiltX: 0, tiltZ: 0, startTime: Date.now(), endTime: null, triggerJump: 0 }),
}))
