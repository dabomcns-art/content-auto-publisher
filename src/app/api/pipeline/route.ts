import { NextRequest, NextResponse } from 'next/server';
import { getTopic } from '@/lib/db';
import { runPipeline } from '@/lib/pipeline';
import type { ChannelType, TTSConfig, RemotionConfig } from '@/lib/types';

interface PipelineRequest {
  topicId: string;
  channels: ChannelType[];
  ttsConfig: TTSConfig;
  remotionConfig: RemotionConfig;
}

export async function POST(request: NextRequest) {
  try {
    const body: PipelineRequest = await request.json();

    if (!body.topicId) {
      return NextResponse.json(
        { error: '토픽 ID는 필수 입력 항목입니다.' },
        { status: 400 }
      );
    }

    const topic = getTopic(body.topicId);
    if (!topic) {
      return NextResponse.json(
        { error: '해당 토픽을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    if (!body.channels || body.channels.length === 0) {
      return NextResponse.json(
        { error: '하나 이상의 채널을 선택해주세요.' },
        { status: 400 }
      );
    }

    // 파이프라인을 비동기로 실행 (응답은 즉시 반환)
    runPipeline(body.topicId, body.channels, body.ttsConfig, body.remotionConfig).catch(console.error);

    return NextResponse.json({
      status: 'started',
      topicId: body.topicId,
    });
  } catch (error) {
    console.error('파이프라인 시작 실패:', error);
    return NextResponse.json(
      { error: '파이프라인을 시작하는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
