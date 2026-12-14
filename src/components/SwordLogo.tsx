'use client'

interface SwordLogoProps {
  className?: string
}

/**
 * Minimalist geometric Flying Sword Emblem (一剑凌空)
 * Designed specifically for 剑仙 (yhy0)
 */
export default function SwordLogo({ className = 'w-6 h-6' }: SwordLogoProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      {/* Tapered diagonal flying sword blade */}
      <path
        d="M38.5 7.5L17.5 28.5L19.5 30.5L40.5 9.5L42 6L38.5 7.5Z"
        fill="currentColor"
      />
      {/* Central ridge gleam */}
      <path
        d="M39.5 8.5L19.5 28.5"
        stroke="var(--accent)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {/* Minimalist wing crossguard (剑格) */}
      <path
        d="M12.5 24.5L23.5 35.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Sword hilt (剑柄) */}
      <path
        d="M16 32L9.5 38.5"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Cinnabar / amber sword-qi pommel & trailing spark */}
      <circle cx="8" cy="40" r="2.6" fill="var(--accent)" />
      {/* Subtle sweeping sword-qi crescent aura */}
      <path
        d="M11 16C18 10 28 9 35 12"
        stroke="var(--accent)"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
    </svg>
  )
}
