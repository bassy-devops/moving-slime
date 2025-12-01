import { RigidBody, RapierRigidBody } from '@react-three/rapier'
import { useRef, useState, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../store/useGameStore'
import { MeshDistortMaterial } from '@react-three/drei'

function Face() {
    const [blink, setBlink] = useState(false)

    useEffect(() => {
        const blinkLoop = () => {
            setBlink(true)
            setTimeout(() => setBlink(false), 150)
            setTimeout(blinkLoop, Math.random() * 2000 + 2000)
        }
        const timeout = setTimeout(blinkLoop, 2000)
        return () => clearTimeout(timeout)
    }, [])

    return (
        <group position={[0, 0.1, 0.35]}>
            {/* Eyes - Bigger and cuter */}
            <mesh position={[-0.2, 0.1, 0]} scale={[1, blink ? 0.1 : 1, 1]}>
                <sphereGeometry args={[0.1, 32, 32]} />
                <meshStandardMaterial color="black" roughness={0.2} />
                {/* Eye shine */}
                <mesh position={[0.03, 0.03, 0.08]}>
                    <sphereGeometry args={[0.03, 16, 16]} />
                    <meshBasicMaterial color="white" />
                </mesh>
            </mesh>
            <mesh position={[0.2, 0.1, 0]} scale={[1, blink ? 0.1 : 1, 1]}>
                <sphereGeometry args={[0.1, 32, 32]} />
                <meshStandardMaterial color="black" roughness={0.2} />
                {/* Eye shine */}
                <mesh position={[-0.03, 0.03, 0.08]}>
                    <sphereGeometry args={[0.03, 16, 16]} />
                    <meshBasicMaterial color="white" />
                </mesh>
            </mesh>

            {/* Cheeks (Blush) */}
            <mesh position={[-0.3, -0.05, -0.05]}>
                <sphereGeometry args={[0.07, 16, 16]} />
                <meshStandardMaterial color="#ffaaaa" transparent opacity={0.6} roughness={1} />
            </mesh>
            <mesh position={[0.3, -0.05, -0.05]}>
                <sphereGeometry args={[0.07, 16, 16]} />
                <meshStandardMaterial color="#ffaaaa" transparent opacity={0.6} roughness={1} />
            </mesh>

            {/* Mouth - Smile */}
            <mesh position={[0, -0.05, 0]} rotation={[0, 0, 0]}>
                <torusGeometry args={[0.06, 0.02, 16, 32, Math.PI]} />
                <meshStandardMaterial color="black" roughness={0.2} />
            </mesh>
        </group>
    )
}

export function Slime() {
    const rigidBody = useRef<RapierRigidBody>(null)
    const meshRef = useRef<THREE.Mesh>(null)
    const visualRef = useRef<THREE.Group>(null)

    // Use individual selectors to avoid object creation and shallow comparison issues
    const status = useGameStore((state: any) => state.status)
    const setStatus = useGameStore((state: any) => state.setStatus)
    const triggerJump = useGameStore((state: any) => state.triggerJump)
    const lastJumpTime = useRef(0)

    // Subscribe to jump trigger
    useEffect(() => {
        if (triggerJump > lastJumpTime.current && rigidBody.current && status === 'playing') {
            lastJumpTime.current = triggerJump

            // Apply a jump impulse (reduced for half-height limit)
            rigidBody.current.applyImpulse({ x: 0, y: 3, z: 0 }, true)

            // Add some random torque for fun
            rigidBody.current.applyTorqueImpulse({
                x: (Math.random() - 0.5) * 2,
                y: (Math.random() - 0.5) * 2,
                z: (Math.random() - 0.5) * 2
            }, true)
        }
    }, [triggerJump, status])

    useFrame((state, delta) => {
        if (!rigidBody.current) return

        // Read tilt transiently to avoid re-renders
        const { tiltX, tiltZ } = useGameStore.getState()

        const vel = rigidBody.current.linvel()
        const pos = rigidBody.current.translation()

        // Reset if fallen
        if (pos.y < -10 && status === 'playing') {
            setStatus('lost')
        }

        // Climbing Logic: Apply force UP the slope
        // +X tilt -> Z goes down. Slope up is -Z.
        // +Z tilt -> X goes up. Slope up is +X.
        // Climbing Logic: Apply force UP the slope
        // Make it a bit clumsy - not perfectly up the slope always
        const climbStrength = 5.0
        const noiseX = (Math.random() - 0.5) * 0.5
        const noiseZ = (Math.random() - 0.5) * 0.5

        rigidBody.current.applyImpulse({
            x: (tiltZ + noiseX) * climbStrength * 0.02,
            y: 0,
            z: (-tiltX + noiseZ) * climbStrength * 0.02
        }, true)

        // Baby-like Clumsy Movement
        // Always add a little bit of random "wobble" or "crawling" attempt
        if (Math.random() < 0.1) { // 10% chance per frame
            const babyForce = 0.5 // Increased from 0.3 for more lateral movement
            rigidBody.current.applyImpulse({
                x: (Math.random() - 0.5) * babyForce,
                y: Math.random() * 0.1, // Reduced hop height
                z: (Math.random() - 0.5) * babyForce
            }, true)

            // Random rotation/torque for clumsiness - REDUCED significantly
            rigidBody.current.applyTorqueImpulse({
                x: (Math.random() - 0.5) * 0.05, // Reduced from 0.2
                y: (Math.random() - 0.5) * 0.05,
                z: (Math.random() - 0.5) * 0.05
            }, true)
        }

        // Crawling/Scooting on steeper slopes
        const tiltMagnitude = Math.sqrt(tiltX * tiltX + tiltZ * tiltZ)
        const isCrawlingAngle = tiltMagnitude > Math.PI / 12 && tiltMagnitude < Math.PI / 6

        if (isCrawlingAngle) {
            rigidBody.current.setLinearDamping(2)
            // More frequent scoots when trying to climb
            if (Math.random() < 0.1) {
                const scootForce = 0.6
                rigidBody.current.applyImpulse({
                    x: Math.sin(tiltX) * scootForce,
                    y: 0.3,
                    z: Math.sin(tiltZ) * scootForce
                }, true)
            }
        } else {
            rigidBody.current.setLinearDamping(0.5)
        }

        // Organic Jump logic with Height Limit
        // Limit jump to 0.5x height (half of slime height)
        // Slime radius is 0.5, diameter is 1.0, so 0.5x = 0.5 units
        // Center starts at y=0.5 when on ground, so max center height is ~1.0
        if (Math.abs(vel.y) < 0.1 && pos.y < 1.0) {
            // Random jump interval (approx every 1-3 seconds)
            if (Math.random() < 0.015) {
                // Reduced jump force for lower jumps
                const jumpStrength = 2 + Math.random() * 1
                rigidBody.current.applyImpulse({ x: 0, y: jumpStrength, z: 0 }, true)
            }
            // Random rotation/torque for liveliness
            rigidBody.current.applyTorqueImpulse({
                x: (Math.random() - 0.5) * 0.5,
                y: (Math.random() - 0.5) * 0.5,
                z: (Math.random() - 0.5) * 0.5
            }, true)
        }

        // Visuals: Squash & Stretch + Breathing + Directional Face
        if (visualRef.current) {
            const speedY = vel.y

            // Squash and stretch based on velocity
            const squashFactor = 1 + Math.max(Math.min(speedY * 0.1, 0.5), -0.5)

            // Breathing animation (sine wave)
            const time = state.clock.elapsedTime
            const breathingSpeed = 2
            const breathingAmount = 0.05
            const breathingScale = 1 + Math.sin(time * breathingSpeed) * breathingAmount

            // Combine effects
            const targetScaleY = squashFactor * breathingScale
            const targetScaleXZ = (1 / Math.sqrt(squashFactor)) * (1 + Math.cos(time * breathingSpeed) * breathingAmount * 0.5) // Inverse breathing for volume preservation-ish

            visualRef.current.scale.lerp(new THREE.Vector3(targetScaleXZ, targetScaleY, targetScaleXZ), 0.1)

            // Look at direction
            // We rotate the visual group to face the velocity
            if (Math.abs(vel.x) > 0.1 || Math.abs(vel.z) > 0.1) {
                const angle = Math.atan2(vel.x, vel.z)
                // Smooth rotation
                const targetQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle)
                visualRef.current.quaternion.slerp(targetQ, 0.1)
            }
        }
    })

    return (
        <RigidBody
            ref={rigidBody}
            name="slime"
            colliders="ball"
            restitution={0.8}
            friction={0.5}
            position={[0, 5, 0]}
            linearDamping={0.5}
            angularDamping={0.5}
            enabledRotations={[false, true, false]} // Lock X/Z rotation to prevent rolling, allow turning
        >
            <group ref={visualRef}>
                <mesh castShadow>
                    <sphereGeometry args={[0.5, 64, 64]} />
                    <MeshDistortMaterial
                        color="#00ff88"
                        roughness={0.1}
                        metalness={0.1}
                        transmission={0.5}
                        thickness={1}
                        distort={0.4}
                        speed={3}
                    />
                </mesh>
                <Face />
            </group>
        </RigidBody>
    )
}
