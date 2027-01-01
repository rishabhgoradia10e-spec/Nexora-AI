import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X, ArrowRight } from 'lucide-react'
import { NexoraLogo } from '../common/NexoraLogo'
import { Button } from '../common/Button'
import { useAuth } from '../../context/AuthContext'

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { isAuthenticated } = useAuth()

  return (
    <header className="sticky top-0 z-40 bg-[#0B1220]/95 backdrop-blur-sm border-b border-[#1A2946]">
      <div className="max-w-[1150px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#0F182A] border border-[#1E2D4A] flex items-center justify-center p-1">
            <NexoraLogo className="w-full h-full" />
          </div>
          <div className="flex items-center space-x-1">
            <span className="text-lg font-bold tracking-tight text-white">Nexora</span>
            <span className="text-lg font-bold text-cyan-400">AI</span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-slate-300">
          <Link to="/#features" className="hover:text-cyan-400 transition-colors duration-150">
            Capabilities
          </Link>
          <Link to="/#workflow" className="hover:text-cyan-400 transition-colors duration-150">
            How it Works
          </Link>
        </nav>

        {/* Right Section Actions */}
        <div className="hidden md:flex items-center space-x-4">
          {isAuthenticated ? (
            <Link to="/dashboard">
              <Button
                variant="primary"
                size="sm"
                icon={<ArrowRight className="w-4 h-4" />}
                iconPosition="right"
              >
                Open Dashboard
              </Button>
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium text-slate-300 hover:text-cyan-400 transition-colors duration-150 px-2 py-1.5"
              >
                Sign in
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Get started
                </Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu trigger */}
        <div className="flex md:hidden items-center">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="p-2 rounded-lg text-slate-300 hover:text-white bg-[#0F182A] border border-[#1E2D4A] transition-colors duration-150"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#0F182A] border-b border-[#1E2D4A] px-4 pt-4 pb-6 space-y-4">
          <div className="flex flex-col space-y-3 text-sm font-medium text-slate-200">
            <Link
              to="/#features"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1 hover:text-cyan-400 transition-colors duration-150"
            >
              Capabilities
            </Link>
            <Link
              to="/#workflow"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1 hover:text-cyan-400 transition-colors duration-150"
            >
              How it Works
            </Link>
          </div>

          <div className="pt-4 border-t border-[#1A2946] flex flex-col space-y-3">
            {isAuthenticated ? (
              <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                <Button
                  variant="primary"
                  className="w-full"
                  icon={<ArrowRight className="w-4 h-4" />}
                  iconPosition="right"
                >
                  Open Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center text-sm font-medium text-slate-200 hover:text-cyan-400 py-2 border border-[#1E2D4A] rounded-lg transition-colors duration-150"
                >
                  Sign in
                </Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="primary" className="w-full">
                    Get started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
