import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X, ArrowRight, Sparkles } from 'lucide-react'
import { NexoraLogo } from '../common/NexoraLogo'
import { HealthIndicator } from '../common/HealthIndicator'
import { Button } from '../common/Button'
import { useAuth } from '../../context/AuthContext'

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { isAuthenticated } = useAuth()

  return (
    <header className="sticky top-0 z-40 bg-[#0B1220]/80 backdrop-blur-xl border-b border-[#1A2946]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center space-x-3 group">
          <div className="w-10 h-10 rounded-xl bg-[#0F182A] border border-[#1E2D4A] flex items-center justify-center p-1.5 shadow-glow-cyan-sm group-hover:shadow-glow-cyan transition-shadow">
            <NexoraLogo className="w-full h-full" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center space-x-1.5">
              <span className="text-xl font-bold tracking-tight text-white font-sans">
                Nexora
              </span>
              <span className="text-xl font-extrabold text-cyan-400">AI</span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono tracking-wider uppercase">
              Career Intelligence
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-slate-300">
          <a
            href="#features"
            className="hover:text-cyan-400 transition-colors"
          >
            Capabilities
          </a>
          <a
            href="#architecture"
            className="hover:text-cyan-400 transition-colors"
          >
            Intelligence Engine
          </a>
          <a
            href="#workflow"
            className="hover:text-cyan-400 transition-colors"
          >
            How it Works
          </a>
          <Link
            to="/dashboard"
            className="hover:text-cyan-400 transition-colors flex items-center space-x-1"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Platform Demo</span>
          </Link>
        </nav>

        {/* Right Section Actions */}
        <div className="hidden md:flex items-center space-x-4">
          <HealthIndicator compact />

          {isAuthenticated ? (
            <Link to="/dashboard">
              <Button variant="primary" size="sm" icon={<ArrowRight className="w-4 h-4" />} iconPosition="right">
                Open Dashboard
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Get Started
                </Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu trigger */}
        <div className="flex md:hidden items-center space-x-2">
          <HealthIndicator compact />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl text-slate-400 hover:text-white bg-[#0F182A] border border-[#1E2D4A]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#0F182A] border-b border-[#1E2D4A] px-4 pt-4 pb-6 space-y-4">
          <div className="flex flex-col space-y-3 text-sm font-medium text-slate-200">
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1 hover:text-cyan-400"
            >
              Capabilities
            </a>
            <a
              href="#architecture"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1 hover:text-cyan-400"
            >
              Intelligence Engine
            </a>
            <a
              href="#workflow"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1 hover:text-cyan-400"
            >
              How it Works
            </a>
            <Link
              to="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1 text-cyan-400 flex items-center space-x-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>Platform Dashboard</span>
            </Link>
          </div>

          <div className="pt-4 border-t border-[#1A2946] flex flex-col space-y-2">
            <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
              <Button variant="secondary" className="w-full">
                Sign In
              </Button>
            </Link>
            <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
              <Button variant="primary" className="w-full">
                Get Started Free
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}
