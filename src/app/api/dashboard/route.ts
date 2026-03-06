import { NextResponse } from 'next/server';
import { getDashboardStats } from '@/lib/db';

export async function GET() {
  try {
    const stats = getDashboardStats();
    return NextResponse.json(stats);
  } catch (error) {
    console.error('대시보드 통계 조회 실패:', error);
    return NextResponse.json(
      { error: '대시보드 통계를 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
