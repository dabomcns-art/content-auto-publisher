import { NextRequest, NextResponse } from 'next/server';
import { getTopic, updateTopic, deleteTopic, getContents } from '@/lib/db';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const topic = getTopic(id);

    if (!topic) {
      return NextResponse.json(
        { error: '해당 토픽을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    const contents = getContents(id);
    return NextResponse.json({ ...topic, contents });
  } catch (error) {
    console.error('토픽 조회 실패:', error);
    return NextResponse.json(
      { error: '토픽을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = getTopic(id);
    if (!existing) {
      return NextResponse.json(
        { error: '해당 토픽을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    const updated = updateTopic(id, body);
    return NextResponse.json(updated);
  } catch (error) {
    console.error('토픽 수정 실패:', error);
    return NextResponse.json(
      { error: '토픽을 수정하는 중 오류가 발생했습니다.' },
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
    const existing = getTopic(id);
    if (!existing) {
      return NextResponse.json(
        { error: '해당 토픽을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    deleteTopic(id);
    return NextResponse.json({ message: '토픽이 삭제되었습니다.' });
  } catch (error) {
    console.error('토픽 삭제 실패:', error);
    return NextResponse.json(
      { error: '토픽을 삭제하는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
