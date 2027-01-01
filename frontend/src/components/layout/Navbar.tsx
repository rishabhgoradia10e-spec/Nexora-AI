import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X, ArrowRight } from 'lucide-react'
import { NexoraLogo } from '../common/NexoraLogo'
import { HealthIndicator } from '../common/HealthIndicator'
import { Button } from '../common/Button'
import { useAuth } from '../../context/AuthContext'

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { isAuthenticated } = useAuth()

  return (
    <header className="sticky top-0 z-40 bg-[#FAFAF8]/95 backdrop-blur-sm border-b border-[#E5E5E0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-lg bg-white border border-[#E5E5E0] flex items-center justify-center p-1">
            <NexoraLogo className="w-full h-full" />
          </div>
          <div className="flex items-center space-x-1">
            <span className="text-lg font-bold tracking-tight text-[#1A1A1A]">
              Nexora
            </span>
            <span className="text-lg font-bold text-[#1F6F5C]">AI</span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center space-x-7 text-sm font-medium text-[#4A4A45]">
          <Link
            to="/#features"
            className="hover:text-[#1F6F5C] transition-colors"
          >
            Capabilities
          </Link>
          <Link
            to="/#architecture"
            className="hover:text-[#1F6F5C] transition-colors"
          >
            Intelligence Engine
          </Link>
          <Link
            to="/#workflow"
            className="hover:text-[#1F6F5C] transition-colors"
          >
            How it Works
          </Link>
          <Link
            to="/dashboard"
            className="hover:text-[#1F6F5C] transition-colors"
          >
            Dashboard
          </Link>
        </nav>

        {/* Right Section Actions */}
        <div className="hidden md:flex items-center space-x-3">
          <HealthIndicator compact theme="light" />

          {isAuthenticated ? (
            <Link to="/dashboard">
              <Button
                variant="primary"
                size="sm"
                theme="light"
                icon={<ArrowRight className="w-4 h-4" />}
                iconPosition="right"
              >
                Open Dashboard
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm" theme="light">
                  Sign In
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm" theme="light">
                  Get Started
                </Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu trigger */}
        <div className="flex md:hidden items-center space-x-2">
          <HealthIndicator compact theme="light" />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="p-2 rounded-lg text-[#1A1A1A] bg-white border border-[#E5E5E0]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-[#E5E5E0] px-4 pt-4 pb-6 space-y-4">
          <div className="flex flex-col space-y-3 text-sm font-medium text-[#1A1A1A]">
            <Link
              to="/#features"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1 hover:text-[#1F6F5C]"
            >
              Capabilities
            </Link>
            <Link
              to="/#architecture"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1 hover:text-[#1F6F5C]"
            >
              Intelligence Engine
            </Link>
            <Link
              to="/#workflow"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1 hover:text-[#1F6F5C]"
            >
              How it Works
            </Link>
            <Link
              to="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1 text-[#1F6F5C] font-semibold"
            >
              Dashboard
            </Link>
          </div>

          <div className="pt-4 border-t border-[#E5E5E0] flex flex-col space-y-2">
            <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
              <Button variant="secondary" theme="light" className="w-full">
                Sign In
              </Button>
            </Link>
            <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
              <Button variant="primary" theme="light" className="w-full">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}
