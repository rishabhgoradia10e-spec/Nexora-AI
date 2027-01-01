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
    <div className="min-h-screen bg-[#FAFAF8] text-[#1A1A1A] flex flex-col justify-center items-center p-4 sm:p-6">
      {/* Brand Header */}
      <div className="mb-6 text-center">
        <Link to="/" className="inline-flex items-center space-x-2.5">
          <div className="w-10 h-10 rounded-lg bg-white border border-[#E5E5E0] flex items-center justify-center p-1.5">
            <NexoraLogo className="w-full h-full" />
          </div>
          <span className="text-xl font-bold tracking-tight text-[#1A1A1A]">
            Nexora <span className="text-[#1F6F5C]">AI</span>
          </span>
        </Link>
        <p className="text-xs text-[#52524E] mt-2">
          Create your candidate account
        </p>
      </div>

      {/* Registration Card */}
      <div className="w-full max-w-md bg-white border border-[#E5E5E0] rounded-lg p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full Name"
            type="text"
            theme="light"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Morgan"
            leftIcon={<User className="w-4 h-4" />}
            required
          />

          <Input
            label="Email Address"
            type="email"
            theme="light"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            leftIcon={<Mail className="w-4 h-4" />}
            required
          />

          <Input
            label="Target Career Role"
            type="text"
            theme="light"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g. Senior Full-Stack Engineer"
            leftIcon={<Briefcase className="w-4 h-4" />}
          />

          <Input
            label="Password"
            type="password"
            theme="light"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            leftIcon={<Lock className="w-4 h-4" />}
            required
          />

          <Input
            label="Confirm Password"
            type="password"
            theme="light"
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
              className="mt-0.5 rounded bg-white border-[#E5E5E0] text-[#1F6F5C] focus:ring-[#1F6F5C]/20"
            />
            <label htmlFor="terms" className="text-xs text-[#52524E] leading-relaxed">
              I am at least 18 years old, accept the{' '}
              <Link
                to="/terms-and-conditions"
                className="text-[#1F6F5C] hover:underline font-medium"
              >
                Terms &amp; Conditions
              </Link>
              , and acknowledge that I have read the{' '}
              <Link
                to="/privacy-policy"
                className="text-[#1F6F5C] hover:underline font-medium"
              >
                Privacy Policy
              </Link>
              .
            </label>
          </div>

          {error && (
            <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            theme="light"
            className="w-full mt-2"
            loading={loading}
            icon={<ArrowRight className="w-4 h-4" />}
            iconPosition="right"
          >
            Create Candidate Account
          </Button>
        </form>

        <div className="mt-6 pt-6 border-t border-[#E5E5E0] text-center text-xs text-[#52524E]">
          <span>Already registered? </span>
          <Link to="/login" className="text-[#1F6F5C] hover:underline font-semibold">
            Sign In Here
          </Link>
        </div>
      </div>
    </div>
  )
}
