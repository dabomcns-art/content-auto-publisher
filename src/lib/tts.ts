import fs from 'fs';
import path from 'path';
import type { TTSConfig } from './types';

/**
 * Google Cloud TTS를 사용해 텍스트를 음성으로 변환합니다.
 * API 키가 설정되지 않은 경우 무음 MP3 placeholder를 생성합니다.
 */
export async function generateSpeech(
  text: string,
  config: TTSConfig,
  outputPath: string
): Promise<string> {
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const apiKey = process.env.GOOGLE_CLOUD_TTS_API_KEY;

  if (!apiKey || apiKey === 'your_google_cloud_tts_api_key_here') {
    console.warn('[TTS] Google Cloud TTS API 키가 설정되지 않았습니다. 무음 placeholder를 생성합니다.');
    return createSilentMp3(outputPath);
  }

  try {
    const requestBody = {
      input: { text },
      voice: {
        languageCode: config.language || 'ko-KR',
        name: config.voice || 'ko-KR-Wavenet-A',
      },
      audioConfig: {
        audioEncoding: 'MP3' as const,
        speakingRate: config.speed || 1.0,
        pitch: config.pitch || 0,
        sampleRateHertz: 24000,
      },
    };

    const response = await fetch(
      `https://texttospeech.googleapis.com/v1/text:synthesize?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      }
    );

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`TTS API 오류 (${response.status}): ${errorData}`);
    }

    const data = (await response.json()) as { audioContent: string };

    if (!data.audioContent) {
      throw new Error('TTS API에서 오디오 데이터를 반환하지 않았습니다.');
    }

    const audioBuffer = Buffer.from(data.audioContent, 'base64');
    fs.writeFileSync(outputPath, audioBuffer);

    console.log(`[TTS] 음성 파일 생성 완료: ${outputPath}`);
    return outputPath;
  } catch (error) {
    console.error('[TTS] 음성 생성 실패, 무음 placeholder를 생성합니다:', error);
    return createSilentMp3(outputPath);
  }
}

/**
 * 무음 MP3 placeholder를 생성합니다.
 * 최소한의 유효한 MP3 프레임으로 구성된 약 1초 분량의 무음 파일입니다.
 */
function createSilentMp3(outputPath: string): string {
  // 최소 유효 MP3: MPEG1 Layer3, 128kbps, 44100Hz, 무음 프레임
  // 프레임 헤더 (0xFFFB9004) + 무음 데이터
  const frameHeader = Buffer.from([0xff, 0xfb, 0x90, 0x04]);
  const frameSize = 417; // 128kbps, 44100Hz 기준 프레임 크기
  const silentFrame = Buffer.alloc(frameSize, 0);
  frameHeader.copy(silentFrame, 0);

  // 약 1초 분량 (38프레임 * 26ms ≈ 1초)
  const frames: Buffer[] = [];
  for (let i = 0; i < 38; i++) {
    frames.push(Buffer.from(silentFrame));
  }

  const mp3Data = Buffer.concat(frames);
  fs.writeFileSync(outputPath, mp3Data);

  console.log(`[TTS] 무음 placeholder 생성 완료: ${outputPath}`);
  return outputPath;
}

/** 사용 가능한 한국어 음성 목록 */
export const KOREAN_VOICES = [
  { id: 'ko-KR-Wavenet-A', name: '여성 A (Wavenet)', gender: 'female' },
  { id: 'ko-KR-Wavenet-B', name: '여성 B (Wavenet)', gender: 'female' },
  { id: 'ko-KR-Wavenet-C', name: '남성 C (Wavenet)', gender: 'male' },
  { id: 'ko-KR-Wavenet-D', name: '남성 D (Wavenet)', gender: 'male' },
] as const;
