import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { executeBot } from '@/lib/ai-bots'

export async function POST(request: NextRequest) {
  try {
    const { botId } = await request.json()

    if (!botId) {
      return NextResponse.json(
        { error: 'Missing required parameter: botId' },
        { status: 400 }
      )
    }

    // Fetch bot configuration
    const { data: bot, error: botError } = await supabase
      .from('ai_bots')
      .select('*')
      .eq('id', botId)
      .single()

    if (botError || !bot) {
      return NextResponse.json(
        { error: 'Bot not found' },
        { status: 404 }
      )
    }

    if (bot.status !== 'active') {
      return NextResponse.json(
        { error: 'Bot is not active' },
        { status: 400 }
      )
    }

    // Fetch user portfolio
    const { data: portfolio } = await supabase
      .from('portfolios')
      .select('*')
      .eq('user_id', bot.user_id)
      .single()

    if (!portfolio) {
      return NextResponse.json(
        { error: 'Portfolio not found' },
        { status: 404 }
      )
    }

    // Fetch recent market data
    const { data: marketData } = await supabase
      .from('market_cache')
      .select('*')
      .eq('symbol', bot.symbol)
      .order('timestamp', { ascending: false })
      .limit(100)

    if (!marketData || marketData.length < 20) {
      return NextResponse.json(
        { error: 'Insufficient market data' },
        { status: 400 }
      )
    }

    // Prepare candles
    const candles = marketData
      .reverse()
      .map((data: any) => ({
        open: data.price * 0.98,
        high: data.price * 1.02,
        low: data.price * 0.96,
        close: data.price,
        volume: data.volume || 1000,
        time: new Date(data.timestamp).getTime(),
      }))

    const currentPrice = marketData[0].price

    // Execute bot logic
    const trade = await executeBot(
      bot,
      currentPrice,
      candles,
      portfolio.balance
    )

    if (!trade) {
      return NextResponse.json({
        executed: false,
        reason: 'No valid trading signal generated',
        confidence: 0,
      })
    }

    // Save bot trade to database
    const { data: savedTrade, error: tradeError } = await supabase
      .from('bot_trades')
      .insert({
        bot_id: bot.id,
        user_id: bot.user_id,
        symbol: bot.symbol,
        entry_price: trade.entry_price,
        quantity: trade.quantity,
        direction: trade.direction,
        stop_loss: trade.stop_loss,
        take_profit: trade.take_profit,
        confidence: trade.confidence,
        reasoning: trade.reasoning,
        status: 'open',
        opened_at: new Date().toISOString(),
      })
      .select()

    if (tradeError) {
      console.error('Error saving trade:', tradeError)
      return NextResponse.json(
        { error: 'Failed to save trade' },
        { status: 500 }
      )
    }

    // Create position in portfolio
    const { error: positionError } = await supabase
      .from('positions')
      .insert({
        user_id: bot.user_id,
        symbol: bot.symbol,
        market_type: bot.market_type,
        entry_price: trade.entry_price,
        quantity: trade.quantity,
        current_price: currentPrice,
        unrealized_pnl: (currentPrice - trade.entry_price) * trade.quantity,
        opened_at: new Date().toISOString(),
        bot_id: bot.id,
      })

    if (positionError) {
      console.error('Error creating position:', positionError)
    }

    // Update bot performance
    await supabase
      .from('ai_bots')
      .update({
        total_trades: (bot.total_trades || 0) + 1,
        last_trade_at: new Date().toISOString(),
      })
      .eq('id', bot.id)

    return NextResponse.json({
      executed: true,
      trade: {
        id: trade.id,
        symbol: trade.symbol,
        direction: trade.direction,
        entry_price: trade.entry_price,
        quantity: trade.quantity,
        stop_loss: trade.stop_loss,
        take_profit: trade.take_profit,
        confidence: trade.confidence,
        reasoning: trade.reasoning,
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error executing bot:', error)
    return NextResponse.json(
      { error: 'Failed to execute bot' },
      { status: 500 }
    )
  }
}
