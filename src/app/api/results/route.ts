import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
    const channel = searchParams.get('channel');
    const status = searchParams.get('status');

    const offset = (page - 1) * limit;
    const db = getDb();

    let whereClause = '';
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (channel) {
      conditions.push('c.channel = ?');
      params.push(channel);
    }

    if (status) {
      conditions.push('c.status = ?');
      params.push(status);
    }

    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }

    const countResult = db.prepare(
      `SELECT COUNT(*) as total FROM contents c ${whereClause}`
    ).get(...params) as { total: number };

    const contents = db.prepare(
      `SELECT c.*, t.title as topic_title
       FROM contents c
       JOIN topics t ON c.topic_id = t.id
       ${whereClause}
       ORDER BY c.updated_at DESC
       LIMIT ? OFFSET ?`
    ).all(...params, limit, offset);

    return NextResponse.json({
      data: contents,
      pagination: {
        page,
        limit,
        total: countResult.total,
        totalPages: Math.ceil(countResult.total / limit),
      },
    });
  } catch (error) {
    console.error('결과 목록 조회 실패:', error);
    return NextResponse.json(
      { error: '결과 목록을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
