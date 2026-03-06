interface PublishResult {
  success: boolean;
  url?: string;
  error?: string;
}

interface FeedContent {
  title: string;
  body: string;
  mediaUrls?: string[];
}

const NOT_CONFIGURED_ERROR = '채널이 설정되지 않았습니다. Settings에서 API 키를 입력해주세요.';

// ---- Instagram ----
export async function publishToInstagram(content: FeedContent): Promise<PublishResult> {
  const accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;
  const accountId = process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID;

  if (!accessToken || !accountId) {
    return { success: false, error: `Instagram ${NOT_CONFIGURED_ERROR}` };
  }

  try {
    // Step 1: 미디어 컨테이너 생성
    const imageUrl = content.mediaUrls?.[0];
    if (!imageUrl) {
      return { success: false, error: 'Instagram 발행에는 이미지가 필요합니다.' };
    }

    const createMediaUrl = `https://graph.facebook.com/v18.0/${accountId}/media`;
    const createResponse = await fetch(createMediaUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_url: imageUrl,
        caption: content.body,
        access_token: accessToken,
      }),
    });

    if (!createResponse.ok) {
      const errorData = await createResponse.text();
      throw new Error(`미디어 생성 오류 (${createResponse.status}): ${errorData}`);
    }

    const mediaData = (await createResponse.json()) as { id: string };

    // Step 2: 미디어 발행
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
      url: `https://www.instagram.com/p/${publishData.id}`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
    return { success: false, error: `Instagram 발행 실패: ${message}` };
  }
}

// ---- Facebook ----
export async function publishToFacebook(content: FeedContent): Promise<PublishResult> {
  const accessToken = process.env.FACEBOOK_ACCESS_TOKEN;
  const pageId = process.env.FACEBOOK_PAGE_ID;

  if (!accessToken || !pageId) {
    return { success: false, error: `Facebook ${NOT_CONFIGURED_ERROR}` };
  }

  try {
    const apiUrl = `https://graph.facebook.com/v18.0/${pageId}/feed`;

    const body: Record<string, string> = {
      message: content.body,
      access_token: accessToken,
    };

    if (content.mediaUrls?.[0]) {
      body.link = content.mediaUrls[0];
    }

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Facebook API 오류 (${response.status}): ${errorData}`);
    }

    const data = (await response.json()) as { id: string };
    return {
      success: true,
      url: `https://www.facebook.com/${data.id}`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
    return { success: false, error: `Facebook 발행 실패: ${message}` };
  }
}

// ---- Threads ----
export async function publishToThreads(content: FeedContent): Promise<PublishResult> {
  const accessToken = process.env.THREADS_ACCESS_TOKEN;
  const userId = process.env.THREADS_USER_ID;

  if (!accessToken || !userId) {
    return { success: false, error: `Threads ${NOT_CONFIGURED_ERROR}` };
  }

  try {
    // Step 1: 미디어 컨테이너 생성
    const createUrl = `https://graph.threads.net/v1.0/${userId}/threads`;
    const createBody: Record<string, string> = {
      media_type: content.mediaUrls?.[0] ? 'IMAGE' : 'TEXT',
      text: content.body,
      access_token: accessToken,
    };

    if (content.mediaUrls?.[0]) {
      createBody.image_url = content.mediaUrls[0];
    }

    const createResponse = await fetch(createUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(createBody),
    });

    if (!createResponse.ok) {
      const errorData = await createResponse.text();
      throw new Error(`Threads 생성 오류 (${createResponse.status}): ${errorData}`);
    }

    const createData = (await createResponse.json()) as { id: string };

    // Step 2: 발행
    const publishUrl = `https://graph.threads.net/v1.0/${userId}/threads_publish`;
    const publishResponse = await fetch(publishUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        creation_id: createData.id,
        access_token: accessToken,
      }),
    });

    if (!publishResponse.ok) {
      const errorData = await publishResponse.text();
      throw new Error(`Threads 발행 오류 (${publishResponse.status}): ${errorData}`);
    }

    const publishData = (await publishResponse.json()) as { id: string };
    return {
      success: true,
      url: `https://www.threads.net/post/${publishData.id}`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
    return { success: false, error: `Threads 발행 실패: ${message}` };
  }
}

// ---- Pinterest ----
export async function publishToPinterest(content: FeedContent): Promise<PublishResult> {
  const accessToken = process.env.PINTEREST_ACCESS_TOKEN;
  const boardId = process.env.PINTEREST_BOARD_ID;

  if (!accessToken || !boardId) {
    return { success: false, error: `Pinterest ${NOT_CONFIGURED_ERROR}` };
  }

  try {
    const apiUrl = 'https://api.pinterest.com/v5/pins';

    const pinData: Record<string, unknown> = {
      title: content.title,
      description: content.body,
      board_id: boardId,
    };

    if (content.mediaUrls?.[0]) {
      pinData.media_source = {
        source_type: 'image_url',
        url: content.mediaUrls[0],
      };
    }

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(pinData),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Pinterest API 오류 (${response.status}): ${errorData}`);
    }

    const data = (await response.json()) as { id: string };
    return {
      success: true,
      url: `https://www.pinterest.com/pin/${data.id}`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
    return { success: false, error: `Pinterest 발행 실패: ${message}` };
  }
}

// ---- LinkedIn ----
export async function publishToLinkedIn(content: FeedContent): Promise<PublishResult> {
  const accessToken = process.env.LINKEDIN_ACCESS_TOKEN;
  const personUrn = process.env.LINKEDIN_PERSON_URN;

  if (!accessToken || !personUrn) {
    return { success: false, error: `LinkedIn ${NOT_CONFIGURED_ERROR}` };
  }

  try {
    const apiUrl = 'https://api.linkedin.com/v2/ugcPosts';

    const postData = {
      author: personUrn,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.ugc.ShareContent': {
          shareCommentary: { text: content.body },
          shareMediaCategory: 'NONE',
        },
      },
      visibility: {
        'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
      },
    };

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify(postData),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`LinkedIn API 오류 (${response.status}): ${errorData}`);
    }

    const data = (await response.json()) as { id: string };
    return {
      success: true,
      url: `https://www.linkedin.com/feed/update/${data.id}`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
    return { success: false, error: `LinkedIn 발행 실패: ${message}` };
  }
}

// ---- X (Twitter) ----
export async function publishToX(content: FeedContent): Promise<PublishResult> {
  const apiKey = process.env.X_API_KEY;
  const apiSecret = process.env.X_API_SECRET;
  const accessToken = process.env.X_ACCESS_TOKEN;
  const accessTokenSecret = process.env.X_ACCESS_TOKEN_SECRET;
  const bearerToken = process.env.X_BEARER_TOKEN;

  if (!bearerToken && (!apiKey || !apiSecret || !accessToken || !accessTokenSecret)) {
    return { success: false, error: `X (Twitter) ${NOT_CONFIGURED_ERROR}` };
  }

  try {
    const apiUrl = 'https://api.twitter.com/2/tweets';

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bearerToken}`,
      },
      body: JSON.stringify({
        text: content.body.slice(0, 280),
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`X API 오류 (${response.status}): ${errorData}`);
    }

    const data = (await response.json()) as { data?: { id: string } };
    return {
      success: true,
      url: `https://x.com/i/status/${data.data?.id}`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
    return { success: false, error: `X 발행 실패: ${message}` };
  }
}

/** 피드 채널별 퍼블리셔 매핑 */
export const feedPublishers: Record<string, (content: FeedContent) => Promise<PublishResult>> = {
  instagram: publishToInstagram,
  facebook: publishToFacebook,
  threads: publishToThreads,
  pinterest: publishToPinterest,
  linkedin: publishToLinkedIn,
  x: publishToX,
};
