import { NextRequest, NextResponse } from 'next/server'
import { getTelemetrySnapshot } from '@/lib/telemetry'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const bypassCache = request.nextUrl.searchParams.get('refresh') === '1'
    const data = await getTelemetrySnapshot(undefined, { bypassCache })
    const cacheControl =
      data.ok && !bypassCache
        ? 'public, s-maxage=30, stale-while-revalidate=60'
        : 'no-store, max-age=0'

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': cacheControl
      }
    })
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to load telemetry' },
      {
        status: 500,
        headers: { 'Cache-Control': 'no-store, max-age=0' }
      }
    )
  }
}
