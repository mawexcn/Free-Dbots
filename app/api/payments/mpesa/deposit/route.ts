import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { initiateMpesaDeposit, recordPaymentTransaction } from '@/lib/payment-handler'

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
        { error: 'KYC verification required before deposit' },
        { status: 403 }
      )
    }

    // Initiate M-Pesa STK Push
    const mpesaResponse = await initiateMpesaDeposit({
      phoneNumber: phoneNumber.replace(/[^0-9]/g, ''),
      amount,
      accountReference: `DEP_${user.id}_${Date.now()}`,
      description: `Trading Platform Deposit`,
    })

    // Record transaction as pending
    await recordPaymentTransaction(
      user.id,
      'deposit',
      amount,
      'mpesa',
      'pending'
    )

    return NextResponse.json({
      success: true,
      message: 'Deposit initiated. Check your phone for M-Pesa prompt.',
      data: mpesaResponse,
    })
  } catch (error) {
    console.error('Deposit error:', error)
    return NextResponse.json(
      { error: 'Failed to initiate deposit' },
      { status: 500 }
    )
  }
}
