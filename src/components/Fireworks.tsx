import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Instance, Instances } from '@react-three/drei'
import * as THREE from 'three'

function Firework({ position, color }: { position: [number, number, number], color: string }) {
    const ref = useRef<THREE.Group>(null)
    const particles = useRef<any[]>([])

    // Initialize particles
    if (particles.current.length === 0) {
        for (let i = 0; i < 50; i++) {
            const theta = Math.random() * Math.PI * 2
            const phi = Math.random() * Math.PI
            const speed = 2 + Math.random() * 3
            particles.current.push({
                velocity: new THREE.Vector3(
                    Math.sin(phi) * Math.cos(theta) * speed,
                    Math.sin(phi) * Math.sin(theta) * speed,
                    Math.cos(phi) * speed
                ),
                life: 1.0 + Math.random() * 0.5
            })
        }
    }

    useFrame((_state, delta) => {
        if (!ref.current) return

        ref.current.children.forEach((child, i) => {
            const p = particles.current[i]
            if (p.life > 0) {
                child.position.add(p.velocity.clone().multiplyScalar(delta))
                p.velocity.y -= 5 * delta // Gravity
                p.life -= delta
                child.scale.setScalar(p.life)
            } else {
                child.visible = false
            }
        })
    })

    return (
        <group ref={ref} position={position}>
            <Instances range={50}>
                <sphereGeometry args={[0.1, 8, 8]} />
                <meshBasicMaterial color={color} toneMapped={false} />
                {particles.current.map((_, i) => (
                    <Instance key={i} />
                ))}
            </Instances>
        </group>
    )
}

export function Fireworks() {
    // Create several fireworks at random positions
    const fireworks = [
        { pos: [0, 5, 0], color: '#ff0000' },
        { pos: [-5, 8, -5], color: '#00ff00' },
        { pos: [5, 6, 5], color: '#0000ff' },
        { pos: [-3, 7, 3], color: '#ffff00' },
        { pos: [3, 9, -3], color: '#ff00ff' },
    ]

    return (
        <>
            {fireworks.map((fw, i) => (
                <Firework key={i} position={fw.pos as [number, number, number]} color={fw.color} />
            ))}
        </>
    )
}
