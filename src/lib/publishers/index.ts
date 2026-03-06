import type { ChannelType } from '../types';
import { blogPublishers } from './blog';
import { feedPublishers } from './feed';
import { videoPublishers } from './video';

interface PublishResult {
  success: boolean;
  url?: string;
  error?: string;
}

interface PublishContent {
  title: string;
  body: string;
  mediaUrls?: string[];
  videoPath?: string;
}

/**
 * 채널 유형에 따라 적절한 퍼블리셔를 호출하여 콘텐츠를 발행합니다.
 */
export async function publishContent(
  channel: ChannelType,
  content: PublishContent
): Promise<PublishResult> {
  // 블로그 채널
  const blogPublisher = blogPublishers[channel];
  if (blogPublisher) {
    return blogPublisher(content);
  }

  // 피드 채널
  const feedPublisher = feedPublishers[channel];
  if (feedPublisher) {
    return feedPublisher(content);
  }

  // 비디오 채널
  const videoPublisher = videoPublishers[channel];
  if (videoPublisher) {
    return videoPublisher(content);
  }

  return {
    success: false,
    error: `지원하지 않는 채널입니다: ${channel}. 사용 가능한 채널을 확인해주세요.`,
  };
}

export { blogPublishers } from './blog';
export { feedPublishers } from './feed';
export { videoPublishers } from './video';
