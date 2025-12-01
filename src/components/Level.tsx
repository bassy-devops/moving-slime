import { RigidBody, RapierRigidBody } from '@react-three/rapier'
import { useFrame } from '@react-three/fiber'
import { useRef, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useGameStore } from '../store/useGameStore'
import { Goal } from './Goal'

export function Level() {
    const rigidBody = useRef<RapierRigidBody>(null)
    const setTriggerJump = useGameStore((state: any) => state.setTriggerJump)
    const setTilt = useGameStore((state: any) => state.setTilt)
    const status = useGameStore((state: any) => state.status)

    const isDragging = useRef(false)
    const targetTilt = useRef({ x: 0, z: 0 })
    const currentTilt = useRef({ x: 0, z: 0 })
    const lastTouch = useRef<{ x: number, y: number, time: number } | null>(null)
    const touchStartTime = useRef(0)

    useEffect(() => {
        const handleMouseDown = () => { isDragging.current = true }
        const handleMouseUp = () => { isDragging.current = false }

        const handleMouseMove = (e: MouseEvent) => {
            if (!isDragging.current) return

            const sensitivity = 0.002
            const maxTilt = Math.PI / 6 // 30 degrees

            // Update target tilt based on movement
            targetTilt.current.x -= e.movementY * sensitivity
            targetTilt.current.z -= e.movementX * sensitivity

            // Clamp
            targetTilt.current.x = Math.max(-maxTilt, Math.min(maxTilt, targetTilt.current.x))
            targetTilt.current.z = Math.max(-maxTilt, Math.min(maxTilt, targetTilt.current.z))
        }

        const handleTouchStart = (e: TouchEvent) => {
            isDragging.current = true
            lastTouch.current = {
                x: e.touches[0].clientX,
                y: e.touches[0].clientY,
                time: Date.now()
            }
            touchStartTime.current = Date.now()
        }

        const handleTouchEnd = (e: TouchEvent) => {
            isDragging.current = false

            // Detect Tap (short duration, little movement)
            if (lastTouch.current) {
                const duration = Date.now() - touchStartTime.current
                // If touch was short (< 200ms) and we didn't drag much, treat as tap
                // Note: We can't check movement distance easily here without tracking total movement, 
                // but usually if it's short it's a tap.
                if (duration < 200) {
                    // Trigger Jump if playing
                    setTriggerJump()
                }
            }
            lastTouch.current = null
        }

        const handleTouchMove = (e: TouchEvent) => {
            if (!isDragging.current || !lastTouch.current) return

            const touch = e.touches[0]
            const deltaX = touch.clientX - lastTouch.current.x
            const deltaY = touch.clientY - lastTouch.current.y

            // Update last touch immediately to avoid large jumps if frame drops
            lastTouch.current = {
                x: touch.clientX,
                y: touch.clientY,
                time: Date.now()
            }

            // Increased sensitivity for mobile (was 0.005)
            const sensitivity = 0.008
            const maxTilt = Math.PI / 6

            targetTilt.current.x -= deltaY * sensitivity
            targetTilt.current.z -= deltaX * sensitivity

            targetTilt.current.x = Math.max(-maxTilt, Math.min(maxTilt, targetTilt.current.x))
            targetTilt.current.z = Math.max(-maxTilt, Math.min(maxTilt, targetTilt.current.z))
        }

        window.addEventListener('mousedown', handleMouseDown)
        window.addEventListener('mouseup', handleMouseUp)
        window.addEventListener('mousemove', handleMouseMove)
        window.addEventListener('touchstart', handleTouchStart)
        window.addEventListener('touchend', handleTouchEnd)
        window.addEventListener('touchmove', handleTouchMove)

        return () => {
            window.removeEventListener('mousedown', handleMouseDown)
            window.removeEventListener('mouseup', handleMouseUp)
            window.removeEventListener('mousemove', handleMouseMove)
            window.removeEventListener('touchstart', handleTouchStart)
            window.removeEventListener('touchend', handleTouchEnd)
            window.removeEventListener('touchmove', handleTouchMove)
        }
    }, [])

    useFrame((_state, delta) => {
        if (rigidBody.current) {
            // Smoothly interpolate current tilt towards target
            const smoothing = 5.0 * delta
            currentTilt.current.x = THREE.MathUtils.lerp(currentTilt.current.x, targetTilt.current.x, smoothing)
            currentTilt.current.z = THREE.MathUtils.lerp(currentTilt.current.z, targetTilt.current.z, smoothing)

            // Update store for Slime logic
            setTilt(currentTilt.current.x, currentTilt.current.z)

            const q = new THREE.Quaternion()
            q.setFromEuler(new THREE.Euler(currentTilt.current.x, 0, currentTilt.current.z))

            rigidBody.current.setNextKinematicRotation(q)
        }
    })

    return (
        <>
            <RigidBody
                ref={rigidBody}
                type="kinematicPosition"
                colliders="cuboid"
                restitution={0.2}
                friction={1}
            >
                <mesh receiveShadow position={[0, 0, 0]}>
                    <boxGeometry args={[20, 1, 20]} />
                    <meshStandardMaterial color="#2a9d8f" /> {/* Golf Green color */}
                </mesh>

                <Goal position={[8, 1, 8]} />

                {/* Random Obstacles */}
                <Obstacles />
            </RigidBody>

            {/* Golf-style Tilt Indicators - Independent of physics */}
            <TiltIndicators />
        </>
    )
}

function Obstacles() {
    // Generate random obstacles
    // Memoize to keep them stable across renders
    const obstacles = useMemo(() => {
        const items: { position: [number, number, number], size: [number, number, number], color: string }[] = []
        const count = 8
        const minDistance = 3 // Min distance from start/goal

        const startPos = new THREE.Vector3(0, 0, 0) // Start is roughly center/origin
        const goalPos = new THREE.Vector3(8, 0, 8)

        for (let i = 0; i < count; i++) {
            let pos = new THREE.Vector3()
            let valid = false
            let attempts = 0

            while (!valid && attempts < 50) {
                // Random position within bounds (-9 to 9)
                pos.set(
                    (Math.random() - 0.5) * 18,
                    0.5, // Half height
                    (Math.random() - 0.5) * 18
                )

                // Check distance from start and goal
                if (pos.distanceTo(startPos) > minDistance && pos.distanceTo(goalPos) > minDistance) {
                    valid = true
                }
                attempts++
            }

            if (valid) {
                items.push({
                    position: [pos.x, pos.y, pos.z],
                    size: [1 + Math.random(), 1, 1 + Math.random()], // Random size
                    color: Math.random() > 0.5 ? '#ff6b6b' : '#4ecdc4' // Random color
                })
            }
        }
        return items
    }, [])

    return (
        <>
            {obstacles.map((obs, i) => (
                <mesh key={i} position={obs.position} castShadow receiveShadow>
                    <boxGeometry args={obs.size} />
                    <meshStandardMaterial color={obs.color} />
                </mesh>
            ))}
        </>
    )
}

function TiltIndicators() {
    const tiltX = useGameStore((state: any) => state.tiltX)
    const tiltZ = useGameStore((state: any) => state.tiltZ)

    // Reduced grid density (4/10 of previous)
    // Previous was 10x10 (100 poles). 4/10 would be ~40 poles.
    // Let's use a 6x6 grid (36 poles) or 7x7 (49 poles). 
    // 6x6 covers the area nicely with wider spacing.
    const count = 6
    const spacing = 3.5 // Wider spacing to cover the 20x20 area
    const offset = (count * spacing) / 2 - spacing / 2

    const indicators = []
    for (let x = 0; x < count; x++) {
        for (let z = 0; z < count; z++) {
            const posX = x * spacing - offset
            const posZ = z * spacing - offset

            // Calculate height based on tilt
            const height = -posZ * Math.sin(tiltX) + posX * Math.sin(tiltZ)

            // Color mapping
            const t = Math.max(-1, Math.min(1, height / 4))

            let color = new THREE.Color()
            if (t > 0) {
                color.setHSL(0.33 - t * 0.33, 1, 0.5) // Green -> Red
            } else {
                color.setHSL(0.33 - t * 0.33, 1, 0.5) // Green -> Blue
            }

            // Adjust Y position to match the tilted plane visually without being attached to it physically
            // The plane pivots around (0,0,0). At (x,z), the y position is exactly 'height'.
            // We want the poles to stick out of the "ground" visual.
            // Since the ground is tilted, we should position the poles at y = height.

            indicators.push(
                <group key={`${x}-${z}`} position={[posX, height, posZ]}>
                    <mesh position={[0, 0.5, 0]}>
                        <cylinderGeometry args={[0.05, 0.05, 1, 8]} />
                        <meshStandardMaterial color={color} />
                    </mesh>
                    <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                        <circleGeometry args={[0.3, 16]} />
                        <meshStandardMaterial color={color} transparent opacity={0.5} />
                    </mesh>
                </group>
            )
        }
    }

    return <group>{indicators}</group>
}
