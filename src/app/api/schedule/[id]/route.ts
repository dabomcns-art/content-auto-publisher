import { NextRequest, NextResponse } from 'next/server';
import { updateSchedule, deleteSchedule } from '@/lib/db';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const updates: Record<string, unknown> = {};
    if (body.isActive !== undefined) updates.is_active = body.isActive;
    if (body.cronExpression !== undefined) updates.cron_expression = body.cronExpression;
    if (body.channels !== undefined) updates.channels = JSON.stringify(body.channels);

    updateSchedule(id, updates);
    return NextResponse.json({ message: '스케줄이 수정되었습니다.', id });
  } catch (error) {
    console.error('스케줄 수정 실패:', error);
    return NextResponse.json(
      { error: '스케줄을 수정하는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    deleteSchedule(id);
    return NextResponse.json({ message: '스케줄이 삭제되었습니다.' });
  } catch (error) {
    console.error('스케줄 삭제 실패:', error);
    return NextResponse.json(
      { error: '스케줄을 삭제하는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
