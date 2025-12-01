import { useGameStore } from '../store/useGameStore'

export function UI() {
    const status = useGameStore((state) => state.status)
    const restart = useGameStore((state) => state.restart)

    if (status === 'playing') return null

    return (
        <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            background: 'rgba(0, 0, 0, 0.5)',
            color: 'white',
            fontFamily: 'sans-serif',
            zIndex: 10,
        }}>
            <h1>{status === 'won' ? 'You Win!' : 'Game Over'}</h1>
            <button
                onClick={restart}
                style={{
                    padding: '15px 40px', // Larger touch target
                    fontSize: '24px',
                    marginTop: '30px',
                    cursor: 'pointer',
                    background: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                    touchAction: 'manipulation', // Prevent double-tap zoom
                }}
            >
                Restart
            </button>
        </div>
    )
}
