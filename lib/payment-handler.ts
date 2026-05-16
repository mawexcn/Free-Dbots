import axios from 'axios'
import { supabase } from './supabase'

// M-Pesa API Configuration
const MPESA_API_URL = process.env.MPESA_API_URL || 'https://sandbox.safaricom.co.ke'
const CONSUMER_KEY = process.env.MPESA_CONSUMER_KEY || ''
const CONSUMER_SECRET = process.env.MPESA_CONSUMER_SECRET || ''
const BUSINESS_SHORT_CODE = process.env.MPESA_BUSINESS_SHORT_CODE || ''
const MPESA_PASSKEY = process.env.MPESA_PASSKEY || ''

interface MpesaDepositRequest {
  phoneNumber: string
  amount: number
  accountReference: string
  description: string
}

interface MpesaWithdrawalRequest {
  phoneNumber: string
  amount: number
  remarks: string
}

/**
 * Get OAuth token for M-Pesa API
 */
export async function getMpesaToken() {
  try {
    const auth = Buffer.from(`${CONSUMER_KEY}:${CONSUMER_SECRET}`).toString('base64')
    
    const response = await axios.get(
      `${MPESA_API_URL}/oauth/v1/generate?grant_type=client_credentials`,
      {
        headers: {
          Authorization: `Basic ${auth}`,
        },
      }
    )

    return response.data.access_token
  } catch (error) {
    console.error('Error getting M-Pesa token:', error)
    throw error
  }
}

/**
 * Initiate M-Pesa STK Push (deposit)
 */
export async function initiateMpesaDeposit(data: MpesaDepositRequest) {
  try {
    const token = await getMpesaToken()
    const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, -3)
    const password = Buffer.from(`${BUSINESS_SHORT_CODE}${MPESA_PASSKEY}${timestamp}`).toString('base64')

    const response = await axios.post(
      `${MPESA_API_URL}/mpesa/stkpush/v1/processrequest`,
      {
        BusinessShortCode: BUSINESS_SHORT_CODE,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: Math.ceil(data.amount),
        PartyA: data.phoneNumber,
        PartyB: BUSINESS_SHORT_CODE,
        PhoneNumber: data.phoneNumber,
        CallBackURL: `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/mpesa/callback`,
        AccountReference: data.accountReference,
        TransactionDesc: data.description,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    )

    return response.data
  } catch (error) {
    console.error('Error initiating M-Pesa deposit:', error)
    throw error
  }
}

/**
 * Initiate B2C withdrawal (M-Pesa to phone)
 */
export async function initiateMpesaWithdrawal(data: MpesaWithdrawalRequest) {
  try {
    const token = await getMpesaToken()

    const response = await axios.post(
      `${MPESA_API_URL}/mpesa/b2c/v1/paymentrequest`,
      {
        OriginatorConversationID: `withdrawal_${Date.now()}`,
        InitiatorName: 'Trading Platform',
        SecurityCredential: process.env.MPESA_SECURITY_CREDENTIAL,
        CommandID: 'BusinessPayment',
        Amount: Math.ceil(data.amount),
        PartyA: BUSINESS_SHORT_CODE,
        PartyB: data.phoneNumber,
        Remarks: data.remarks,
        QueueTimeOutURL: `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/mpesa/callback`,
        ResultURL: `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/mpesa/callback`,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    )

    return response.data
  } catch (error) {
    console.error('Error initiating M-Pesa withdrawal:', error)
    throw error
  }
}

/**
 * Record payment in database
 */
export async function recordPaymentTransaction(
  userId: string,
  type: 'deposit' | 'withdrawal',
  amount: number,
  method: 'mpesa' | 'card',
  status: 'pending' | 'completed' | 'failed',
  mpesaReceipt?: string
) {
  try {
    const { data, error } = await supabase.from('payment_history').insert({
      user_id: userId,
      type,
      amount,
      currency: 'KES', // Default to Kenyan Shilling
      method,
      status,
      mpesa_receipt: mpesaReceipt || null,
    })

    if (error) throw error
    return data
  } catch (error) {
    console.error('Error recording payment:', error)
    throw error
  }
}

/**
 * Update portfolio balance after payment
 */
export async function updatePortfolioBalance(userId: string, amount: number, type: 'deposit' | 'withdrawal') {
  try {
    // Get current portfolio
    const { data: portfolio, error: fetchError } = await supabase
      .from('portfolios')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (fetchError) throw fetchError

    const newBalance = type === 'deposit' 
      ? portfolio.balance + amount 
      : portfolio.balance - amount

    const { error: updateError } = await supabase
      .from('portfolios')
      .update({
        balance: newBalance,
        total_value: newBalance, // Update total value too
      })
      .eq('user_id', userId)

    if (updateError) throw updateError
    
    return { newBalance }
  } catch (error) {
    console.error('Error updating portfolio:', error)
    throw error
  }
}

/**
 * Verify M-Pesa callback signature (optional for sandbox)
 */
export function verifyCallbackSignature(signature: string, timestamp: string, data: any): boolean {
  // In production, verify the HMAC-SHA256 signature
  // For now, accept all callbacks in development
  if (process.env.NODE_ENV === 'development') {
    return true
  }
  
  // TODO: Implement HMAC-SHA256 verification
  return false
}
