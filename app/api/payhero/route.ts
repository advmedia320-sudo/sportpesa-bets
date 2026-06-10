import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const body = await request.json()

  const response = await fetch('https://backend.payhero.co.ke/api/v2/payments', {
    method: 'POST',
    headers: {
      'Authorization': 'Basic aXQ4ajhUcG9Cb2N0NE9JYk9uVEs6UEpOMVZUQjA5WDhNb1ZQTlVxZElibGhWeVQ3Wm9PdXN6bkVMbUFDTg==',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  })

  const data = await response.json()
  console.log('PAYHERO POST RESPONSE:', JSON.stringify(data))
  return NextResponse.json(data)
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const reference = searchParams.get('reference')

  const response = await fetch(
    `https://backend.payhero.co.ke/api/v2/payments?reference=${reference}`,
    {
      method: 'GET',
      headers: {
        'Authorization': 'Basic aXQ4ajhUcG9Cb2N0NE9JYk9uVEs6UEpOMVZUQjA5WDhNb1ZQTlVxZElibGhWeVQ3Wm9PdXN6bkVMbUFDTg=='
      }
    }
  )

  const data = await response.json()
  console.log('PAYHERO POLL RESPONSE:', JSON.stringify(data))
  return NextResponse.json(data)
}