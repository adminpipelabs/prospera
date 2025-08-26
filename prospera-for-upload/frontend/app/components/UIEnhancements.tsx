'use client'

import { useState, useEffect } from 'react'

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  color?: 'blue' | 'green' | 'purple' | 'white'
}

export function LoadingSpinner({ size = 'md', color = 'blue' }: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8', 
    lg: 'h-12 w-12'
  }
  
  const colorClasses = {
    blue: 'border-blue-500',
    green: 'border-green-500',
    purple: 'border-purple-500',
    white: 'border-white'
  }

  return (
    <div className={`animate-spin rounded-full border-b-2 ${sizeClasses[size]} ${colorClasses[color]}`}></div>
  )
}

interface GradientBackgroundProps {
  children: React.ReactNode
  variant?: 'dark' | 'blue' | 'purple'
}

export function GradientBackground({ children, variant = 'dark' }: GradientBackgroundProps) {
  const variants = {
    dark: 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900',
    blue: 'bg-gradient-to-br from-blue-900 via-gray-900 to-blue-800', 
    purple: 'bg-gradient-to-br from-purple-900 via-gray-900 to-purple-800'
  }

  return (
    <div className={`min-h-screen ${variants[variant]}`}>
      {children}
    </div>
  )
}

interface AnimatedCardProps {
  children: React.ReactNode
  className?: string
  delay?: number
}

export function AnimatedCard({ children, className = '', delay = 0 }: AnimatedCardProps) {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), delay)
    return () => clearTimeout(timer)
  }, [delay])

  return (
    <div 
      className={`
        transition-all duration-700 ease-out
        ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}
        ${className}
      `}
    >
      {children}
    </div>
  )
}

interface StatusIndicatorProps {
  status: 'online' | 'offline' | 'loading'
  label?: string
}

export function StatusIndicator({ status, label }: StatusIndicatorProps) {
  const statusConfig = {
    online: { color: 'bg-green-500', text: 'Online', pulse: 'animate-pulse' },
    offline: { color: 'bg-red-500', text: 'Offline', pulse: '' },
    loading: { color: 'bg-yellow-500', text: 'Connecting...', pulse: 'animate-pulse' }
  }

  const config = statusConfig[status]

  return (
    <div className="flex items-center space-x-2">
      <div className={`w-2 h-2 rounded-full ${config.color} ${config.pulse}`}></div>
      {label && <span className="text-sm text-gray-300">{label || config.text}</span>}
    </div>
  )
}

interface ProgressBarProps {
  progress: number
  color?: 'blue' | 'green' | 'purple' | 'red' | 'yellow'
  showLabel?: boolean
  label?: string
}

export function ProgressBar({ progress, color = 'blue', showLabel = true, label }: ProgressBarProps) {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-green-500', 
    purple: 'bg-purple-500',
    red: 'bg-red-500',
    yellow: 'bg-yellow-500'
  }

  const clampedProgress = Math.min(Math.max(progress, 0), 100)

  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-300">
            {label || 'Progress'}
          </span>
          <span className="text-sm text-gray-400">{clampedProgress}%</span>
        </div>
      )}
      <div className="w-full bg-gray-700 rounded-full h-2">
        <div 
          className={`h-2 rounded-full transition-all duration-300 ${colorClasses[color]}`}
          style={{ width: `${clampedProgress}%` }}
        ></div>
      </div>
    </div>
  )
}

interface NotificationToastProps {
  message: string
  type: 'success' | 'error' | 'warning' | 'info'
  onClose: () => void
}

export function NotificationToast({ message, type, onClose }: NotificationToastProps) {
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false)
      setTimeout(onClose, 300)
    }, 5000)
    return () => clearTimeout(timer)
  }, [onClose])

  const typeConfig = {
    success: { bg: 'bg-green-900', border: 'border-green-500', icon: '✅' },
    error: { bg: 'bg-red-900', border: 'border-red-500', icon: '❌' },
    warning: { bg: 'bg-yellow-900', border: 'border-yellow-500', icon: '⚠️' },
    info: { bg: 'bg-blue-900', border: 'border-blue-500', icon: 'ℹ️' }
  }

  const config = typeConfig[type]

  return (
    <div 
      className={`
        fixed top-4 right-4 z-50 p-4 rounded-lg border-l-4 shadow-lg
        transition-all duration-300 ease-out
        ${config.bg} ${config.border}
        ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-full'}
      `}
    >
      <div className="flex items-center space-x-3">
        <span className="text-lg">{config.icon}</span>
        <span className="text-white font-medium">{message}</span>
        <button
          onClick={() => setIsVisible(false)}
          className="text-gray-400 hover:text-white transition-colors"
        >
          ×
        </button>
      </div>
    </div>
  )
}

interface GlassCardProps {
  children: React.ReactNode
  className?: string
}

export function GlassCard({ children, className = '' }: GlassCardProps) {
  return (
    <div 
      className={`
        backdrop-blur-lg bg-white/5 border border-white/10 rounded-xl shadow-xl
        hover:bg-white/10 transition-all duration-300
        ${className}
      `}
    >
      {children}
    </div>
  )
} 