'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { PaymentTransaction } from '@/lib/types'

export default function PaymentsPage() {
  const [activeTab, setActiveTab] = useState('deposit')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([])

  useEffect(() => {
    loadTransactions()
  }, [])

  const loadTransactions = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data } = await supabase
        .from('payment_history')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (data) {
        setTransactions(data)
      }
    } catch (err) {
      console.error('Error loading transactions:', err)
    }
  }

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      if (!phoneNumber.trim() || !amount || parseFloat(amount) <= 0) {
        setError('Please enter valid phone number and amount')
        return
      }

      const response = await fetch('/api/payments/mpesa/deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumber,
          amount: parseFloat(amount),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Deposit failed')
        return
      }

      setSuccess(true)
      setPhoneNumber('')
      setAmount('')
      setTimeout(() => setSuccess(false), 5000)
      loadTransactions()
    } catch (err) {
      setError('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      if (!phoneNumber.trim() || !amount || parseFloat(amount) <= 0) {
        setError('Please enter valid phone number and amount')
        return
      }

      const response = await fetch('/api/payments/mpesa/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumber,
          amount: parseFloat(amount),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Withdrawal failed')
        return
      }

      setSuccess(true)
      setPhoneNumber('')
      setAmount('')
      setTimeout(() => setSuccess(false), 5000)
      loadTransactions()
    } catch (err) {
      setError('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-900/30 text-green-400'
      case 'pending':
        return 'bg-yellow-900/30 text-yellow-400'
      case 'failed':
        return 'bg-red-900/30 text-red-400'
      default:
        return 'bg-slate-900/30 text-slate-400'
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Payments</h1>
        <p className="text-slate-400 mt-2">Manage deposits and withdrawals via M-Pesa</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="bg-slate-800 border-b border-slate-700">
          <TabsTrigger value="deposit" className="text-slate-300 data-[state=active]:text-white data-[state=active]:border-b-2 data-[state=active]:border-blue-500">
            Deposit
          </TabsTrigger>
          <TabsTrigger value="withdraw" className="text-slate-300 data-[state=active]:text-white data-[state=active]:border-b-2 data-[state=active]:border-blue-500">
            Withdraw
          </TabsTrigger>
          <TabsTrigger value="history" className="text-slate-300 data-[state=active]:text-white data-[state=active]:border-b-2 data-[state=active]:border-blue-500">
            History
          </TabsTrigger>
        </TabsList>

        {/* Deposit Tab */}
        <TabsContent value="deposit" className="space-y-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Deposit Funds</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleDeposit} className="space-y-4 max-w-md">
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-slate-200 mb-1">
                    M-Pesa Phone Number
                  </label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+254712345678"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    required
                    className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                  />
                </div>

                <div>
                  <label htmlFor="amount" className="block text-sm font-medium text-slate-200 mb-1">
                    Amount (KES)
                  </label>
                  <Input
                    id="amount"
                    type="number"
                    placeholder="1000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    min="100"
                    step="100"
                    className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                  />
                </div>

                {error && (
                  <div className="p-3 bg-red-900/20 border border-red-700 rounded-md text-red-300 text-sm">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="p-3 bg-green-900/20 border border-green-700 rounded-md text-green-300 text-sm">
                    Deposit initiated. Check your phone for M-Pesa prompt.
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {loading ? 'Processing...' : 'Initiate Deposit'}
                </Button>
              </form>

              <div className="mt-6 p-4 bg-slate-700/50 rounded-md text-slate-300 text-sm space-y-1">
                <p className="font-semibold text-slate-200">How it works:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Enter your M-Pesa registered phone number</li>
                  <li>Specify the deposit amount in KES</li>
                  <li>You&apos;ll receive an M-Pesa prompt on your phone</li>
                  <li>Enter your M-Pesa PIN to complete</li>
                  <li>Your trading account will be credited instantly</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Withdrawal Tab */}
        <TabsContent value="withdraw" className="space-y-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Withdraw Funds</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleWithdrawal} className="space-y-4 max-w-md">
                <div>
                  <label htmlFor="phoneW" className="block text-sm font-medium text-slate-200 mb-1">
                    M-Pesa Phone Number
                  </label>
                  <Input
                    id="phoneW"
                    type="tel"
                    placeholder="+254712345678"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    required
                    className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                  />
                </div>

                <div>
                  <label htmlFor="amountW" className="block text-sm font-medium text-slate-200 mb-1">
                    Amount (KES)
                  </label>
                  <Input
                    id="amountW"
                    type="number"
                    placeholder="1000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    min="100"
                    step="100"
                    className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                  />
                </div>

                {error && (
                  <div className="p-3 bg-red-900/20 border border-red-700 rounded-md text-red-300 text-sm">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="p-3 bg-green-900/20 border border-green-700 rounded-md text-green-300 text-sm">
                    Withdrawal initiated. You&apos;ll receive the funds shortly.
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {loading ? 'Processing...' : 'Initiate Withdrawal'}
                </Button>
              </form>

              <div className="mt-6 p-4 bg-slate-700/50 rounded-md text-slate-300 text-sm space-y-1">
                <p className="font-semibold text-slate-200">Important:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>You must have completed KYC verification</li>
                  <li>Minimum withdrawal: KES 100</li>
                  <li>Funds will be sent to the M-Pesa number provided</li>
                  <li>Processing typically takes 5-10 minutes</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Transaction History</CardTitle>
            </CardHeader>
            <CardContent>
              {transactions.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-700">
                        <th className="text-left py-3 px-4 text-slate-400 font-medium">Date</th>
                        <th className="text-left py-3 px-4 text-slate-400 font-medium">Type</th>
                        <th className="text-right py-3 px-4 text-slate-400 font-medium">Amount</th>
                        <th className="text-left py-3 px-4 text-slate-400 font-medium">Method</th>
                        <th className="text-left py-3 px-4 text-slate-400 font-medium">Status</th>
                        <th className="text-left py-3 px-4 text-slate-400 font-medium">Receipt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((txn) => (
                        <tr key={txn.id} className="border-b border-slate-700 hover:bg-slate-700/50">
                          <td className="py-3 px-4 text-slate-400">
                            {new Date(txn.created_at).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${txn.type === 'deposit' ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}>
                              {txn.type === 'deposit' ? '↓ Deposit' : '↑ Withdrawal'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right text-white font-medium">
                            KES {txn.amount.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-slate-400 capitalize">{txn.method}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(txn.status)}`}>
                              {txn.status.charAt(0).toUpperCase() + txn.status.slice(1)}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-400 text-sm">
                            {txn.mpesa_receipt || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8 text-slate-400">
                  No transactions yet. Start by making your first deposit.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
