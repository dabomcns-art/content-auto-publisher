import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs';
import path from 'path';

function getGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('GEMINI_API_KEY가 설정되지 않았습니다. .env 파일을 확인해주세요.');
  }
  return new GoogleGenerativeAI(apiKey);
}

export async function generateScript(topic: string, description: string): Promise<string> {
  const genAI = getGenAI();
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const prompt = `당신은 한국의 인기 콘텐츠 크리에이터입니다. 아래 주제에 대해 흥미롭고 유익한 콘텐츠 스크립트를 작성해주세요.

주제: ${topic}
${description ? `추가 설명: ${description}` : ''}

요구사항:
1. 자연스러운 한국어로 작성 (AI 느낌이 나지 않도록)
2. 독자/시청자가 흥미를 느낄 수 있는 도입부
3. 핵심 정보 5-7가지 포인트
4. 인사이트가 담긴 마무리
5. 전체 길이: 약 1500-2000자
6. 쉽고 친근한 톤 사용
7. 구체적인 예시나 비유 포함

형식:
[제목]
(제목 작성)

[도입]
(흥미로운 도입부)

[본문]
(핵심 포인트들)

[마무리]
(인사이트 있는 마무리)

[태그]
(관련 해시태그 5-10개)`;

  const result = await model.generateContent(prompt);
  return result.response.text();
}

export async function generateBlogVariant(script: string, channel: string): Promise<{ title: string; body: string }> {
  const genAI = getGenAI();
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const channelGuide: Record<string, string> = {
    wordpress: 'WordPress 블로그에 적합한 형태로 SEO 최적화된 HTML 포맷. h2, h3 태그와 단락 구분을 활용.',
    blogger: 'Blogger에 적합한 캐주얼한 톤의 블로그 글. 개인적인 경험과 의견을 추가.',
    naver_blog: '네이버 블로그 스타일로 작성. 소제목, 이모지, 줄바꿈을 활용해 가독성을 높임. 네이버 검색에 최적화.',
  };

  const prompt = `아래 원본 스크립트를 ${channel} 플랫폼에 맞게 변형해주세요.

가이드: ${channelGuide[channel] || '일반 블로그 형식'}

원본 스크립트:
${script}

응답 형식 (JSON):
{"title": "포스팅 제목", "body": "포스팅 본문 내용"}

주의: 반드시 유효한 JSON만 출력하세요. 다른 텍스트는 포함하지 마세요.`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();

  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch {
    // fallback
  }

  return { title: '제목 생성 실패', body: text };
}

export async function generateFeedVariant(script: string, channel: string): Promise<{ text: string; hashtags: string[] }> {
  const genAI = getGenAI();
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const channelGuide: Record<string, string> = {
    instagram: '인스타그램 피드용. 280자 이내. 줄바꿈 활용. 이모지 적절히 사용.',
    facebook: '페이스북 포스트용. 자연스러운 이야기체. 300자 내외.',
    threads: 'Threads용 짧은 텍스트. 핵심만 간결하게. 200자 이내.',
    pinterest: '핀터레스트 설명용. 검색 키워드 중심. 150자 이내.',
    linkedin: '링크드인 전문가 포스트. 비즈니스 인사이트 중심. 400자 내외.',
    x: 'X(트위터)용 트윗. 핵심 메시지 하나. 140자 이내. 임팩트 있게.',
  };

  const prompt = `아래 원본 스크립트를 ${channel} 플랫폼 피드 콘텐츠로 변환해주세요.

가이드: ${channelGuide[channel] || '소셜 미디어 피드 형식'}

원본 스크립트:
${script}

응답 형식 (JSON):
{"text": "피드 텍스트", "hashtags": ["태그1", "태그2"]}

주의: 반드시 유효한 JSON만 출력하세요.`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();

  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch {
    // fallback
  }

  return { text: text.slice(0, 280), hashtags: [] };
}

export async function generateNarration(script: string): Promise<string> {
  const genAI = getGenAI();
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const prompt = `아래 스크립트를 쇼츠/릴스 영상 나레이션으로 변환해주세요.

요구사항:
1. 50초~60초 분량 (약 250~300자)
2. 말하기 편한 자연스러운 한국어
3. 짧은 문장 위주로 구성
4. 청자의 흥미를 끄는 도입
5. 핵심 정보 3-5가지
6. 기억에 남는 마무리 한마디
7. [장면1], [장면2] 등으로 장면 전환점 표시 (6장면)

원본 스크립트:
${script}

나레이션만 출력하세요. 다른 설명은 포함하지 마세요.`;

  const result = await model.generateContent(prompt);
  return result.response.text();
}

export async function generateImagePrompts(script: string, count: number = 6): Promise<string[]> {
  const genAI = getGenAI();
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const prompt = `아래 스크립트의 내용을 시각적으로 표현할 이미지 ${count}장의 프롬프트를 생성해주세요.

스크립트:
${script}

요구사항:
1. 각 프롬프트는 영어로 작성
2. 고품질, 세로형(9:16) 이미지에 적합한 프롬프트
3. 구체적인 시각적 디테일 포함
4. 스크립트 순서에 맞게 장면별로

응답 형식 (JSON 배열):
["prompt 1", "prompt 2", ...]

주의: 반드시 JSON 배열만 출력하세요.`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();

  try {
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch {
    // fallback
  }

  return Array(count).fill('A beautiful high quality illustration related to the topic');
}

export async function generateImage(prompt: string, outputPath: string): Promise<string> {
  const genAI = getGenAI();
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  // Gemini의 이미지 생성 대신 placeholder 이미지를 생성
  // 실제 이미지 생성은 Imagen API 또는 다른 서비스 사용 필요
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // placeholder SVG 이미지 생성
  const svg = `<svg width="1080" height="1920" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:#1a1a2e;stop-opacity:1" />
        <stop offset="100%" style="stop-color:#16213e;stop-opacity:1" />
      </linearGradient>
    </defs>
    <rect width="1080" height="1920" fill="url(#bg)"/>
    <text x="540" y="960" text-anchor="middle" fill="#e2e8f0" font-size="32" font-family="Arial">
      ${prompt.slice(0, 50)}...
    </text>
    <text x="540" y="1020" text-anchor="middle" fill="#94a3b8" font-size="20" font-family="Arial">
      [Gemini Imagen placeholder]
    </text>
  </svg>`;

  fs.writeFileSync(outputPath, svg);
  return outputPath;
}

export async function generateThumbnail(topic: string, outputPath: string): Promise<string> {
  return generateImage(`Thumbnail for: ${topic}`, outputPath);
}
