import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import futuresAnalysis from '@/lib/futures-analysis'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const indices = searchParams.getAll('indices')

    if (!indices || indices.length === 0) {
      return NextResponse.json(
        { error: 'Missing required parameter: indices' },
        { status: 400 }
      )
    }

    // Fetch market data for each volatility index
    const indicesData: { [key: string]: any[] } = {}

    for (const index of indices) {
      const { data, error } = await supabase
        .from('market_cache')
        .select('*')
        .eq('symbol', index)
        .order('timestamp', { ascending: false })
        .limit(100)

      if (!error && data) {
        indicesData[index] = data.map((d: any) => ({
          symbol: d.symbol,
          price: d.price,
          timestamp: new Date(d.timestamp).getTime(),
        }))
      }
    }

    // Analyze spreads between indices
    const spreads = futuresAnalysis.compareVolatilityIndices(indicesData)
    const spreadsArray = Array.from(spreads.values())

    // Detect regimes
    const regimes: { [key: string]: any } = {}
    for (const [indexName, data] of Object.entries(indicesData)) {
      if (data.length > 0) {
        const prices = data.map((d: any) => d.price)
        regimes[indexName] = futuresAnalysis.detectRegime(prices)
      }
    }

    // Detect arbitrage opportunities
    const arbitrageOpportunities = futuresAnalysis.detectArbitrage(spreads, 1.5)

    // Generate heatmap
    const heatmap = futuresAnalysis.generateVolatilityHeatmap(indicesData)

    return NextResponse.json({
      spreads: spreadsArray,
      regimes,
      arbitrageOpportunities,
      heatmap,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error analyzing futures:', error)
    return NextResponse.json(
      { error: 'Failed to analyze futures' },
      { status: 500 }
    )
  }
}
