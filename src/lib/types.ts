export type ContentStatus = 'pending' | 'generating' | 'ready' | 'publishing' | 'published' | 'failed';
export type ContentType = 'blog' | 'feed' | 'video';
export type ChannelType =
  | 'youtube_shorts' | 'instagram_reels' | 'tiktok' | 'naver_clip'
  | 'instagram' | 'facebook' | 'threads' | 'pinterest' | 'linkedin' | 'x'
  | 'wordpress' | 'blogger' | 'naver_blog';

export interface Topic {
  id: string;
  title: string;
  description: string;
  status: ContentStatus;
  script: string | null;
  thumbnail_url: string | null;
  images: string | null; // JSON array of image paths
  created_at: string;
  updated_at: string;
}

export interface Content {
  id: string;
  topic_id: string;
  type: ContentType;
  channel: ChannelType;
  title: string;
  body: string;
  media_urls: string | null; // JSON array
  status: ContentStatus;
  published_url: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface Schedule {
  id: string;
  topic_id: string | null;
  cron_expression: string;
  channels: string; // JSON array of ChannelType
  is_active: boolean;
  last_run: string | null;
  next_run: string | null;
  created_at: string;
}

export interface ChannelConfig {
  id: string;
  channel: ChannelType;
  display_name: string;
  is_active: boolean;
  content_type: ContentType;
  auth_status: 'connected' | 'expired' | 'not_configured';
  config: string | null; // JSON
}

export interface TTSConfig {
  voice: string;
  language: string;
  speed: number;
  pitch: number;
}

export interface RemotionConfig {
  transition: 'crossfade' | 'slide' | 'zoom' | 'none';
  motionIntensity: number;
  subtitleSize: 'small' | 'medium' | 'large';
  subtitlePosition: 'bottom' | 'center';
  aspectRatio: '9:16' | '16:9' | '1:1';
}

export interface PipelineStep {
  step: number;
  name: string;
  status: 'pending' | 'running' | 'done' | 'error';
  message?: string;
  progress?: number;
}

export interface TopicFormData {
  title: string;
  description: string;
  channels: ChannelType[];
  ttsConfig: TTSConfig;
  remotionConfig: RemotionConfig;
  scheduledAt?: string;
  bulkTopics?: string[];
}

export const CHANNEL_INFO: Record<ChannelType, { name: string; type: ContentType; icon: string; color: string }> = {
  youtube_shorts: { name: 'YouTube Shorts', type: 'video', icon: 'play_circle', color: 'red' },
  instagram_reels: { name: 'Instagram Reels', type: 'video', icon: 'camera', color: 'pink' },
  tiktok: { name: 'TikTok', type: 'video', icon: 'music_note', color: 'cyan' },
  naver_clip: { name: 'Naver Clip', type: 'video', icon: 'view_compact', color: 'green' },
  instagram: { name: 'Instagram', type: 'feed', icon: 'photo_camera', color: 'pink' },
  facebook: { name: 'Facebook', type: 'feed', icon: 'thumb_up', color: 'blue' },
  threads: { name: 'Threads', type: 'feed', icon: 'alternate_email', color: 'slate' },
  pinterest: { name: 'Pinterest', type: 'feed', icon: 'push_pin', color: 'red' },
  linkedin: { name: 'LinkedIn', type: 'feed', icon: 'work', color: 'blue' },
  x: { name: 'X (Twitter)', type: 'feed', icon: 'tag', color: 'slate' },
  wordpress: { name: 'WordPress', type: 'blog', icon: 'edit_note', color: 'blue' },
  blogger: { name: 'Blogger', type: 'blog', icon: 'rss_feed', color: 'orange' },
  naver_blog: { name: 'Naver Blog', type: 'blog', icon: 'article', color: 'green' },
};

export const DEFAULT_TTS_CONFIG: TTSConfig = {
  voice: 'ko-KR-Wavenet-A',
  language: 'ko-KR',
  speed: 1.0,
  pitch: 0,
};

export const DEFAULT_REMOTION_CONFIG: RemotionConfig = {
  transition: 'crossfade',
  motionIntensity: 75,
  subtitleSize: 'large',
  subtitlePosition: 'bottom',
  aspectRatio: '9:16',
};
