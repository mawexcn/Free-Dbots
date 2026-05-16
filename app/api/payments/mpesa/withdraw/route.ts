import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { initiateMpesaWithdrawal, recordPaymentTransaction } from '@/lib/payment-handler'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { phoneNumber, amount } = body

    // Validate input
    if (!phoneNumber || !amount || amount <= 0) {
      return NextResponse.json(
        { error: 'Invalid phone number or amount' },
        { status: 400 }
      )
    }

    // Get user from session
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check KYC status
    const { data: kycData } = await supabase
      .from('kyc_profiles')
      .select('status')
      .eq('user_id', user.id)
      .single()

    if (!kycData || kycData.status !== 'verified') {
      return NextResponse.json(
        { error: 'KYC verification required before withdrawal' },
        { status: 403 }
      )
    }

    // Check portfolio balance
    const { data: portfolio } = await supabase
      .from('portfolios')
      .select('balance')
      .eq('user_id', user.id)
      .single()

    if (!portfolio || portfolio.balance < amount) {
      return NextResponse.json(
        { error: 'Insufficient balance' },
        { status: 400 }
      )
    }

    // Initiate M-Pesa B2C withdrawal
    const mpesaResponse = await initiateMpesaWithdrawal({
      phoneNumber: phoneNumber.replace(/[^0-9]/g, ''),
      amount,
      remarks: `Trading Platform Withdrawal`,
    })

    // Record transaction as pending
    await recordPaymentTransaction(
      user.id,
      'withdrawal',
      amount,
      'mpesa',
      'pending'
    )

    return NextResponse.json({
      success: true,
      message: 'Withdrawal initiated. Check your phone for M-Pesa confirmation.',
      data: mpesaResponse,
    })
  } catch (error) {
    console.error('Withdrawal error:', error)
    return NextResponse.json(
      { error: 'Failed to initiate withdrawal' },
      { status: 500 }
    )
  }
}
