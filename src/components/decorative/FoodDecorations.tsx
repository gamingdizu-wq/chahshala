import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'

export type AnimationSpeed = 'slow' | 'normal' | 'fast' | 'none'

export interface DecorativeIngredientProps {
  className?: string
  width?: number | string
  height?: number | string
  rotation?: number
  opacity?: number
  animationSpeed?: AnimationSpeed
  animationDelay?: string
  zIndex?: number
  style?: CSSProperties
}

function getAnimationStyle(
  kind: 'leaf' | 'driftA' | 'driftB',
  speed: AnimationSpeed = 'normal',
  delay?: string,
): CSSProperties {
  if (speed === 'none') return {}
  const durationMap: Record<Exclude<AnimationSpeed, 'none'>, string> = {
    slow: kind === 'leaf' ? '9.2s' : '10.5s',
    normal: kind === 'leaf' ? '6.8s' : '7.4s',
    fast: kind === 'leaf' ? '5.1s' : '5.6s',
  }
  const nameMap = {
    leaf: 'sway-leaf',
    driftA: 'natural-drift-a',
    driftB: 'natural-drift-b',
  }
  return {
    animationName: nameMap[kind],
    animationDuration: durationMap[speed],
    animationTimingFunction: 'cubic-bezier(0.42, 0, 0.58, 1)',
    animationIterationCount: 'infinite',
    animationDelay: delay,
  }
}

function buildOuterStyle(
  props: DecorativeIngredientProps,
  animKind: 'leaf' | 'driftA' | 'driftB',
): CSSProperties {
  const {
    width,
    height,
    opacity = 1,
    animationSpeed = 'normal',
    animationDelay,
    zIndex,
    style,
  } = props
  return {
    width,
    height,
    opacity,
    zIndex,
    ...style,
    ...getAnimationStyle(animKind, animationSpeed, animationDelay),
  }
}

function RealisticIngredientCutout({
  src,
  alt,
  className,
  animKind,
  props,
}: {
  src: string
  alt: string
  className?: string
  animKind: 'leaf' | 'driftA' | 'driftB'
  props: DecorativeIngredientProps
}) {
  const { rotation = 0 } = props
  return (
    <div
      aria-hidden="true"
      style={buildOuterStyle(props, animKind)}
      className={cn('pointer-events-none select-none absolute will-change-transform', className)}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        style={rotation ? { transform: `rotate(${rotation}deg)` } : undefined}
        className="h-full w-full object-contain drop-shadow-[0_12px_18px_rgba(68,38,16,0.22)]"
      />
    </div>
  )
}

/**
 * Photorealistic fresh basil, crinkled mint, or paired sweet basil leaves.
 */
export function FloatingLeaf({
  className,
  width = 62,
  height = 62,
  variant = 'basil',
  ...rest
}: DecorativeIngredientProps & { variant?: 'basil' | 'mint' | 'basil-pair' }) {
  const srcMap = {
    basil: '/images/ingredients/basil-leaf.png',
    mint: '/images/ingredients/mint-leaf.png',
    'basil-pair': '/images/ingredients/basil-pair.png',
  }
  return (
    <RealisticIngredientCutout
      src={srcMap[variant]}
      alt=""
      className={className}
      animKind="leaf"
      props={{ width, height, ...rest }}
    />
  )
}

/**
 * Photorealistic cherry tomato, sliced tomato, or juicy tomato wedge.
 */
export function FloatingTomato({
  className,
  width = 58,
  height = 58,
  variant = 'cherry',
  ...rest
}: DecorativeIngredientProps & { variant?: 'cherry' | 'slice' | 'wedge' }) {
  const srcMap = {
    cherry: '/images/ingredients/cherry-tomato.png',
    slice: '/images/ingredients/tomato-slice.png',
    wedge: '/images/ingredients/tomato-wedge.png',
  }
  return (
    <RealisticIngredientCutout
      src={srcMap[variant]}
      alt=""
      className={className}
      animKind={variant === 'slice' ? 'driftA' : 'driftB'}
      props={{ width, height, ...rest }}
    />
  )
}

/**
 * Photorealistic fresh lemon or lime slice with natural drift.
 */
export function FloatingLemon({
  className,
  width = 58,
  height = 58,
  variant = 'lemon',
  ...rest
}: DecorativeIngredientProps & { variant?: 'lemon' | 'lime' }) {
  return (
    <RealisticIngredientCutout
      src="/images/ingredients/lemon-slice.png"
      alt=""
      className={className}
      animKind="driftB"
      props={{
        width,
        height,
        ...rest,
        style:
          variant === 'lime'
            ? { filter: 'hue-rotate(58deg) saturate(1.15)', ...rest.style }
            : rest.style,
      }}
    />
  )
}

/**
 * Photorealistic glossy red or green chilli pepper with natural drift.
 */
export function FloatingChilli({
  className,
  width = 56,
  height = 56,
  variant = 'red',
  ...rest
}: DecorativeIngredientProps & { variant?: 'red' | 'green' }) {
  return (
    <RealisticIngredientCutout
      src="/images/ingredients/red-chilli.png"
      alt=""
      className={className}
      animKind="driftA"
      props={{
        width,
        height,
        ...rest,
        style:
          variant === 'green'
            ? { filter: 'hue-rotate(105deg) saturate(1.2) brightness(0.95)', ...rest.style }
            : rest.style,
      }}
    />
  )
}

/**
 * Photorealistic fresh coriander sprig with natural sway.
 */
export function FloatingCoriander({
  className,
  width = 60,
  height = 60,
  ...rest
}: DecorativeIngredientProps) {
  return (
    <RealisticIngredientCutout
      src="/images/ingredients/coriander-sprig.png"
      alt=""
      className={className}
      animKind="leaf"
      props={{ width, height, ...rest }}
    />
  )
}

/**
 * Subtle herb accent for hero depth.
 */
export function FloatingGarlic({
  className,
  width = 42,
  height = 42,
  ...rest
}: DecorativeIngredientProps) {
  return (
    <RealisticIngredientCutout
      src="/images/ingredients/mint-leaf.png"
      alt=""
      className={className}
      animKind="driftB"
      props={{ width, height, ...rest }}
    />
  )
}

/**
 * Ambient photorealistic floating leaves, tomatoes, chillies, and herbs along page margins
 * across all routes, never blocking interactive UI or content.
 */
export function AmbientPageIngredients() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] overflow-hidden select-none"
    >
      <FloatingLeaf
        variant="basil-pair"
        width={62}
        height={62}
        rotation={-18}
        opacity={0.78}
        animationSpeed="slow"
        animationDelay="0s"
        className="left-1.5 top-24 hidden lg:block"
      />
      <FloatingTomato
        variant="cherry"
        width={42}
        height={42}
        rotation={12}
        opacity={0.76}
        animationSpeed="slow"
        animationDelay="1.1s"
        className="right-2.5 top-28 hidden lg:block"
      />
      <FloatingTomato
        variant="wedge"
        width={52}
        height={52}
        rotation={-22}
        opacity={0.72}
        animationSpeed="normal"
        animationDelay="0.6s"
        className="left-2 top-[44%] hidden xl:block"
      />
      <FloatingChilli
        variant="green"
        width={48}
        height={48}
        rotation={26}
        opacity={0.74}
        animationSpeed="slow"
        animationDelay="1.8s"
        className="right-3 top-[46%] hidden xl:block"
      />
      <FloatingCoriander
        width={54}
        height={54}
        rotation={14}
        opacity={0.72}
        animationSpeed="normal"
        animationDelay="2.3s"
        className="left-3 top-[70%] hidden 2xl:block"
      />
      <FloatingTomato
        variant="slice"
        width={50}
        height={50}
        rotation={-15}
        opacity={0.7}
        animationSpeed="slow"
        animationDelay="0.9s"
        className="right-4 top-[72%] hidden 2xl:block"
      />
      <FloatingLemon
        variant="lemon"
        width={48}
        height={48}
        rotation={24}
        opacity={0.68}
        animationSpeed="slow"
        animationDelay="1.6s"
        className="left-3 bottom-20 hidden lg:block"
      />
      <FloatingLeaf
        variant="mint"
        width={52}
        height={52}
        rotation={30}
        opacity={0.76}
        animationSpeed="normal"
        animationDelay="1.4s"
        className="right-3 bottom-24 hidden lg:block"
      />
      <FloatingChilli
        variant="red"
        width={44}
        height={44}
        rotation={-28}
        opacity={0.7}
        animationSpeed="normal"
        animationDelay="2.6s"
        className="right-10 top-[20%] hidden 2xl:block"
      />
    </div>
  )
}

/**
 * Soft organic background blob or circle for section depth.
 */
export function OrganicShape({
  className,
  color = 'var(--bg-peach)',
  opacity = 1,
  rotation = 0,
  zIndex = 0,
  style,
}: {
  className?: string
  color?: string
  opacity?: number
  rotation?: number
  zIndex?: number
  style?: CSSProperties
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 560 440"
      fill="none"
      style={{
        color,
        opacity,
        zIndex,
        transform: rotation ? `rotate(${rotation}deg)` : undefined,
        ...style,
      }}
      className={cn('pointer-events-none select-none absolute', className)}
    >
      <path
        d="M185 38C252 6 338 22 396 86C452 148 525 198 518 274C510 356 420 398 318 402C214 406 86 382 54 304C22 226 116 70 185 38Z"
        fill="currentColor"
      />
    </svg>
  )
}

/**
 * Minimal decorative circle for warm cream backgrounds.
 */
export function DecorativeCircle({
  className,
  size = 120,
  color = 'var(--bg-peach)',
  opacity = 0.45,
  zIndex = 0,
  style,
}: {
  className?: string
  size?: number | string
  color?: string
  opacity?: number
  zIndex?: number
  style?: CSSProperties
}) {
  return (
    <div
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        opacity,
        zIndex,
        ...style,
      }}
      className={cn('pointer-events-none select-none absolute rounded-full', className)}
    />
  )
}

/**
 * Food photograph wrapper with natural drop shadow and consistent aspect framing.
 */
export function FoodImage({
  src,
  alt,
  className,
  fit = 'contain',
  priority = false,
  style,
}: {
  src: string
  alt: string
  className?: string
  fit?: 'contain' | 'cover'
  priority?: boolean
  style?: CSSProperties
}) {
  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      style={style}
      className={cn(
        fit === 'cover' ? 'object-cover' : 'object-contain',
        'drop-shadow-[0_18px_28px_rgba(68,38,16,0.18)]',
        className,
      )}
    />
  )
}
