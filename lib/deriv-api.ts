/**
 * Deriv API Client
 * Handles WebSocket connections and API calls to Deriv
 */

interface DerivMessage {
  [key: string]: any
}

type MessageCallback = (data: any) => void

class DerivAPIClient {
  private ws: WebSocket | null = null
  private url = 'wss://ws.derivws.com/websockets/v3'
  private requestId = 0
  private callbacks: Map<number, MessageCallback> = new Map()
  private subscriptions: Map<string, MessageCallback[]> = new Map()
  private reconnectAttempts = 0
  private maxReconnectAttempts = 5
  private reconnectDelay = 3000

  /**
   * Connect to Deriv API
   */
  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(this.url)

        this.ws.onopen = () => {
          console.log('[v0] Deriv API connected')
          this.reconnectAttempts = 0
          resolve()
        }

        this.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data)
            this.handleMessage(data)
          } catch (error) {
            console.error('[v0] Error parsing Deriv message:', error)
          }
        }

        this.ws.onerror = (error) => {
          console.error('[v0] Deriv WebSocket error:', error)
          reject(error)
        }

        this.ws.onclose = () => {
          console.log('[v0] Deriv API disconnected')
          this.attemptReconnect()
        }
      } catch (error) {
        reject(error)
      }
    })
  }

  /**
   * Attempt to reconnect
   */
  private attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++
      console.log(`[v0] Reconnecting to Deriv (attempt ${this.reconnectAttempts})...`)
      setTimeout(() => {
        this.connect().catch(err => {
          console.error('[v0] Reconnection failed:', err)
        })
      }, this.reconnectDelay)
    }
  }

  /**
   * Handle incoming messages
   */
  private handleMessage(data: DerivMessage) {
    // Handle subscription messages
    if (data.subscription) {
      const subId = data.subscription.id
      const callbacks = this.subscriptions.get(subId) || []
      callbacks.forEach(cb => cb(data))
    }

    // Handle request responses
    if (data.req_id) {
      const callback = this.callbacks.get(data.req_id)
      if (callback) {
        callback(data)
        this.callbacks.delete(data.req_id)
      }
    }
  }

  /**
   * Send request to Deriv API
   */
  private async send(message: DerivMessage): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        reject(new Error('WebSocket not connected'))
        return
      }

      this.requestId++
      const reqId = this.requestId
      message.req_id = reqId

      this.callbacks.set(reqId, (response) => {
        if (response.error) {
          reject(new Error(response.error.message))
        } else {
          resolve(response)
        }
      })

      this.ws!.send(JSON.stringify(message))

      // Timeout after 30 seconds
      setTimeout(() => {
        if (this.callbacks.has(reqId)) {
          this.callbacks.delete(reqId)
          reject(new Error('Request timeout'))
        }
      }, 30000)
    })
  }

  /**
   * Get available markets/assets
   */
  async getAssets(): Promise<any[]> {
    const response = await this.send({ asset_index: 1 })
    return response.asset_index || []
  }

  /**
   * Get market data (OHLC)
   */
  async getMarketData(symbol: string, granularity: number = 60): Promise<any> {
    const response = await this.send({
      ticks_history: symbol,
      adjust_start_time: 1,
      count: 100,
      granularity,
      style: 'candles',
    })
    return response.candles || []
  }

  /**
   * Subscribe to tick updates
   */
  subscribeTicks(symbol: string, callback: MessageCallback): string {
    const subId = `ticks_${symbol}`
    
    if (!this.subscriptions.has(subId)) {
      this.subscriptions.set(subId, [])
      
      this.send({
        ticks: symbol,
        subscribe: 1,
      }).catch(err => console.error('[v0] Subscription error:', err))
    }

    const callbacks = this.subscriptions.get(subId)!
    callbacks.push(callback)

    return subId
  }

  /**
   * Unsubscribe from ticks
   */
  unsubscribeTicks(symbol: string, callback: MessageCallback) {
    const subId = `ticks_${symbol}`
    const callbacks = this.subscriptions.get(subId)

    if (callbacks) {
      const index = callbacks.indexOf(callback)
      if (index > -1) {
        callbacks.splice(index, 1)
      }

      if (callbacks.length === 0) {
        this.subscriptions.delete(subId)
        this.send({
          forget: subId,
        }).catch(err => console.error('[v0] Unsubscribe error:', err))
      }
    }
  }

  /**
   * Buy contract
   */
  async buyContract(payload: any): Promise<any> {
    return this.send({ buy: '1', ...payload })
  }

  /**
   * Sell contract
   */
  async sellContract(contractId: string): Promise<any> {
    return this.send({ sell: contractId })
  }

  /**
   * Get open positions
   */
  async getOpenPositions(): Promise<any[]> {
    const response = await this.send({ portfolio: 1 })
    return response.portfolio || []
  }

  /**
   * Get account balance
   */
  async getAccountBalance(): Promise<number> {
    const response = await this.send({ balance: 1 })
    return response.balance?.balance || 0
  }

  /**
   * Get trading limits
   */
  async getTradingLimits(): Promise<any> {
    const response = await this.send({ trading_platform_status: 1 })
    return response
  }

  /**
   * Disconnect
   */
  disconnect() {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.callbacks.clear()
    this.subscriptions.clear()
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN
  }
}

// Export singleton instance
export const derivAPI = new DerivAPIClient()
