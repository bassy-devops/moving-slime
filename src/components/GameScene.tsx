import { Physics } from '@react-three/rapier'
import { Environment } from '@react-three/drei'
import { Level } from './Level'
import { Slime } from './Slime'

export function GameScene() {
    return (
        <Physics>
            <Environment preset="park" background blur={0.5} />
            <ambientLight intensity={0.5} />
            <directionalLight position={[10, 10, 5]} intensity={1} castShadow />
            <Level />
            <Slime />
        </Physics>
    )
}
