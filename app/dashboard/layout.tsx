'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import Link from 'next/link'
import type { Portfolio } from '@/lib/types'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const loadData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        
        if (!user) {
          router.push('/auth/login')
          return
        }

        setUser(user)

        const { data: portfolioData } = await supabase
          .from('portfolios')
          .select('*')
          .eq('user_id', user.id)
          .single()

        if (portfolioData) {
          setPortfolio(portfolioData)
        }
      } catch (error) {
        console.error('Error loading dashboard:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [router])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="text-white">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Sidebar Navigation */}
      <div className="fixed left-0 top-0 w-64 h-full bg-slate-800 border-r border-slate-700 overflow-y-auto">
        <div className="p-4">
          <h1 className="text-2xl font-bold text-blue-400 mb-8">TradeAI</h1>
          
          <nav className="space-y-2">
            <Link href="/dashboard">
              <Button variant="ghost" className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-700">
                📊 Dashboard
              </Button>
            </Link>
            <Link href="/markets">
              <Button variant="ghost" className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-700">
                🌍 Markets
              </Button>
            </Link>
            <Link href="/analysis">
              <Button variant="ghost" className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-700">
                📈 Analysis
              </Button>
            </Link>
            <Link href="/futures-analysis">
              <Button variant="ghost" className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-700">
                🚀 Futures
              </Button>
            </Link>
            <Link href="/signals">
              <Button variant="ghost" className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-700">
                ✨ AI Signals
              </Button>
            </Link>
            <Link href="/trading">
              <Button variant="ghost" className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-700">
                💱 Trading
              </Button>
            </Link>
            <Link href="/bots">
              <Button variant="ghost" className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-700">
                🤖 AI Bots
              </Button>
            </Link>
            <Link href="/copy-trading">
              <Button variant="ghost" className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-700">
                👥 Copy Trading
              </Button>
            </Link>
            <Link href="/digit-predictions">
              <Button variant="ghost" className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-700">
                🎯 Digit Predictions
              </Button>
            </Link>
            <Link href="/account">
              <Button variant="ghost" className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-700">
                ⚙️ Account
              </Button>
            </Link>
          </nav>

          <div className="mt-8 pt-8 border-t border-slate-700">
            <Button
              variant="outline"
              onClick={handleLogout}
              className="w-full text-slate-300 border-slate-600 hover:text-white hover:bg-slate-700"
            >
              Sign Out
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64">
        {/* Top Bar */}
        <div className="bg-slate-800 border-b border-slate-700 p-4 sticky top-0 z-10">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-white">
              {portfolio && `Balance: $${portfolio.balance.toLocaleString()}`}
            </h2>
            <div className="text-slate-400 text-sm">
              {user && `Welcome, ${user.email}`}
            </div>
          </div>
        </div>

        {/* Page Content */}
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  )
}
