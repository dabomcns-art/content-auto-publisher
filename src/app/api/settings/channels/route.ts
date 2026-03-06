import { NextResponse } from 'next/server';
import { getChannelConfigs } from '@/lib/db';
import type { ChannelConfig, ContentType } from '@/lib/types';

export async function GET() {
  try {
    const configs = getChannelConfigs();

    const grouped: Record<ContentType, ChannelConfig[]> = {
      blog: [],
      feed: [],
      video: [],
    };

    for (const config of configs) {
      const type = config.content_type as ContentType;
      if (grouped[type]) {
        grouped[type].push(config);
      }
    }

    return NextResponse.json(grouped);
  } catch (error) {
    console.error('채널 그룹별 조회 실패:', error);
    return NextResponse.json(
      { error: '채널 설정을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
