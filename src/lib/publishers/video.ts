import fs from 'fs';

interface PublishResult {
  success: boolean;
  url?: string;
  error?: string;
}

interface VideoContent {
  title: string;
  body: string;
  videoPath?: string;
  mediaUrls?: string[];
}

const NOT_CONFIGURED_ERROR = '채널이 설정되지 않았습니다. Settings에서 API 키를 입력해주세요.';

// ---- YouTube Shorts ----
export async function publishToYouTubeShorts(content: VideoContent): Promise<PublishResult> {
  const accessToken = process.env.YOUTUBE_ACCESS_TOKEN;
  const clientId = process.env.YOUTUBE_CLIENT_ID;
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
  const refreshToken = process.env.YOUTUBE_REFRESH_TOKEN;

  if (!accessToken && (!clientId || !clientSecret || !refreshToken)) {
    return { success: false, error: `YouTube Shorts ${NOT_CONFIGURED_ERROR}` };
  }

  if (!content.videoPath || !fs.existsSync(content.videoPath)) {
    return { success: false, error: 'YouTube Shorts 발행에 필요한 영상 파일을 찾을 수 없습니다.' };
  }

  try {
    // OAuth 토큰 갱신 (필요 시)
    let token = accessToken;
    if (!token && refreshToken) {
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: clientId!,
          client_secret: clientSecret!,
          refresh_token: refreshToken,
          grant_type: 'refresh_token',
        }).toString(),
      });

      if (!tokenResponse.ok) {
        throw new Error('YouTube OAuth 토큰 갱신에 실패했습니다.');
      }

      const tokenData = (await tokenResponse.json()) as { access_token: string };
      token = tokenData.access_token;
    }

    // Step 1: Resumable upload 초기화
    const metadata = {
      snippet: {
        title: content.title,
        description: content.body,
        tags: ['shorts'],
        categoryId: '22',
      },
      status: {
        privacyStatus: 'public',
        selfDeclaredMadeForKids: false,
      },
    };

    const initResponse = await fetch(
      'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json; charset=UTF-8',
          'X-Upload-Content-Type': 'video/mp4',
        },
        body: JSON.stringify(metadata),
      }
    );

    if (!initResponse.ok) {
      const errorData = await initResponse.text();
      throw new Error(`업로드 초기화 오류 (${initResponse.status}): ${errorData}`);
    }

    const uploadUrl = initResponse.headers.get('location');
    if (!uploadUrl) {
      throw new Error('업로드 URL을 받지 못했습니다.');
    }

    // Step 2: 영상 업로드
    const videoBuffer = fs.readFileSync(content.videoPath);
    const uploadResponse = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Length': videoBuffer.byteLength.toString(),
      },
      body: videoBuffer,
    });

    if (!uploadResponse.ok) {
      const errorData = await uploadResponse.text();
      throw new Error(`영상 업로드 오류 (${uploadResponse.status}): ${errorData}`);
    }

    const videoData = (await uploadResponse.json()) as { id: string };
    return {
      success: true,
      url: `https://youtube.com/shorts/${videoData.id}`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
    return { success: false, error: `YouTube Shorts 발행 실패: ${message}` };
  }
}

// ---- Instagram Reels ----
export async function publishToInstagramReels(content: VideoContent): Promise<PublishResult> {
  const accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;
  const accountId = process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID;

  if (!accessToken || !accountId) {
    return { success: false, error: `Instagram Reels ${NOT_CONFIGURED_ERROR}` };
  }

  if (!content.videoPath) {
    return { success: false, error: 'Instagram Reels 발행에 필요한 영상 파일을 찾을 수 없습니다.' };
  }

  try {
    // Step 1: 미디어 컨테이너 생성 (Reels)
    const createUrl = `https://graph.facebook.com/v18.0/${accountId}/media`;
    const createResponse = await fetch(createUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        media_type: 'REELS',
        video_url: content.videoPath,
        caption: content.body,
        access_token: accessToken,
      }),
    });

    if (!createResponse.ok) {
      const errorData = await createResponse.text();
      throw new Error(`미디어 생성 오류 (${createResponse.status}): ${errorData}`);
    }

    const mediaData = (await createResponse.json()) as { id: string };

    // Step 2: 발행
    const publishUrl = `https://graph.facebook.com/v18.0/${accountId}/media_publish`;
    const publishResponse = await fetch(publishUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        creation_id: mediaData.id,
        access_token: accessToken,
      }),
    });

    if (!publishResponse.ok) {
      const errorData = await publishResponse.text();
      throw new Error(`발행 오류 (${publishResponse.status}): ${errorData}`);
    }

    const publishData = (await publishResponse.json()) as { id: string };
    return {
      success: true,
      url: `https://www.instagram.com/reel/${publishData.id}`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
    return { success: false, error: `Instagram Reels 발행 실패: ${message}` };
  }
}

// ---- TikTok ----
export async function publishToTikTok(content: VideoContent): Promise<PublishResult> {
  const accessToken = process.env.TIKTOK_ACCESS_TOKEN;

  if (!accessToken) {
    return { success: false, error: `TikTok ${NOT_CONFIGURED_ERROR}` };
  }

  if (!content.videoPath || !fs.existsSync(content.videoPath)) {
    return { success: false, error: 'TikTok 발행에 필요한 영상 파일을 찾을 수 없습니다.' };
  }

  try {
    // Step 1: 업로드 초기화
    const videoBuffer = fs.readFileSync(content.videoPath);
    const initResponse = await fetch(
      'https://open.tiktokapis.com/v2/post/publish/inbox/video/init/',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8',
        },
        body: JSON.stringify({
          post_info: {
            title: content.title,
            privacy_level: 'PUBLIC_TO_EVERYONE',
            disable_duet: false,
            disable_comment: false,
            disable_stitch: false,
          },
          source_info: {
            source: 'FILE_UPLOAD',
            video_size: videoBuffer.byteLength,
            chunk_size: videoBuffer.byteLength,
            total_chunk_count: 1,
          },
        }),
      }
    );

    if (!initResponse.ok) {
      const errorData = await initResponse.text();
      throw new Error(`TikTok 초기화 오류 (${initResponse.status}): ${errorData}`);
    }

    const initData = (await initResponse.json()) as {
      data?: { publish_id: string; upload_url: string };
    };

    if (!initData.data?.upload_url) {
      throw new Error('TikTok 업로드 URL을 받지 못했습니다.');
    }

    // Step 2: 영상 업로드
    const uploadResponse = await fetch(initData.data.upload_url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Range': `bytes 0-${videoBuffer.byteLength - 1}/${videoBuffer.byteLength}`,
      },
      body: videoBuffer,
    });

    if (!uploadResponse.ok) {
      const errorData = await uploadResponse.text();
      throw new Error(`TikTok 업로드 오류 (${uploadResponse.status}): ${errorData}`);
    }

    return {
      success: true,
      url: `https://www.tiktok.com/@user/video/${initData.data.publish_id}`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
    return { success: false, error: `TikTok 발행 실패: ${message}` };
  }
}

// ---- Naver Clip ----
export async function publishToNaverClip(content: VideoContent): Promise<PublishResult> {
  const accessToken = process.env.NAVER_CLIP_ACCESS_TOKEN;

  if (!accessToken) {
    return { success: false, error: `Naver Clip ${NOT_CONFIGURED_ERROR}` };
  }

  if (!content.videoPath || !fs.existsSync(content.videoPath)) {
    return { success: false, error: 'Naver Clip 발행에 필요한 영상 파일을 찾을 수 없습니다.' };
  }

  try {
    // Naver Clip API (영상 업로드)
    const videoBuffer = fs.readFileSync(content.videoPath);

    const formData = new FormData();
    const blob = new Blob([videoBuffer], { type: 'video/mp4' });
    formData.append('video', blob, 'shorts.mp4');
    formData.append('title', content.title);
    formData.append('description', content.body);

    const response = await fetch('https://apis.naver.com/clip/v1/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Naver Clip API 오류 (${response.status}): ${errorData}`);
    }

    const data = (await response.json()) as { result?: { clipUrl?: string } };
    return {
      success: true,
      url: data.result?.clipUrl,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
    return { success: false, error: `Naver Clip 발행 실패: ${message}` };
  }
}

/** 비디오 채널별 퍼블리셔 매핑 */
export const videoPublishers: Record<string, (content: VideoContent) => Promise<PublishResult>> = {
  youtube_shorts: publishToYouTubeShorts,
  instagram_reels: publishToInstagramReels,
  tiktok: publishToTikTok,
  naver_clip: publishToNaverClip,
};
