import { NextResponse } from 'next/server'
import { getTelemetrySnapshot } from '@/lib/telemetry'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const data = await getTelemetrySnapshot()
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=45, stale-while-revalidate=60'
      }
    })
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to load telemetry' },
      { status: 500 }
    )
  }
}
