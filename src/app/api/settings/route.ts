import { NextRequest, NextResponse } from 'next/server';
import { getChannelConfigs, updateChannelConfig } from '@/lib/db';

export async function GET() {
  try {
    const configs = getChannelConfigs();
    return NextResponse.json(configs);
  } catch (error) {
    console.error('채널 설정 조회 실패:', error);
    return NextResponse.json(
      { error: '채널 설정을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

interface SettingsUpdateRequest {
  channel: string;
  isActive?: boolean;
  config?: Record<string, unknown>;
}

export async function PUT(request: NextRequest) {
  try {
    const body: SettingsUpdateRequest = await request.json();

    if (!body.channel) {
      return NextResponse.json(
        { error: '채널명은 필수 입력 항목입니다.' },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = {};
    if (body.isActive !== undefined) updates.is_active = body.isActive ? 1 : 0;
    if (body.config !== undefined) updates.config = JSON.stringify(body.config);

    updateChannelConfig(body.channel, updates);

    return NextResponse.json({ message: '채널 설정이 수정되었습니다.', channel: body.channel });
  } catch (error) {
    console.error('채널 설정 수정 실패:', error);
    return NextResponse.json(
      { error: '채널 설정을 수정하는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
