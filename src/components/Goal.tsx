import { CylinderCollider } from '@react-three/rapier'
import { useGameStore } from '../store/useGameStore'
import { Text } from '@react-three/drei'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Fireworks } from './Fireworks'

export function Goal({ position = [8, 1, 8] }: { position?: [number, number, number] }) {
    const setStatus = useGameStore((state: any) => state.setStatus)
    const status = useGameStore((state: any) => state.status)
    const startTime = useGameStore((state: any) => state.startTime)
    const endTime = useGameStore((state: any) => state.endTime)

    const ringRef = useRef<THREE.Mesh>(null)

    useFrame((state) => {
        // Visual effects
        if (ringRef.current) {
            const time = state.clock.elapsedTime
            if (status === 'won') {
                // Celebration pulse
                const scale = 1 + Math.sin(time * 10) * 0.2
                ringRef.current.scale.set(scale, 1, scale)
                const material = ringRef.current.material as THREE.MeshStandardMaterial
                material.opacity = 0.8
                material.emissiveIntensity = 2
                material.color.setHSL((time * 0.5) % 1, 1, 0.5) // Rainbow
            } else {
                // Idle pulse
                const scale = 1 + Math.sin(time * 2) * 0.1
                ringRef.current.scale.set(scale, 1, scale)
                const material = ringRef.current.material as THREE.MeshStandardMaterial
                material.opacity = 0.3
                material.emissiveIntensity = 0.5
                material.color.set('yellow')
            }
        }
    })

    const getElapsedTime = () => {
        if (endTime && startTime) {
            return ((endTime - startTime) / 1000).toFixed(2)
        }
        return "0.00"
    }

    return (
        <group position={position}>
            {/* Sensor Collider - Instant Win */}
            <CylinderCollider
                args={[0.5, 1]}
                sensor
                onIntersectionEnter={({ other }) => {
                    if (other.rigidBodyObject?.name === 'slime' && status === 'playing') {
                        setStatus('won')
                    }
                }}
            />

            {/* Base */}
            <mesh position={[0, 0.5, 0]}>
                <cylinderGeometry args={[1, 1, 0.2, 32]} />
                <meshStandardMaterial color="gold" emissive="orange" emissiveIntensity={0.5} />
            </mesh>

            {/* Goal Ring / Beam */}
            <mesh ref={ringRef} position={[0, 1, 0]}>
                <cylinderGeometry args={[0.8, 0.8, 2, 32]} />
                <meshStandardMaterial color="yellow" transparent opacity={0.3} emissive="yellow" emissiveIntensity={0.5} />
            </mesh>

            {/* Win Effects */}
            {status === 'won' && (
                <>
                    <Fireworks />
                    <Text
                        position={[0, 4, 0]}
                        fontSize={1.2}
                        color="gold"
                        anchorX="center"
                        anchorY="middle"
                        outlineWidth={0.1}
                        outlineColor="black"
                    >
                        CLEAR!
                    </Text>
                    <Text
                        position={[0, 2.5, 0]}
                        fontSize={0.8}
                        color="white"
                        anchorX="center"
                        anchorY="middle"
                        outlineWidth={0.05}
                        outlineColor="black"
                    >
                        {getElapsedTime()}s
                    </Text>
                </>
            )}

            {status === 'playing' && (
                <Text
                    position={[0, 2.5, 0]}
                    fontSize={1}
                    color="gold"
                    anchorX="center"
                    anchorY="middle"
                    outlineWidth={0.1}
                    outlineColor="white"
                >
                    GOAL
                </Text>
            )}
        </group>
    )
}
