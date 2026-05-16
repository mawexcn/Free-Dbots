import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { updatePortfolioBalance } from '@/lib/payment-handler'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    console.log('[v0] M-Pesa callback received:', JSON.stringify(body, null, 2))

    // The callback structure varies by transaction type
    // For STK Push (deposit): Body -> stkCallback
    // For B2C (withdrawal): Result

    let transactionRef: string = ''
    let resultCode: number = 0
    let resultDesc: string = ''
    let amount: number = 0
    let mpesaReceiptNumber: string = ''
    let phoneNumber: string = ''

    // Handle STK Push callback (Deposit)
    if (body.Body?.stkCallback) {
      const stkCallback = body.Body.stkCallback
      resultCode = stkCallback.ResultCode
      resultDesc = stkCallback.ResultDesc
      
      if (resultCode === 0 && stkCallback.CallbackMetadata) {
        const metadata = stkCallback.CallbackMetadata.Item
        amount = metadata.find((item: any) => item.Name === 'Amount')?.Value || 0
        mpesaReceiptNumber = metadata.find((item: any) => item.Name === 'MpesaReceiptNumber')?.Value || ''
        phoneNumber = metadata.find((item: any) => item.Name === 'PhoneNumber')?.Value || ''
        transactionRef = `STK_${mpesaReceiptNumber}`
      }
      
      // Extract user ID from merchant reference
      const merchantRef = stkCallback.MerchantRequestID
      const userIdMatch = merchantRef.match(/DEP_([^_]+)_/)
      const userId = userIdMatch ? userIdMatch[1] : ''

      // Update transaction if successful
      if (resultCode === 0 && userId && amount > 0) {
        const supabase = createServerClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.SUPABASE_SERVICE_ROLE_KEY!,
          {
            cookies: {
              getAll() {
                return []
              },
              setAll() {},
            },
          }
        )

        // Mark transaction as completed
        await supabase
          .from('payment_history')
          .update({
            status: 'completed',
            mpesa_receipt: mpesaReceiptNumber,
          })
          .eq('user_id', userId)
          .eq('type', 'deposit')
          .eq('amount', amount)
          .eq('status', 'pending')

        // Update portfolio balance
        await updatePortfolioBalance(userId, amount, 'deposit')

        console.log(`[v0] Deposit confirmed: ${userId}, Amount: ${amount}`)
      } else if (resultCode !== 0) {
        // Mark transaction as failed
        console.log(`[v0] STK callback failed: ${resultDesc}`)
      }
    }

    // Handle B2C callback (Withdrawal)
    if (body.Result) {
      const result = body.Result
      resultCode = result.ResultCode
      resultDesc = result.ResultDesc
      
      if (resultCode === 0 && result.ConversationID) {
        transactionRef = result.ConversationID
        
        // Extract user ID from conversation ID
        const userIdMatch = result.ConversationID.match(/withdrawal_(.+)_/)
        const userId = userIdMatch ? userIdMatch[1] : ''

        const supabase = createServerClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.SUPABASE_SERVICE_ROLE_KEY!,
          {
            cookies: {
              getAll() {
                return []
              },
              setAll() {},
            },
          }
        )

        // Mark withdrawal as completed if successful
        if (result.ResultParameters?.ResultParameter) {
          const params = result.ResultParameters.ResultParameter
          mpesaReceiptNumber = params.find((p: any) => p.Key === 'MpesaReceiptNumber')?.Value || ''
          amount = parseInt(params.find((p: any) => p.Key === 'TransactionAmount')?.Value || '0')

          if (userId && amount > 0) {
            await supabase
              .from('payment_history')
              .update({
                status: 'completed',
                mpesa_receipt: mpesaReceiptNumber,
              })
              .eq('user_id', userId)
              .eq('type', 'withdrawal')
              .eq('amount', amount)
              .eq('status', 'pending')

            console.log(`[v0] Withdrawal confirmed: ${userId}, Amount: ${amount}`)
          }
        }
      } else if (resultCode !== 0) {
        console.log(`[v0] B2C callback failed: ${resultDesc}`)
      }
    }

    // Return success to M-Pesa regardless (prevents retries)
    return NextResponse.json({
      ResponseCode: '00000',
      ResponseDesc: 'Accept the service request successfully.',
    })
  } catch (error) {
    console.error('[v0] M-Pesa callback error:', error)
    
    // Still return success to avoid M-Pesa retries
    return NextResponse.json({
      ResponseCode: '00000',
      ResponseDesc: 'Accept the service request successfully.',
    })
  }
}
