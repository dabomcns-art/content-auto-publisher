import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import type { Topic, Content, Schedule, ChannelConfig } from './types';

const DB_PATH = process.env.DATABASE_PATH || './data/content-publisher.db';

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (db) return db;

  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  initSchema(db);
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS topics (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      status TEXT DEFAULT 'pending',
      script TEXT,
      thumbnail_url TEXT,
      images TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contents (
      id TEXT PRIMARY KEY,
      topic_id TEXT NOT NULL,
      type TEXT NOT NULL,
      channel TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT DEFAULT '',
      media_urls TEXT,
      status TEXT DEFAULT 'pending',
      published_url TEXT,
      error_message TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (topic_id) REFERENCES topics(id)
    );

    CREATE TABLE IF NOT EXISTS schedules (
      id TEXT PRIMARY KEY,
      topic_id TEXT,
      cron_expression TEXT NOT NULL,
      channels TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      last_run TEXT,
      next_run TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (topic_id) REFERENCES topics(id)
    );

    CREATE TABLE IF NOT EXISTS channel_configs (
      id TEXT PRIMARY KEY,
      channel TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      is_active INTEGER DEFAULT 0,
      content_type TEXT NOT NULL,
      auth_status TEXT DEFAULT 'not_configured',
      config TEXT
    );

    CREATE TABLE IF NOT EXISTS pipeline_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      topic_id TEXT NOT NULL,
      step INTEGER NOT NULL,
      step_name TEXT NOT NULL,
      status TEXT NOT NULL,
      message TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (topic_id) REFERENCES topics(id)
    );
  `);

  // Seed default channel configs if empty
  const count = db.prepare('SELECT COUNT(*) as c FROM channel_configs').get() as { c: number };
  if (count.c === 0) {
    seedChannelConfigs(db);
  }
}

function seedChannelConfigs(db: Database.Database) {
  const channels = [
    { id: 'ch-yt', channel: 'youtube_shorts', display_name: 'YouTube Shorts', content_type: 'video' },
    { id: 'ch-ig-r', channel: 'instagram_reels', display_name: 'Instagram Reels', content_type: 'video' },
    { id: 'ch-tt', channel: 'tiktok', display_name: 'TikTok', content_type: 'video' },
    { id: 'ch-nc', channel: 'naver_clip', display_name: 'Naver Clip', content_type: 'video' },
    { id: 'ch-ig', channel: 'instagram', display_name: 'Instagram', content_type: 'feed' },
    { id: 'ch-fb', channel: 'facebook', display_name: 'Facebook', content_type: 'feed' },
    { id: 'ch-th', channel: 'threads', display_name: 'Threads', content_type: 'feed' },
    { id: 'ch-pt', channel: 'pinterest', display_name: 'Pinterest', content_type: 'feed' },
    { id: 'ch-li', channel: 'linkedin', display_name: 'LinkedIn', content_type: 'feed' },
    { id: 'ch-x', channel: 'x', display_name: 'X (Twitter)', content_type: 'feed' },
    { id: 'ch-wp', channel: 'wordpress', display_name: 'WordPress', content_type: 'blog' },
    { id: 'ch-bg', channel: 'blogger', display_name: 'Blogger', content_type: 'blog' },
    { id: 'ch-nb', channel: 'naver_blog', display_name: 'Naver Blog', content_type: 'blog' },
  ];

  const stmt = db.prepare(`
    INSERT OR IGNORE INTO channel_configs (id, channel, display_name, is_active, content_type, auth_status)
    VALUES (?, ?, ?, 0, ?, 'not_configured')
  `);

  for (const ch of channels) {
    stmt.run(ch.id, ch.channel, ch.display_name, ch.content_type);
  }
}

// ---- Topic CRUD ----
export function getTopics(): Topic[] {
  return getDb().prepare('SELECT * FROM topics ORDER BY created_at DESC').all() as Topic[];
}

export function getTopic(id: string): Topic | undefined {
  return getDb().prepare('SELECT * FROM topics WHERE id = ?').get(id) as Topic | undefined;
}

export function createTopic(topic: Partial<Topic> & { id: string; title: string }): Topic {
  const db = getDb();
  db.prepare(`
    INSERT INTO topics (id, title, description, status, script, thumbnail_url, images)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    topic.id,
    topic.title,
    topic.description || '',
    topic.status || 'pending',
    topic.script || null,
    topic.thumbnail_url || null,
    topic.images || null,
  );
  return getTopic(topic.id)!;
}

export function updateTopic(id: string, updates: Partial<Topic>): Topic | undefined {
  const db = getDb();
  const fields = Object.keys(updates).filter(k => k !== 'id');
  if (fields.length === 0) return getTopic(id);

  const setClause = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => (updates as Record<string, unknown>)[f]);

  db.prepare(`UPDATE topics SET ${setClause}, updated_at = datetime('now') WHERE id = ?`)
    .run(...values, id);
  return getTopic(id);
}

export function deleteTopic(id: string): void {
  const db = getDb();
  db.prepare('DELETE FROM contents WHERE topic_id = ?').run(id);
  db.prepare('DELETE FROM pipeline_logs WHERE topic_id = ?').run(id);
  db.prepare('DELETE FROM topics WHERE id = ?').run(id);
}

// ---- Content CRUD ----
export function getContents(topicId?: string): Content[] {
  const db = getDb();
  if (topicId) {
    return db.prepare('SELECT * FROM contents WHERE topic_id = ? ORDER BY created_at DESC').all(topicId) as Content[];
  }
  return db.prepare('SELECT * FROM contents ORDER BY created_at DESC').all() as Content[];
}

export function createContent(content: Partial<Content> & { id: string; topic_id: string; type: string; channel: string; title: string }): Content {
  const db = getDb();
  db.prepare(`
    INSERT INTO contents (id, topic_id, type, channel, title, body, media_urls, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    content.id,
    content.topic_id,
    content.type,
    content.channel,
    content.title,
    content.body || '',
    content.media_urls || null,
    content.status || 'pending',
  );
  return db.prepare('SELECT * FROM contents WHERE id = ?').get(content.id) as Content;
}

export function updateContent(id: string, updates: Partial<Content>): void {
  const db = getDb();
  const fields = Object.keys(updates).filter(k => k !== 'id');
  if (fields.length === 0) return;

  const setClause = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => (updates as Record<string, unknown>)[f]);

  db.prepare(`UPDATE contents SET ${setClause}, updated_at = datetime('now') WHERE id = ?`)
    .run(...values, id);
}

// ---- Channel Configs ----
export function getChannelConfigs(): ChannelConfig[] {
  return getDb().prepare('SELECT * FROM channel_configs ORDER BY content_type, display_name').all() as ChannelConfig[];
}

export function updateChannelConfig(channel: string, updates: Partial<ChannelConfig>): void {
  const db = getDb();
  const fields = Object.keys(updates).filter(k => k !== 'id' && k !== 'channel');
  if (fields.length === 0) return;

  const setClause = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => (updates as Record<string, unknown>)[f]);

  db.prepare(`UPDATE channel_configs SET ${setClause} WHERE channel = ?`)
    .run(...values, channel);
}

// ---- Schedules ----
export function getSchedules(): Schedule[] {
  return getDb().prepare('SELECT * FROM schedules ORDER BY created_at DESC').all() as Schedule[];
}

export function createSchedule(schedule: Partial<Schedule> & { id: string; cron_expression: string; channels: string }): Schedule {
  const db = getDb();
  db.prepare(`
    INSERT INTO schedules (id, topic_id, cron_expression, channels, is_active)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    schedule.id,
    schedule.topic_id || null,
    schedule.cron_expression,
    schedule.channels,
    schedule.is_active !== false ? 1 : 0,
  );
  return db.prepare('SELECT * FROM schedules WHERE id = ?').get(schedule.id) as Schedule;
}

export function updateSchedule(id: string, updates: Partial<Schedule>): void {
  const db = getDb();
  const fields = Object.keys(updates).filter(k => k !== 'id');
  if (fields.length === 0) return;

  const setClause = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => {
    const val = (updates as Record<string, unknown>)[f];
    if (typeof val === 'boolean') return val ? 1 : 0;
    return val;
  });

  db.prepare(`UPDATE schedules SET ${setClause} WHERE id = ?`)
    .run(...values, id);
}

export function deleteSchedule(id: string): void {
  getDb().prepare('DELETE FROM schedules WHERE id = ?').run(id);
}

// ---- Pipeline Logs ----
export function addPipelineLog(topicId: string, step: number, stepName: string, status: string, message?: string) {
  getDb().prepare(`
    INSERT INTO pipeline_logs (topic_id, step, step_name, status, message)
    VALUES (?, ?, ?, ?, ?)
  `).run(topicId, step, stepName, status, message || null);
}

export function getPipelineLogs(topicId: string) {
  return getDb().prepare('SELECT * FROM pipeline_logs WHERE topic_id = ? ORDER BY created_at DESC').all(topicId);
}

// ---- Dashboard Stats ----
export function getDashboardStats() {
  const db = getDb();
  const totalTopics = (db.prepare('SELECT COUNT(*) as c FROM topics').get() as { c: number }).c;
  const publishedContents = (db.prepare("SELECT COUNT(*) as c FROM contents WHERE status = 'published'").get() as { c: number }).c;
  const pendingContents = (db.prepare("SELECT COUNT(*) as c FROM contents WHERE status IN ('pending', 'generating', 'ready', 'publishing')").get() as { c: number }).c;
  const failedContents = (db.prepare("SELECT COUNT(*) as c FROM contents WHERE status = 'failed'").get() as { c: number }).c;
  const recentContents = db.prepare("SELECT c.*, t.title as topic_title FROM contents c JOIN topics t ON c.topic_id = t.id ORDER BY c.updated_at DESC LIMIT 10").all();

  return {
    totalTopics,
    publishedContents,
    pendingContents,
    failedContents,
    successRate: totalTopics > 0 ? Math.round((publishedContents / Math.max(publishedContents + failedContents, 1)) * 100) : 0,
    recentContents,
  };
}
