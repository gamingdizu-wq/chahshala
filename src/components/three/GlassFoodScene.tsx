import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Float, Sparkles } from '@react-three/drei'
import type { Group, Mesh } from 'three'
import { useTheme } from '@/lib/theme-context'

function canUseWebGL(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    )
  } catch {
    return false
  }
}

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

function FloatingCulinaryCluster({ isDark }: { isDark: boolean }) {
  const clusterRef = useRef<Group>(null)
  const ringRef = useRef<Mesh>(null)

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    if (clusterRef.current) {
      clusterRef.current.rotation.y = Math.sin(t * 0.25) * 0.28 + state.pointer.x * 0.22
      clusterRef.current.rotation.x = Math.cos(t * 0.2) * 0.1 - state.pointer.y * 0.14
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.22
    }
  })

  return (
    <group ref={clusterRef}>
      {/* Central frosted glass cloche / dome */}
      <Float speed={1.8} rotationIntensity={0.35} floatIntensity={0.7}>
        <mesh position={[0, 0.15, 0]}>
          <icosahedronGeometry args={[1.15, 1]} />
          <meshPhysicalMaterial
            color={isDark ? '#2779a7' : '#3d93c4'}
            roughness={0.14}
            metalness={0.1}
            transmission={0.68}
            thickness={1.4}
            ior={1.45}
            transparent
            opacity={0.86}
          />
        </mesh>

        {/* Warm vermilion culinary core sphere inside glass */}
        <mesh position={[0, 0.15, 0]}>
          <sphereGeometry args={[0.56, 32, 32]} />
          <meshStandardMaterial
            color="#D14836"
            emissive="#D14836"
            emissiveIntensity={0.5}
            roughness={0.28}
            metalness={0.15}
          />
        </mesh>
      </Float>

      {/* Orbiting warm gold glass platter ring */}
      <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0.3, 0]} position={[0, -0.05, 0]}>
        <torusGeometry args={[1.85, 0.08, 24, 96]} />
        <meshStandardMaterial
          color="#ECD06F"
          emissive="#ECD06F"
          emissiveIntensity={0.35}
          roughness={0.2}
          metalness={0.75}
        />
      </mesh>

      {/* Floating garnish / spice orbs */}
      <Float speed={2.4} rotationIntensity={0.8} floatIntensity={1.1}>
        <mesh position={[-1.75, 0.95, 0.45]}>
          <octahedronGeometry args={[0.34, 0]} />
          <meshStandardMaterial
            color="#D14836"
            emissive="#D14836"
            emissiveIntensity={0.35}
            roughness={0.25}
            metalness={0.3}
          />
        </mesh>
      </Float>

      <Float speed={2.1} rotationIntensity={0.6} floatIntensity={0.9}>
        <mesh position={[1.8, -0.65, 0.6]}>
          <dodecahedronGeometry args={[0.32, 0]} />
          <meshPhysicalMaterial
            color="#2779a7"
            roughness={0.15}
            metalness={0.2}
            transmission={0.55}
            thickness={0.8}
          />
        </mesh>
      </Float>

      <Float speed={1.6} rotationIntensity={0.5} floatIntensity={0.85}>
        <mesh position={[1.45, 1.15, -0.4]}>
          <torusKnotGeometry args={[0.24, 0.075, 64, 16]} />
          <meshStandardMaterial
            color="#ECD06F"
            emissive="#ECD06F"
            emissiveIntensity={0.4}
            roughness={0.25}
            metalness={0.5}
          />
        </mesh>
      </Float>

      <Sparkles
        count={28}
        scale={5.2}
        size={2.2}
        speed={0.35}
        color={isDark ? '#ECD06F' : '#2779a7'}
        opacity={0.7}
      />
    </group>
  )
}

function StaticGlassFallback({ className = '' }: { className?: string }) {
  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <div className="relative h-56 w-56 sm:h-64 sm:w-64">
        <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#2779a7]/35 via-[#ECD06F]/25 to-[#D14836]/35 blur-2xl" />
        <div className="glass-surface absolute inset-5 rounded-3xl rotate-12 border border-white/20" />
        <div className="glass-surface-strong absolute inset-9 flex items-center justify-center rounded-full border border-[#ECD06F]/45 shadow-[0_0_50px_rgba(209,72,54,0.35)]">
          <div className="h-20 w-20 rounded-full bg-gradient-to-br from-[#D14836] via-[#c7402f] to-[#ECD06F] shadow-lg" />
        </div>
        <div className="absolute -right-2 top-6 h-11 w-11 rounded-2xl bg-gradient-to-br from-[#2779a7]/90 to-[#3d93c4]/85 shadow-lg backdrop-blur-md" />
        <div className="absolute -left-2 bottom-8 h-9 w-9 rounded-full bg-gradient-to-br from-[#ECD06F] to-[#D14836]/85 shadow-lg" />
      </div>
    </div>
  )
}

export interface GlassFoodSceneProps {
  className?: string
  heightClassName?: string
}

/**
 * Interactive 3D glassmorphism centerpiece rendered with React Three Fiber.
 * Automatically falls back to a lightweight CSS glass visual when WebGL is
 * unavailable or the user prefers reduced motion.
 */
export function GlassFoodScene({
  className = '',
  heightClassName = 'h-[300px] sm:h-[360px] lg:h-[420px]',
}: GlassFoodSceneProps) {
  const { theme } = useTheme()
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const webglSupported = useMemo(() => canUseWebGL(), [])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setPrefersReducedMotion(media.matches)
    update()
    media.addEventListener?.('change', update)
    return () => media.removeEventListener?.('change', update)
  }, [])

  if (!webglSupported || prefersReducedMotion) {
    return (
      <div className={`relative w-full ${heightClassName} ${className}`}>
        <StaticGlassFallback />
      </div>
    )
  }

  return (
    <div
      className={`relative w-full ${heightClassName} ${className}`}
      aria-label="Interactive 3D glass food visual"
    >
      <WebGLErrorBoundary fallback={<StaticGlassFallback />}>
        <Suspense fallback={<StaticGlassFallback />}>
          <Canvas
            dpr={[1, 1.75]}
            camera={{ position: [0, 0.25, 5.2], fov: 42 }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          >
            <ambientLight intensity={theme === 'dark' ? 0.65 : 0.95} />
            <directionalLight position={[4, 6, 4]} intensity={1.45} color="#ffffff" />
            <pointLight position={[-4, -2, 3]} intensity={1.6} color="#2779a7" />
            <pointLight position={[3, 2, -2]} intensity={1.4} color="#D14836" />
            <FloatingCulinaryCluster isDark={theme === 'dark'} />
          </Canvas>
        </Suspense>
      </WebGLErrorBoundary>
    </div>
  )
}
