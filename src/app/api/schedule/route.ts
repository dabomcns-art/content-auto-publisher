import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { getSchedules, createSchedule } from '@/lib/db';
import type { ChannelType } from '@/lib/types';

export async function GET() {
  try {
    const schedules = getSchedules();
    return NextResponse.json(schedules);
  } catch (error) {
    console.error('스케줄 목록 조회 실패:', error);
    return NextResponse.json(
      { error: '스케줄 목록을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

interface ScheduleRequest {
  cronExpression: string;
  channels: ChannelType[];
  topicId?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: ScheduleRequest = await request.json();

    if (!body.cronExpression) {
      return NextResponse.json(
        { error: 'Cron 표현식은 필수 입력 항목입니다.' },
        { status: 400 }
      );
    }

    if (!body.channels || body.channels.length === 0) {
      return NextResponse.json(
        { error: '하나 이상의 채널을 선택해주세요.' },
        { status: 400 }
      );
    }

    const schedule = createSchedule({
      id: uuidv4(),
      topic_id: body.topicId || null,
      cron_expression: body.cronExpression,
      channels: JSON.stringify(body.channels),
      is_active: true,
    });

    return NextResponse.json(schedule, { status: 201 });
  } catch (error) {
    console.error('스케줄 생성 실패:', error);
    return NextResponse.json(
      { error: '스케줄을 생성하는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
