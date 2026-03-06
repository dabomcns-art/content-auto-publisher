import { NextRequest, NextResponse } from 'next/server';
import { getTopic, getPipelineLogs } from '@/lib/db';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ topicId: string }> }
) {
  try {
    const { topicId } = await params;
    const topic = getTopic(topicId);

    if (!topic) {
      return NextResponse.json(
        { error: '해당 토픽을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    const logs = getPipelineLogs(topicId);
    return NextResponse.json({
      topicId,
      topicTitle: topic.title,
      status: topic.status,
      steps: logs,
    });
  } catch (error) {
    console.error('파이프라인 상태 조회 실패:', error);
    return NextResponse.json(
      { error: '파이프라인 상태를 조회하는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
