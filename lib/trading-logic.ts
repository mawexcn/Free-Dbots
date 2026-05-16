import { supabase } from './supabase'
import type { Position, Trade } from './types'

/**
 * Place a buy order
 */
export async function placeBuyOrder(
  userId: string,
  symbol: string,
  marketType: string,
  quantity: number,
  price: number
): Promise<Trade> {
  try {
    // Create trade record
    const { data: trade, error } = await supabase
      .from('trades')
      .insert({
        user_id: userId,
        symbol,
        market_type: marketType,
        type: 'buy',
        price,
        quantity,
        timestamp: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) throw error

    // Create or update position
    const { data: existingPosition } = await supabase
      .from('positions')
      .select('*')
      .eq('user_id', userId)
      .eq('symbol', symbol)
      .single()

    if (existingPosition) {
      // Update existing position
      const newQuantity = existingPosition.quantity + quantity
      const totalCost = (existingPosition.entry_price * existingPosition.quantity) + (price * quantity)
      const newEntryPrice = totalCost / newQuantity

      await supabase
        .from('positions')
        .update({
          quantity: newQuantity,
          entry_price: newEntryPrice,
          current_price: price,
          unrealized_pnl: (price - newEntryPrice) * newQuantity,
        })
        .eq('id', existingPosition.id)
    } else {
      // Create new position
      await supabase.from('positions').insert({
        user_id: userId,
        symbol,
        market_type: marketType,
        entry_price: price,
        quantity,
        current_price: price,
        unrealized_pnl: 0,
        opened_at: new Date().toISOString(),
      })
    }

    return trade
  } catch (error) {
    console.error('[v0] Error placing buy order:', error)
    throw error
  }
}

/**
 * Place a sell order
 */
export async function placeSellOrder(
  userId: string,
  symbol: string,
  marketType: string,
  quantity: number,
  price: number
): Promise<Trade> {
  try {
    // Create trade record
    const { data: trade, error: tradeError } = await supabase
      .from('trades')
      .insert({
        user_id: userId,
        symbol,
        market_type: marketType,
        type: 'sell',
        price,
        quantity,
        timestamp: new Date().toISOString(),
      })
      .select()
      .single()

    if (tradeError) throw tradeError

    // Update position
    const { data: position } = await supabase
      .from('positions')
      .select('*')
      .eq('user_id', userId)
      .eq('symbol', symbol)
      .single()

    if (position) {
      const newQuantity = Math.max(0, position.quantity - quantity)
      
      if (newQuantity === 0) {
        // Close position
        const realizedPnl = (price - position.entry_price) * quantity
        
        // Update trade with P&L
        await supabase
          .from('trades')
          .update({ pnl: realizedPnl })
          .eq('id', trade.id)

        // Delete position
        await supabase
          .from('positions')
          .delete()
          .eq('id', position.id)
      } else {
        // Partial close
        const realizedPnl = (price - position.entry_price) * quantity
        
        await supabase
          .from('trades')
          .update({ pnl: realizedPnl })
          .eq('id', trade.id)

        await supabase
          .from('positions')
          .update({
            quantity: newQuantity,
            current_price: price,
            unrealized_pnl: (price - position.entry_price) * newQuantity,
          })
          .eq('id', position.id)
      }
    }

    return trade
  } catch (error) {
    console.error('[v0] Error placing sell order:', error)
    throw error
  }
}

/**
 * Close position by ID
 */
export async function closePosition(userId: string, positionId: string, exitPrice: number): Promise<void> {
  try {
    const { data: position } = await supabase
      .from('positions')
      .select('*')
      .eq('id', positionId)
      .eq('user_id', userId)
      .single()

    if (!position) throw new Error('Position not found')

    const realizedPnl = (exitPrice - position.entry_price) * position.quantity

    // Create closing trade
    await supabase.from('trades').insert({
      user_id: userId,
      symbol: position.symbol,
      market_type: position.market_type,
      type: 'sell',
      price: exitPrice,
      quantity: position.quantity,
      pnl: realizedPnl,
      timestamp: new Date().toISOString(),
    })

    // Delete position
    await supabase
      .from('positions')
      .delete()
      .eq('id', positionId)
  } catch (error) {
    console.error('[v0] Error closing position:', error)
    throw error
  }
}

/**
 * Update position prices and P&L
 */
export async function updatePositionPrices(userId: string, priceUpdates: Map<string, number>): Promise<void> {
  try {
    const { data: positions } = await supabase
      .from('positions')
      .select('*')
      .eq('user_id', userId)

    if (!positions) return

    for (const position of positions) {
      const newPrice = priceUpdates.get(position.symbol)
      
      if (newPrice !== undefined) {
        const unrealizedPnl = (newPrice - position.entry_price) * position.quantity

        await supabase
          .from('positions')
          .update({
            current_price: newPrice,
            unrealized_pnl: unrealizedPnl,
          })
          .eq('id', position.id)
      }
    }
  } catch (error) {
    console.error('[v0] Error updating position prices:', error)
  }
}

/**
 * Get position statistics
 */
export async function getPositionStats(userId: string) {
  try {
    const { data: positions } = await supabase
      .from('positions')
      .select('*')
      .eq('user_id', userId)

    if (!positions || positions.length === 0) {
      return {
        totalPositions: 0,
        totalUnrealizedPnl: 0,
        averageWinRate: 0,
      }
    }

    const totalUnrealizedPnl = positions.reduce((sum, pos) => sum + pos.unrealized_pnl, 0)

    // Get trades for win rate
    const { data: trades } = await supabase
      .from('trades')
      .select('pnl')
      .eq('user_id', userId)
      .not('pnl', 'is', null)

    const winningTrades = trades?.filter(t => t.pnl > 0).length || 0
    const totalTrades = trades?.length || 0
    const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0

    return {
      totalPositions: positions.length,
      totalUnrealizedPnl,
      averageWinRate: parseFloat(winRate.toFixed(2)),
    }
  } catch (error) {
    console.error('[v0] Error getting position stats:', error)
    return {
      totalPositions: 0,
      totalUnrealizedPnl: 0,
      averageWinRate: 0,
    }
  }
}
