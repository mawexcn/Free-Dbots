export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      kyc_profiles: {
        Row: {
          id: string
          user_id: string
          status: 'pending' | 'verified' | 'rejected'
          full_name: string
          id_number: string
          id_type: string
          country: string
          verified_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          status?: 'pending' | 'verified' | 'rejected'
          full_name: string
          id_number: string
          id_type: string
          country: string
          verified_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          status?: 'pending' | 'verified' | 'rejected'
          full_name?: string
          id_number?: string
          id_type?: string
          country?: string
          verified_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      portfolios: {
        Row: {
          id: string
          user_id: string
          balance: number
          total_value: number
          deriv_account_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          balance?: number
          total_value?: number
          deriv_account_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          balance?: number
          total_value?: number
          deriv_account_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      positions: {
        Row: {
          id: string
          user_id: string
          symbol: string
          market_type: string
          entry_price: number
          quantity: number
          current_price: number
          unrealized_pnl: number
          opened_at: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          symbol: string
          market_type: string
          entry_price: number
          quantity: number
          current_price: number
          unrealized_pnl?: number
          opened_at?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          symbol?: string
          market_type?: string
          entry_price?: number
          quantity?: number
          current_price?: number
          unrealized_pnl?: number
          opened_at?: string
          created_at?: string
        }
      }
      trades: {
        Row: {
          id: string
          user_id: string
          symbol: string
          market_type: string
          type: 'buy' | 'sell'
          price: number
          quantity: number
          pnl: number | null
          timestamp: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          symbol: string
          market_type: string
          type: 'buy' | 'sell'
          price: number
          quantity: number
          pnl?: number | null
          timestamp?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          symbol?: string
          market_type?: string
          type?: 'buy' | 'sell'
          price?: number
          quantity?: number
          pnl?: number | null
          timestamp?: string
          created_at?: string
        }
      }
      ai_signals: {
        Row: {
          id: string
          user_id: string | null
          symbol: string
          market_type: string
          signal: 'BUY' | 'SELL' | 'HOLD'
          confidence: number
          reason: string
          created_at: string
          expires_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          symbol: string
          market_type: string
          signal: 'BUY' | 'SELL' | 'HOLD'
          confidence: number
          reason: string
          created_at?: string
          expires_at: string
        }
        Update: {
          id?: string
          user_id?: string | null
          symbol?: string
          market_type?: string
          signal?: 'BUY' | 'SELL' | 'HOLD'
          confidence?: number
          reason?: string
          created_at?: string
          expires_at?: string
        }
      }
      ai_bots: {
        Row: {
          id: string
          user_id: string
          name: string
          symbol: string
          market_type: string
          status: 'active' | 'paused' | 'stopped'
          strategy: string
          parameters: Record<string, any>
          performance_pnl: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          symbol: string
          market_type: string
          status?: 'active' | 'paused' | 'stopped'
          strategy: string
          parameters: Record<string, any>
          performance_pnl?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          symbol?: string
          market_type?: string
          status?: 'active' | 'paused' | 'stopped'
          strategy?: string
          parameters?: Record<string, any>
          performance_pnl?: number
          created_at?: string
          updated_at?: string
        }
      }
      bot_trades: {
        Row: {
          id: string
          bot_id: string
          user_id: string
          symbol: string
          entry_price: number
          quantity: number
          exit_price: number | null
          pnl: number | null
          timestamp: string
          created_at: string
        }
        Insert: {
          id?: string
          bot_id: string
          user_id: string
          symbol: string
          entry_price: number
          quantity: number
          exit_price?: number | null
          pnl?: number | null
          timestamp?: string
          created_at?: string
        }
        Update: {
          id?: string
          bot_id?: string
          user_id?: string
          symbol?: string
          entry_price?: number
          quantity?: number
          exit_price?: number | null
          pnl?: number | null
          timestamp?: string
          created_at?: string
        }
      }
      copy_trades: {
        Row: {
          id: string
          follower_user_id: string
          leader_user_id: string
          bot_id: string
          auto_sync: boolean
          created_at: string
        }
        Insert: {
          id?: string
          follower_user_id: string
          leader_user_id: string
          bot_id: string
          auto_sync?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          follower_user_id?: string
          leader_user_id?: string
          bot_id?: string
          auto_sync?: boolean
          created_at?: string
        }
      }
      digit_predictions: {
        Row: {
          id: string
          user_id: string
          symbol: string
          predicted_digit: number
          confidence: number
          expiry_time: string
          result: number | null
          pnl: number | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          symbol: string
          predicted_digit: number
          confidence: number
          expiry_time: string
          result?: number | null
          pnl?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          symbol?: string
          predicted_digit?: number
          confidence?: number
          expiry_time?: string
          result?: number | null
          pnl?: number | null
          created_at?: string
        }
      }
      watchlist: {
        Row: {
          id: string
          user_id: string
          symbol: string
          market_type: string
          added_at: string
        }
        Insert: {
          id?: string
          user_id: string
          symbol: string
          market_type: string
          added_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          symbol?: string
          market_type?: string
          added_at?: string
        }
      }
      market_cache: {
        Row: {
          id: string
          symbol: string
          market_type: string
          price: number
          volume: number
          bid: number
          ask: number
          timestamp: string
          updated_at: string
        }
        Insert: {
          id?: string
          symbol: string
          market_type: string
          price: number
          volume: number
          bid: number
          ask: number
          timestamp?: string
          updated_at?: string
        }
        Update: {
          id?: string
          symbol?: string
          market_type?: string
          price?: number
          volume?: number
          bid?: number
          ask?: number
          timestamp?: string
          updated_at?: string
        }
      }
      payment_history: {
        Row: {
          id: string
          user_id: string
          type: 'deposit' | 'withdrawal'
          amount: number
          currency: string
          method: 'mpesa' | 'card'
          status: 'pending' | 'completed' | 'failed'
          mpesa_receipt: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: 'deposit' | 'withdrawal'
          amount: number
          currency: string
          method: 'mpesa' | 'card'
          status?: 'pending' | 'completed' | 'failed'
          mpesa_receipt?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          type?: 'deposit' | 'withdrawal'
          amount?: number
          currency?: string
          method?: 'mpesa' | 'card'
          status?: 'pending' | 'completed' | 'failed'
          mpesa_receipt?: string | null
          created_at?: string
        }
      }
      volatility_guide: {
        Row: {
          id: string
          symbol: string
          market_type: string
          description: string
          typical_spreads: string
          best_trading_hours: string
          risk_level: string
          indicators_guide: string
          created_at: string
        }
        Insert: {
          id?: string
          symbol: string
          market_type: string
          description: string
          typical_spreads: string
          best_trading_hours: string
          risk_level: string
          indicators_guide: string
          created_at?: string
        }
        Update: {
          id?: string
          symbol?: string
          market_type?: string
          description?: string
          typical_spreads?: string
          best_trading_hours?: string
          risk_level?: string
          indicators_guide?: string
          created_at?: string
        }
      }
      futures_analysis_cache: {
        Row: {
          id: string
          symbol: string
          implied_volatility: number
          open_interest: number
          basis: number
          contango_backwardation: string
          volume_profile: Record<string, any>
          updated_at: string
        }
        Insert: {
          id?: string
          symbol: string
          implied_volatility: number
          open_interest: number
          basis: number
          contango_backwardation: string
          volume_profile: Record<string, any>
          updated_at?: string
        }
        Update: {
          id?: string
          symbol?: string
          implied_volatility?: number
          open_interest?: number
          basis?: number
          contango_backwardation?: string
          volume_profile?: Record<string, any>
          updated_at?: string
        }
      }
      volatility_spreads: {
        Row: {
          id: string
          vol_fast: string
          vol_slow: string
          spread_value: number
          correlation: number
          mean: number
          std_dev: number
          timestamp: string
        }
        Insert: {
          id?: string
          vol_fast: string
          vol_slow: string
          spread_value: number
          correlation: number
          mean: number
          std_dev: number
          timestamp?: string
        }
        Update: {
          id?: string
          vol_fast?: string
          vol_slow?: string
          spread_value?: number
          correlation?: number
          mean?: number
          std_dev?: number
          timestamp?: string
        }
      }
      volatility_regimes: {
        Row: {
          id: string
          symbol: string
          regime_type: 'trending' | 'ranging' | 'mean_reverting'
          strength: number
          duration_minutes: number
          timestamp: string
        }
        Insert: {
          id?: string
          symbol: string
          regime_type: 'trending' | 'ranging' | 'mean_reverting'
          strength: number
          duration_minutes: number
          timestamp?: string
        }
        Update: {
          id?: string
          symbol?: string
          regime_type?: 'trending' | 'ranging' | 'mean_reverting'
          strength?: number
          duration_minutes?: number
          timestamp?: string
        }
      }
    }
    Views: {}
    Functions: {}
    Enums: {}
  }
}
