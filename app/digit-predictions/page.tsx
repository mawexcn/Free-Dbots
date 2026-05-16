'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface DigitPrediction {
  id: string
  symbol: string
  predictedDigit: number
  confidence: number
  expiryTime: number
  result?: number
  pnl?: number
  createdAt: string
}

interface DigitStats {
  totalPredictions: number
  correctPredictions: number
  accuracy: number
  totalPnl: number
  frequencyMap: { [key: number]: number }
}

export default function DigitPredictionPage() {
  const [predictions, setPredictions] = useState<DigitPrediction[]>([])
  const [stats, setStats] = useState<DigitStats>({
    totalPredictions: 0,
    correctPredictions: 0,
    accuracy: 0,
    totalPnl: 0,
    frequencyMap: {},
  })
  const [selectedVolatility, setSelectedVolatility] = useState('1000s')
  const [predictedDigit, setPredictedDigit] = useState<number | null>(null)
  const [confidence, setConfidence] = useState(75)
  const [loading, setLoading] = useState(false)
  const [activeBets, setActiveBets] = useState<DigitPrediction[]>([])

  const volatilityIndices = ['1s', '10s', '100s', '1000s']
  const digitOptions = Array.from({ length: 10 }, (_, i) => i)

  // Simulate digit prediction generation
  const generatePrediction = async () => {
    if (predictedDigit === null) return

    setLoading(true)
    try {
      // Simulate API call to AI model
      const mockPrediction: DigitPrediction = {
        id: Math.random().toString(36).substr(2, 9),
        symbol: `VOL${selectedVolatility}`,
        predictedDigit,
        confidence,
        expiryTime: Date.now() + 5000,
        createdAt: new Date().toISOString(),
      }

      setActiveBets([mockPrediction, ...activeBets])
      setPredictions([mockPrediction, ...predictions])
      setPredictedDigit(null)
      setConfidence(75)
    } finally {
      setLoading(false)
    }
  }

  // Simulate bet results after expiry
  const simulateBetResults = () => {
    setActiveBets((current) =>
      current.map((bet) => {
        if (Date.now() >= bet.expiryTime && !bet.result) {
          const randomDigit = Math.floor(Math.random() * 10)
          const isCorrect = randomDigit === bet.predictedDigit
          const pnl = isCorrect ? 100 : -50

          setPredictions((prev) =>
            prev.map((p) => (p.id === bet.id ? { ...p, result: randomDigit, pnl } : p))
          )

          setStats((prev) => ({
            ...prev,
            totalPredictions: prev.totalPredictions + 1,
            correctPredictions: prev.correctPredictions + (isCorrect ? 1 : 0),
            accuracy:
              ((prev.correctPredictions + (isCorrect ? 1 : 0)) /
                (prev.totalPredictions + 1)) *
              100,
            totalPnl: prev.totalPnl + pnl,
            frequencyMap: {
              ...prev.frequencyMap,
              [randomDigit]: (prev.frequencyMap[randomDigit] || 0) + 1,
            },
          }))

          return { ...bet, result: randomDigit, pnl }
        }
        return bet
      })
    )
  }

  useEffect(() => {
    const interval = setInterval(simulateBetResults, 1000)
    return () => clearInterval(interval)
  }, [])

  const frequencyData = digitOptions.map((digit) => ({
    digit,
    frequency: stats.frequencyMap[digit] || 0,
  }))

  const predictionHistory = predictions.slice(0, 20).map((pred) => ({
    ...pred,
    status: pred.result !== undefined ? 'completed' : 'pending',
    outcome: pred.result !== undefined ? (pred.result === pred.predictedDigit ? 'Win' : 'Loss') : 'Pending',
  }))

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4 bg-slate-800 border-slate-700">
          <div className="text-sm text-slate-400">Total Predictions</div>
          <div className="text-2xl font-bold text-white">{stats.totalPredictions}</div>
        </Card>
        <Card className="p-4 bg-slate-800 border-slate-700">
          <div className="text-sm text-slate-400">Accuracy Rate</div>
          <div className="text-2xl font-bold text-green-500">{stats.accuracy.toFixed(1)}%</div>
        </Card>
        <Card className="p-4 bg-slate-800 border-slate-700">
          <div className="text-sm text-slate-400">Correct Predictions</div>
          <div className="text-2xl font-bold text-white">
            {stats.correctPredictions}/{stats.totalPredictions}
          </div>
        </Card>
        <Card className="p-4 bg-slate-800 border-slate-700">
          <div className="text-sm text-slate-400">Total P&L</div>
          <div className={`text-2xl font-bold ${stats.totalPnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {stats.totalPnl > 0 ? '+' : ''}{stats.totalPnl}
          </div>
        </Card>
      </div>

      <Tabs defaultValue="predict" className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-slate-800 border-slate-700">
          <TabsTrigger value="predict">Make Prediction</TabsTrigger>
          <TabsTrigger value="active">Active Bets ({activeBets.length})</TabsTrigger>
          <TabsTrigger value="analysis">Digit Analysis</TabsTrigger>
        </TabsList>

        <TabsContent value="predict" className="space-y-4">
          <Card className="p-6 bg-slate-800 border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4">Volatility Index Prediction</h3>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
              {volatilityIndices.map((vol) => (
                <Button
                  key={vol}
                  variant={selectedVolatility === vol ? 'default' : 'outline'}
                  className={
                    selectedVolatility === vol ? 'bg-blue-600 text-white' : 'border-slate-600 text-slate-300'
                  }
                  onClick={() => setSelectedVolatility(vol)}
                >
                  {vol}
                </Button>
              ))}
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-300 mb-2">Select Predicted Digit (0-9)</label>
              <div className="grid grid-cols-5 gap-2">
                {digitOptions.map((digit) => (
                  <Button
                    key={digit}
                    variant={predictedDigit === digit ? 'default' : 'outline'}
                    className={
                      predictedDigit === digit
                        ? 'bg-green-600 text-white'
                        : 'border-slate-600 text-slate-300 hover:bg-slate-700'
                    }
                    onClick={() => setPredictedDigit(digit)}
                  >
                    {digit}
                  </Button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-300 mb-2">Confidence Level: {confidence}%</label>
              <input
                type="range"
                min="0"
                max="100"
                value={confidence}
                onChange={(e) => setConfidence(Number(e.target.value))}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <Button
              onClick={generatePrediction}
              disabled={predictedDigit === null || loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            >
              {loading ? 'Generating...' : 'Place Digit Bet'}
            </Button>
          </Card>
        </TabsContent>

        <TabsContent value="active" className="space-y-4">
          <Card className="p-6 bg-slate-800 border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4">Active Digit Bets</h3>

            {activeBets.length === 0 ? (
              <p className="text-slate-400">No active bets. Create a prediction to get started.</p>
            ) : (
              <div className="space-y-2">
                {activeBets.map((bet) => (
                  <div
                    key={bet.id}
                    className="flex items-center justify-between p-3 bg-slate-700 rounded-lg border border-slate-600"
                  >
                    <div className="flex-1">
                      <div className="font-medium text-white">{bet.symbol}</div>
                      <div className="text-sm text-slate-400">
                        Predicted Digit: <span className="font-semibold">{bet.predictedDigit}</span> | Confidence:{' '}
                        <span className="font-semibold">{bet.confidence}%</span>
                      </div>
                      {bet.result !== undefined && (
                        <div className="text-sm mt-1">
                          <span className={bet.result === bet.predictedDigit ? 'text-green-500' : 'text-red-500'}>
                            Result: {bet.result} | {bet.result === bet.predictedDigit ? 'WIN' : 'LOSS'} ({bet.pnl})
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-slate-400">Expires in</div>
                      <div className="text-lg font-semibold text-white">
                        {Math.max(0, Math.ceil((bet.expiryTime - Date.now()) / 1000))}s
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="analysis" className="space-y-4">
          <Card className="p-6 bg-slate-800 border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4">Digit Frequency Analysis</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={frequencyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="digit" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }} />
                <Legend />
                <Bar dataKey="frequency" fill="#3b82f6" name="Occurrences" />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <Card className="p-6 bg-slate-800 border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4">Recent Predictions</h3>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {predictionHistory.length === 0 ? (
                <p className="text-slate-400">No predictions yet.</p>
              ) : (
                predictionHistory.map((pred) => (
                  <div
                    key={pred.id}
                    className="flex items-center justify-between p-3 bg-slate-700 rounded-lg border border-slate-600 text-sm"
                  >
                    <div className="flex-1">
                      <div className="font-medium text-white">{pred.symbol}</div>
                      <div className="text-slate-400">Digit: {pred.predictedDigit}</div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`font-semibold ${
                          pred.outcome === 'Win'
                            ? 'text-green-500'
                            : pred.outcome === 'Loss'
                              ? 'text-red-500'
                              : 'text-yellow-500'
                        }`}
                      >
                        {pred.outcome}
                      </div>
                      {pred.pnl && <div className="text-slate-400">{pred.pnl > 0 ? '+' : ''}{pred.pnl}</div>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
