import { Canvas } from '@react-three/fiber'
import { Suspense, useState, useEffect } from 'react'
import { GameScene } from './components/GameScene'
import { UI } from './components/UI'

import { useGameStore } from './store/useGameStore'

function App() {
  // Use a key to force re-mount of the scene on restart
  const [gameKey, setGameKey] = useState(0)

  // Subscribe to restart action to increment key
  useEffect(() => {
    const unsub = useGameStore.subscribe((state, prevState) => {
      if (state.status === 'playing' && prevState.status !== 'playing') {
        setGameKey(k => k + 1)
      }
    })
    return unsub
  }, [])

  return (
    <>
      <UI />
      <Canvas shadows camera={{ position: [0, 10, 15], fov: 50 }}>
        <color attach="background" args={['#a0d0ff']} />
        <Suspense fallback={null}>
          <GameScene key={gameKey} />
        </Suspense>
      </Canvas>
    </>
  )
}

export default App
