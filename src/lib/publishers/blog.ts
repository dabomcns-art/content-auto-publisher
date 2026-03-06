import type { ChannelType } from '../types';

interface PublishResult {
  success: boolean;
  url?: string;
  error?: string;
}

interface BlogContent {
  title: string;
  body: string;
  mediaUrls?: string[];
}

// ---- WordPress ----
export async function publishToWordPress(content: BlogContent): Promise<PublishResult> {
  const siteUrl = process.env.WORDPRESS_SITE_URL;
  const username = process.env.WORDPRESS_USERNAME;
  const appPassword = process.env.WORDPRESS_APP_PASSWORD;

  if (!siteUrl || !username || !appPassword) {
    return {
      success: false,
      error: 'WordPress가 설정되지 않았습니다. Settings에서 WORDPRESS_SITE_URL, WORDPRESS_USERNAME, WORDPRESS_APP_PASSWORD를 입력해주세요.',
    };
  }

  try {
    const credentials = Buffer.from(`${username}:${appPassword}`).toString('base64');
    const apiUrl = `${siteUrl.replace(/\/$/, '')}/wp-json/wp/v2/posts`;

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${credentials}`,
      },
      body: JSON.stringify({
        title: content.title,
        content: content.body,
        status: 'publish',
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`WordPress API 오류 (${response.status}): ${errorData}`);
    }

    const data = (await response.json()) as { link?: string };
    return { success: true, url: data.link || siteUrl };
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
    return { success: false, error: `WordPress 발행 실패: ${message}` };
  }
}

// ---- Blogger ----
export async function publishToBlogger(content: BlogContent): Promise<PublishResult> {
  const blogId = process.env.BLOGGER_BLOG_ID;
  const accessToken = process.env.BLOGGER_ACCESS_TOKEN;

  if (!blogId || !accessToken) {
    return {
      success: false,
      error: 'Blogger가 설정되지 않았습니다. Settings에서 BLOGGER_BLOG_ID, BLOGGER_ACCESS_TOKEN을 입력해주세요.',
    };
  }

  try {
    const apiUrl = `https://www.googleapis.com/blogger/v3/blogs/${blogId}/posts/`;

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        kind: 'blogger#post',
        title: content.title,
        content: content.body,
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Blogger API 오류 (${response.status}): ${errorData}`);
    }

    const data = (await response.json()) as { url?: string };
    return { success: true, url: data.url };
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
    return { success: false, error: `Blogger 발행 실패: ${message}` };
  }
}

// ---- Naver Blog ----
export async function publishToNaverBlog(content: BlogContent): Promise<PublishResult> {
  const accessToken = process.env.NAVER_BLOG_ACCESS_TOKEN;

  if (!accessToken) {
    return {
      success: false,
      error: 'Naver Blog가 설정되지 않았습니다. Settings에서 NAVER_BLOG_ACCESS_TOKEN을 입력해주세요.',
    };
  }

  try {
    const apiUrl = 'https://openapi.naver.com/blog/writePost.json';

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Bearer ${accessToken}`,
      },
      body: new URLSearchParams({
        title: content.title,
        contents: content.body,
      }).toString(),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Naver Blog API 오류 (${response.status}): ${errorData}`);
    }

    const data = (await response.json()) as { message?: { result?: { postUrl?: string } } };
    const postUrl = data.message?.result?.postUrl;
    return { success: true, url: postUrl };
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
    return { success: false, error: `Naver Blog 발행 실패: ${message}` };
  }
}

/** 블로그 채널별 퍼블리셔 매핑 */
export const blogPublishers: Record<string, (content: BlogContent) => Promise<PublishResult>> = {
  wordpress: publishToWordPress,
  blogger: publishToBlogger,
  naver_blog: publishToNaverBlog,
};
