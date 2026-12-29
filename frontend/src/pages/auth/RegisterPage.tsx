import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, User, Briefcase, ArrowRight } from 'lucide-react'
import { NexoraLogo } from '../../components/common/NexoraLogo'
import { Button } from '../../components/common/Button'
import { Input } from '../../components/common/Input'
import { useAuth } from '../../context/AuthContext'

export const RegisterPage: React.FC = () => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [targetRole, setTargetRole] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { register, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true })
    }
  }, [isAuthenticated, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const trimmedName = name.trim()
    const trimmedEmail = email.trim()

    if (trimmedName.length < 2) {
      setError('Full name must be at least 2 characters.')
      return
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please provide a valid email address.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (!agreed) {
      setError('Please accept the Terms & Conditions and acknowledge the Privacy Policy.')
      return
    }

    setLoading(true)
    try {
      await register(trimmedName, trimmedEmail, password, targetRole, agreed, agreed)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed. Please retry.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0B1220] flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[350px] bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Brand Header */}
      <div className="mb-8 text-center relative z-10">
        <Link to="/" className="inline-flex items-center space-x-3 group">
          <div className="w-11 h-11 rounded-xl bg-[#0F182A] border border-[#1E2D4A] flex items-center justify-center p-1.5 shadow-glow-cyan-sm group-hover:shadow-glow-cyan transition-shadow">
            <NexoraLogo className="w-full h-full" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-white">
            Nexora <span className="text-cyan-400">AI</span>
          </span>
        </Link>
        <p className="text-xs text-slate-400 mt-2 font-mono uppercase tracking-wider">
          Create your career intelligence account
        </p>
      </div>

      {/* Registration Card */}
      <div className="w-full max-w-md bg-[#0F182A] border border-[#1E2D4A] rounded-2xl p-6 sm:p-8 shadow-2xl relative z-10">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full Name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Morgan"
            leftIcon={<User className="w-4 h-4" />}
            required
          />

          <Input
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            leftIcon={<Mail className="w-4 h-4" />}
            required
          />

          <Input
            label="Target Career Role"
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g. Senior Full-Stack Engineer"
            leftIcon={<Briefcase className="w-4 h-4" />}
          />

          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            leftIcon={<Lock className="w-4 h-4" />}
            required
          />

          <Input
            label="Confirm Password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your password"
            leftIcon={<Lock className="w-4 h-4" />}
            required
          />

          <div className="flex items-start space-x-2.5 pt-1">
            <input
              type="checkbox"
              id="terms"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              required
              className="mt-0.5 rounded bg-[#070B14] border-[#1E2D4A] text-cyan-500 focus:ring-cyan-500/20"
            />
            <label htmlFor="terms" className="text-xs text-slate-400 leading-relaxed">
              I am at least 18 years old, accept the{' '}
              <Link
                to="/terms-and-conditions"
                className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
              >
                Terms &amp; Conditions
              </Link>
              , and acknowledge that I have read the{' '}
              <Link
                to="/privacy-policy"
                className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
              >
                Privacy Policy
              </Link>
              .
            </label>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 font-medium">
              {error}
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            className="w-full mt-2"
            loading={loading}
            icon={<ArrowRight className="w-4 h-4" />}
            iconPosition="right"
          >
            Create Candidate Account
          </Button>
        </form>

        <div className="mt-6 pt-6 border-t border-[#1A2946] text-center text-xs text-slate-400">
          <span>Already registered? </span>
          <Link to="/login" className="text-cyan-400 hover:text-cyan-300 font-semibold">
            Sign In Here
          </Link>
        </div>
      </div>
    </div>
  )
}
