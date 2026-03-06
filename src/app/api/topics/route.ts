import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { getTopics, createTopic } from '@/lib/db';
import type { TopicFormData } from '@/lib/types';

export async function GET() {
  try {
    const topics = getTopics();
    return NextResponse.json(topics);
  } catch (error) {
    console.error('토픽 목록 조회 실패:', error);
    return NextResponse.json(
      { error: '토픽 목록을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: TopicFormData = await request.json();

    if (!body.title) {
      return NextResponse.json(
        { error: '제목은 필수 입력 항목입니다.' },
        { status: 400 }
      );
    }

    // 대량 생성 모드
    if (body.bulkTopics && body.bulkTopics.length > 0) {
      const created = body.bulkTopics.map((title) => {
        return createTopic({
          id: uuidv4(),
          title,
          description: body.description || '',
          status: 'pending',
        });
      });
      return NextResponse.json(created, { status: 201 });
    }

    // 단일 생성
    const topic = createTopic({
      id: uuidv4(),
      title: body.title,
      description: body.description || '',
      status: 'pending',
    });

    return NextResponse.json(topic, { status: 201 });
  } catch (error) {
    console.error('토픽 생성 실패:', error);
    return NextResponse.json(
      { error: '토픽을 생성하는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
