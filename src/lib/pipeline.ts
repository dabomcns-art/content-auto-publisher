import type { ChannelType, TTSConfig, RemotionConfig, PipelineStep } from './types';
import { getTopic, updateTopic, createContent, updateContent, addPipelineLog, getPipelineLogs } from './db';
import { generateScript, generateBlogVariant, generateFeedVariant, generateNarration, generateImagePrompts, generateImage, generateThumbnail } from './gemini';
import { generateSpeech } from './tts';
import { publishContent } from './publishers/index';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';

const OUTPUT_DIR = process.env.OUTPUT_DIR || './output';
const CHECKPOINT_DIR = path.resolve('./data/checkpoints');

interface Checkpoint {
  topicId: string;
  completedSteps: number[];
  narration?: string;
  audioPath?: string;
  shortsImages?: string[];
  videoPath?: string;
}

function getCheckpointPath(topicId: string): string {
  return path.join(CHECKPOINT_DIR, `${topicId}.json`);
}

function loadCheckpoint(topicId: string): Checkpoint {
  const cpPath = getCheckpointPath(topicId);
  if (fs.existsSync(cpPath)) {
    try {
      return JSON.parse(fs.readFileSync(cpPath, 'utf-8'));
    } catch {
      // 손상된 체크포인트는 새로 생성
    }
  }
  return { topicId, completedSteps: [] };
}

function saveCheckpoint(checkpoint: Checkpoint): void {
  if (!fs.existsSync(CHECKPOINT_DIR)) {
    fs.mkdirSync(CHECKPOINT_DIR, { recursive: true });
  }
  fs.writeFileSync(getCheckpointPath(checkpoint.topicId), JSON.stringify(checkpoint, null, 2));
}

const PIPELINE_STEPS = [
  { step: 1, name: '스크립트 생성' },
  { step: 2, name: '이미지 생성' },
  { step: 3, name: '블로그 콘텐츠 생성 및 등록' },
  { step: 4, name: '피드 콘텐츠 생성 및 등록' },
  { step: 5, name: '나레이션 생성' },
  { step: 6, name: 'TTS 음성 변환' },
  { step: 7, name: '쇼츠 이미지 생성' },
  { step: 8, name: '영상 생성' },
  { step: 9, name: '영상 채널 등록' },
  { step: 10, name: '완료' },
];

function getTopicOutputDir(topicId: string): string {
  const dir = path.join(OUTPUT_DIR, topicId);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function categorizeChannels(channels: ChannelType[]) {
  const blogChannels: ChannelType[] = [];
  const feedChannels: ChannelType[] = [];
  const videoChannels: ChannelType[] = [];
  const blogTypes: ChannelType[] = ['wordpress', 'blogger', 'naver_blog'];
  const videoTypes: ChannelType[] = ['youtube_shorts', 'instagram_reels', 'tiktok', 'naver_clip'];

  for (const ch of channels) {
    if (blogTypes.includes(ch)) blogChannels.push(ch);
    else if (videoTypes.includes(ch)) videoChannels.push(ch);
    else feedChannels.push(ch);
  }

  return { blogChannels, feedChannels, videoChannels };
}

export async function runPipeline(
  topicId: string,
  channels: ChannelType[],
  ttsConfig: TTSConfig,
  remotionConfig: RemotionConfig,
): Promise<void> {
  const outputDir = getTopicOutputDir(topicId);
  const { blogChannels, feedChannels, videoChannels } = categorizeChannels(channels);
  const checkpoint = loadCheckpoint(topicId);

  try {
    updateTopic(topicId, { status: 'generating' });
    const topic = getTopic(topicId);
    if (!topic) throw new Error('주제를 찾을 수 없습니다.');

    // Step 1: 스크립트 생성
    if (!checkpoint.completedSteps.includes(1)) {
      addPipelineLog(topicId, 1, '스크립트 생성', 'running', 'Gemini로 스크립트를 생성합니다...');
      let script = topic.script;
      if (!script) {
        script = await generateScript(topic.title, topic.description);
        updateTopic(topicId, { script });
      }
      addPipelineLog(topicId, 1, '스크립트 생성', 'done', '스크립트 생성 완료');
      checkpoint.completedSteps.push(1);
      saveCheckpoint(checkpoint);
    }

    const updatedTopic = getTopic(topicId)!;
    const script = updatedTopic.script || '';

    // Step 2: 이미지 생성 (썸네일 1장 + 본문 6장)
    if (!checkpoint.completedSteps.includes(2)) {
      addPipelineLog(topicId, 2, '이미지 생성', 'running', '썸네일 및 본문 이미지를 생성합니다...');
      const thumbnailPath = path.join(outputDir, 'thumbnail.svg');
      await generateThumbnail(topic.title, thumbnailPath);
      updateTopic(topicId, { thumbnail_url: thumbnailPath });

      const imagePrompts = await generateImagePrompts(script, 6);
      const imagePaths: string[] = [];
      for (let i = 0; i < imagePrompts.length; i++) {
        const imgPath = path.join(outputDir, `image_${i + 1}.svg`);
        await generateImage(imagePrompts[i], imgPath);
        imagePaths.push(imgPath);
      }
      updateTopic(topicId, { images: JSON.stringify(imagePaths) });
      addPipelineLog(topicId, 2, '이미지 생성', 'done', `썸네일 1장 + 본문 이미지 ${imagePaths.length}장 생성 완료`);
      checkpoint.completedSteps.push(2);
      saveCheckpoint(checkpoint);
    }

    // 이미지 경로 재로드
    const topicWithImages = getTopic(topicId)!;
    const imagePaths: string[] = topicWithImages.images ? JSON.parse(topicWithImages.images) : [];
    const thumbnailPath = topicWithImages.thumbnail_url || path.join(outputDir, 'thumbnail.svg');

    // Step 3: 블로그 채널별 스크립트 변형 및 등록
    if (!checkpoint.completedSteps.includes(3)) {
      if (blogChannels.length > 0) {
        addPipelineLog(topicId, 3, '블로그 콘텐츠', 'running', `${blogChannels.length}개 블로그 채널 처리 중...`);
        for (const channel of blogChannels) {
          const variant = await generateBlogVariant(script, channel);
          const contentId = uuidv4();
          createContent({
            id: contentId,
            topic_id: topicId,
            type: 'blog',
            channel,
            title: variant.title,
            body: variant.body,
            media_urls: JSON.stringify(imagePaths),
            status: 'publishing',
          });

          const result = await publishContent(channel, {
            title: variant.title,
            body: variant.body,
            mediaUrls: imagePaths,
          });

          updateContent(contentId, {
            status: result.success ? 'published' : 'failed',
            published_url: result.url || null,
            error_message: result.error || null,
          });
        }
        addPipelineLog(topicId, 3, '블로그 콘텐츠', 'done', `${blogChannels.length}개 블로그 채널 처리 완료`);
      } else {
        addPipelineLog(topicId, 3, '블로그 콘텐츠', 'done', '선택된 블로그 채널이 없어 건너뜁니다.');
      }
      checkpoint.completedSteps.push(3);
      saveCheckpoint(checkpoint);
    }

    // Step 4: 피드 채널별 스크립트 변형 및 등록
    if (!checkpoint.completedSteps.includes(4)) {
      if (feedChannels.length > 0) {
        addPipelineLog(topicId, 4, '피드 콘텐츠', 'running', `${feedChannels.length}개 피드 채널 처리 중...`);
        for (const channel of feedChannels) {
          const variant = await generateFeedVariant(script, channel);
          const contentId = uuidv4();
          const feedText = `${variant.text}\n\n${variant.hashtags.map(t => `#${t}`).join(' ')}`;
          createContent({
            id: contentId,
            topic_id: topicId,
            type: 'feed',
            channel,
            title: topic.title,
            body: feedText,
            media_urls: JSON.stringify([thumbnailPath, ...imagePaths.slice(0, 3)]),
            status: 'publishing',
          });

          const result = await publishContent(channel, {
            title: topic.title,
            body: feedText,
            mediaUrls: [thumbnailPath],
          });

          updateContent(contentId, {
            status: result.success ? 'published' : 'failed',
            published_url: result.url || null,
            error_message: result.error || null,
          });
        }
        addPipelineLog(topicId, 4, '피드 콘텐츠', 'done', `${feedChannels.length}개 피드 채널 처리 완료`);
      } else {
        addPipelineLog(topicId, 4, '피드 콘텐츠', 'done', '선택된 피드 채널이 없어 건너뜁니다.');
      }
      checkpoint.completedSteps.push(4);
      saveCheckpoint(checkpoint);
    }

    // Step 5: 나레이션 생성
    if (!checkpoint.completedSteps.includes(5)) {
      if (videoChannels.length > 0) {
        addPipelineLog(topicId, 5, '나레이션 생성', 'running', '쇼츠용 나레이션을 생성합니다...');
        const narration = await generateNarration(script);
        checkpoint.narration = narration;
        const narrationPath = path.join(outputDir, 'narration.txt');
        fs.writeFileSync(narrationPath, narration);
        addPipelineLog(topicId, 5, '나레이션 생성', 'done', '나레이션 생성 완료 (50초+)');
      } else {
        addPipelineLog(topicId, 5, '나레이션 생성', 'done', '선택된 영상 채널이 없어 건너뜁니다.');
      }
      checkpoint.completedSteps.push(5);
      saveCheckpoint(checkpoint);
    }

    // Step 6: TTS 음성 변환
    if (!checkpoint.completedSteps.includes(6)) {
      if (videoChannels.length > 0) {
        addPipelineLog(topicId, 6, 'TTS 변환', 'running', '나레이션을 음성으로 변환합니다...');
        const audioPath = path.join(outputDir, 'narration.mp3');
        await generateSpeech(checkpoint.narration || '', ttsConfig, audioPath);
        checkpoint.audioPath = audioPath;
        addPipelineLog(topicId, 6, 'TTS 변환', 'done', '음성 파일 생성 완료');
      } else {
        addPipelineLog(topicId, 6, 'TTS 변환', 'done', '선택된 영상 채널이 없어 건너뜁니다.');
      }
      checkpoint.completedSteps.push(6);
      saveCheckpoint(checkpoint);
    }

    // Step 7: 쇼츠 이미지 생성
    if (!checkpoint.completedSteps.includes(7)) {
      if (videoChannels.length > 0) {
        addPipelineLog(topicId, 7, '쇼츠 이미지', 'running', '쇼츠용 이미지 6장을 생성합니다...');
        const shortsImagePrompts = await generateImagePrompts(checkpoint.narration || script, 6);
        const shortsImages: string[] = [];
        for (let i = 0; i < shortsImagePrompts.length; i++) {
          const imgPath = path.join(outputDir, `shorts_${i + 1}.svg`);
          await generateImage(shortsImagePrompts[i], imgPath);
          shortsImages.push(imgPath);
        }
        checkpoint.shortsImages = shortsImages;
        addPipelineLog(topicId, 7, '쇼츠 이미지', 'done', `쇼츠 이미지 ${shortsImages.length}장 생성 완료`);
      } else {
        addPipelineLog(topicId, 7, '쇼츠 이미지', 'done', '선택된 영상 채널이 없어 건너뜁니다.');
      }
      checkpoint.completedSteps.push(7);
      saveCheckpoint(checkpoint);
    }

    // Step 8: 영상 생성 (Remotion placeholder)
    if (!checkpoint.completedSteps.includes(8)) {
      if (videoChannels.length > 0) {
        addPipelineLog(topicId, 8, '영상 생성', 'running', 'Remotion으로 영상을 합성합니다...');
        const videoPath = path.join(outputDir, 'shorts.mp4');
        // Remotion 렌더링 placeholder - 실제로는 Remotion bundle + render 필요
        const placeholderInfo = JSON.stringify({
          type: 'remotion_placeholder',
          config: remotionConfig,
          audioPath: checkpoint.audioPath,
          images: checkpoint.shortsImages,
          narration: checkpoint.narration,
          message: 'Remotion 렌더링이 구현되면 이 파일이 실제 영상으로 대체됩니다.',
        }, null, 2);
        fs.writeFileSync(videoPath, placeholderInfo);
        checkpoint.videoPath = videoPath;
        addPipelineLog(topicId, 8, '영상 생성', 'done', '영상 생성 완료 (placeholder)');
      } else {
        addPipelineLog(topicId, 8, '영상 생성', 'done', '선택된 영상 채널이 없어 건너뜁니다.');
      }
      checkpoint.completedSteps.push(8);
      saveCheckpoint(checkpoint);
    }

    // Step 9: 영상 채널별 등록
    if (!checkpoint.completedSteps.includes(9)) {
      if (videoChannels.length > 0) {
        addPipelineLog(topicId, 9, '영상 채널 등록', 'running', `${videoChannels.length}개 영상 채널 업로드 중...`);
        for (const channel of videoChannels) {
          const contentId = uuidv4();
          createContent({
            id: contentId,
            topic_id: topicId,
            type: 'video',
            channel,
            title: topic.title,
            body: checkpoint.narration || '',
            media_urls: JSON.stringify(checkpoint.shortsImages || []),
            status: 'publishing',
          });

          const result = await publishContent(channel, {
            title: topic.title,
            body: checkpoint.narration || '',
            videoPath: checkpoint.videoPath,
            mediaUrls: checkpoint.shortsImages,
          });

          updateContent(contentId, {
            status: result.success ? 'published' : 'failed',
            published_url: result.url || null,
            error_message: result.error || null,
          });
        }
        addPipelineLog(topicId, 9, '영상 채널 등록', 'done', `${videoChannels.length}개 영상 채널 처리 완료`);
      } else {
        addPipelineLog(topicId, 9, '영상 채널 등록', 'done', '선택된 영상 채널이 없어 건너뜁니다.');
      }
      checkpoint.completedSteps.push(9);
      saveCheckpoint(checkpoint);
    }

    // Step 10: 완료
    updateTopic(topicId, { status: 'published' });
    addPipelineLog(topicId, 10, '완료', 'done', '모든 파이프라인 단계가 완료되었습니다.');
    checkpoint.completedSteps.push(10);
    saveCheckpoint(checkpoint);

  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
    updateTopic(topicId, { status: 'failed' });
    addPipelineLog(topicId, 0, '파이프라인 오류', 'error', message);
    console.error('[Pipeline] 오류:', message);
  }
}

export function getPipelineStatus(topicId: string): PipelineStep[] {
  const logs = getPipelineLogs(topicId) as Array<{
    step: number;
    step_name: string;
    status: string;
    message: string | null;
  }>;

  const statusMap = new Map<number, PipelineStep>();

  // Initialize all steps
  for (const s of PIPELINE_STEPS) {
    statusMap.set(s.step, { step: s.step, name: s.name, status: 'pending' });
  }

  // Apply log entries (latest status wins)
  for (const log of logs.reverse()) {
    if (statusMap.has(log.step)) {
      statusMap.set(log.step, {
        step: log.step,
        name: log.step_name,
        status: log.status as PipelineStep['status'],
        message: log.message || undefined,
      });
    }
  }

  return Array.from(statusMap.values()).sort((a, b) => a.step - b.step);
}
