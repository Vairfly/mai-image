import { getTranslations } from 'next-intl/server';

import { AITaskStatus } from '@/extensions/ai';
import { AudioPlayer, Empty, LazyImage } from '@/shared/blocks/common';
import { TableCard } from '@/shared/blocks/table';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/shared/components/ui/tooltip';
import { AITask, getAITasks, getAITasksCount } from '@/shared/models/ai_task';
import { getUserInfo } from '@/shared/models/user';
import { Button, Tab } from '@/shared/types/blocks/common';
import { type Table } from '@/shared/types/blocks/table';

function safeParseJson(value: any) {
  if (!value) return null;
  if (typeof value === 'object') return value;
  if (typeof value !== 'string') return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function sanitizeUrl(url: string) {
  let sanitizedUrl = url;
  if (
    sanitizedUrl &&
    !sanitizedUrl.startsWith('http') &&
    !sanitizedUrl.startsWith('//') &&
    /^[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+/.test(sanitizedUrl)
  ) {
    sanitizedUrl = `https://${sanitizedUrl}`;
  }

  if (sanitizedUrl.startsWith('http')) {
    const parts = sanitizedUrl.split('://');
    if (parts.length === 2) {
      sanitizedUrl = `${parts[0]}://${parts[1].replace(/\/+/g, '/')}`;
    }
  }

  return sanitizedUrl;
}

export default async function AiTasksPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: number; pageSize?: number; type?: string }>;
}) {
  const { page: pageNum, pageSize, type } = await searchParams;
  const page = pageNum || 1;
  const limit = pageSize || 20;

  const user = await getUserInfo();
  if (!user) {
    return <Empty message="no auth" />;
  }

  const t = await getTranslations('activity.ai-tasks');

  const aiTasks = await getAITasks({
    userId: user.id,
    mediaType: type,
    page,
    limit,
  });

  const total = await getAITasksCount({
    userId: user.id,
    mediaType: type,
  });

  const table: Table = {
    title: t('list.title'),
    columns: [
      {
        name: 'prompt',
        title: t('fields.prompt'),
        type: 'copy',
        className: 'w-[250px] max-w-[250px]',
        callback: (item: AITask) => {
          const text = item.prompt || '-';
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="block max-w-[220px] cursor-help overflow-hidden text-ellipsis whitespace-nowrap">
                  {text}
                </span>
              </TooltipTrigger>
              <TooltipContent
                side="top"
                className="max-w-[520px] whitespace-normal break-words"
              >
                {text}
              </TooltipContent>
            </Tooltip>
          );
        },
      },
      { name: 'mediaType', title: t('fields.media_type'), type: 'label' },
      { name: 'provider', title: t('fields.provider'), type: 'label' },
      { name: 'model', title: t('fields.model'), type: 'label' },
      // { name: 'options', title: t('fields.options'), type: 'copy' },
      { name: 'status', title: t('fields.status'), type: 'label' },
      { name: 'costCredits', title: t('fields.cost_credits'), type: 'label' },
      {
        name: 'result',
        title: t('fields.result'),
        className: 'min-w-[360px]',
        callback: (item: AITask) => {
          const taskInfo = safeParseJson(item.taskInfo);
          const taskResult = safeParseJson(item.taskResult);

          const errorMessage =
            taskInfo?.errorMessage || taskResult?.errorMessage || taskResult?.error;
          if (errorMessage) {
            return <div className="text-red-500">Failed: {String(errorMessage)}</div>;
          }

          const songs: any[] = (taskInfo?.songs || []).filter(
            (song: any) => song?.audioUrl
          );
          if (songs.length > 0) {
            return (
              <div className="flex flex-col gap-2">
                {songs.map((song: any, index: number) => (
                  <AudioPlayer
                    key={song.id || index}
                    src={song.audioUrl}
                    title={song.title}
                    className="w-80"
                  />
                ))}
              </div>
            );
          }

          let imageUrls: string[] = [];
          if (Array.isArray(taskInfo?.images)) {
            imageUrls = taskInfo.images
              .map((img: any) => {
                if (typeof img === 'string') return img;
                if (typeof img === 'object')
                  return img.imageUrl || img.url || img.uri || img.image || img.src;
                return null;
              })
              .filter(Boolean);
          }
          if (imageUrls.length === 0 && taskInfo) {
            const output = taskInfo.output ?? taskInfo.images ?? taskInfo.data;
            if (typeof output === 'string') {
              imageUrls = [output];
            } else if (Array.isArray(output)) {
              imageUrls = output
                .map((img: any) => {
                  if (typeof img === 'string') return img;
                  if (typeof img === 'object')
                    return img.imageUrl || img.url || img.uri || img.image || img.src;
                  return null;
                })
                .filter(Boolean);
            } else if (output && typeof output === 'object') {
              const candidate =
                output.imageUrl || output.url || output.uri || output.image || output.src;
              if (candidate) {
                imageUrls = [candidate];
              }
            }
          }
          if (imageUrls.length === 0 && taskResult) {
            const output = taskResult.output ?? taskResult.images ?? taskResult.data;
            if (typeof output === 'string') {
              imageUrls = [output];
            } else if (Array.isArray(output)) {
              imageUrls = output
                .map((img: any) => {
                  if (typeof img === 'string') return img;
                  if (typeof img === 'object')
                    return img.imageUrl || img.url || img.uri || img.image || img.src;
                  return null;
                })
                .filter(Boolean);
            } else if (output && typeof output === 'object') {
              const candidate =
                output.imageUrl || output.url || output.uri || output.image || output.src;
              if (candidate) {
                imageUrls = [candidate];
              }
            }
          }
          if (imageUrls.length > 0) {
            return (
              <div className="flex flex-col gap-2">
                {imageUrls.map((url: string, index: number) => (
                  <LazyImage
                    key={index}
                    src={sanitizeUrl(url)}
                    alt="Generated image"
                    className="h-40 w-auto max-w-[320px] rounded-lg"
                  />
                ))}
              </div>
            );
          }

          let videos: Array<{ videoUrl: string; thumbnailUrl?: string }> = [];
          if (Array.isArray(taskInfo?.videos)) {
            videos = taskInfo.videos
              .map((video: any) => {
                if (typeof video === 'string') return { videoUrl: video };
                if (typeof video === 'object') {
                  const url =
                    video.videoUrl || video.url || video.uri || video.video || video.src;
                  if (url) return { videoUrl: url, thumbnailUrl: video.thumbnailUrl || video.poster };
                }
                return null;
              })
              .filter(Boolean);
          }
          if (videos.length === 0 && taskInfo) {
            const output = taskInfo.output ?? taskInfo.videos ?? taskInfo.data;
            if (typeof output === 'string') {
              videos = [{ videoUrl: output }];
            } else if (Array.isArray(output)) {
              videos = output
                .map((video: any) => {
                  if (typeof video === 'string') return { videoUrl: video };
                  if (typeof video === 'object') {
                    const url =
                      video.videoUrl || video.url || video.uri || video.video || video.src;
                    if (url) return { videoUrl: url, thumbnailUrl: video.thumbnailUrl || video.poster };
                  }
                  return null;
                })
                .filter((v): v is { videoUrl: string; thumbnailUrl?: string } => v !== null);
            } else if (output && typeof output === 'object') {
              const candidate =
                output.videoUrl || output.url || output.uri || output.video || output.src;
              if (candidate) {
                videos = [{ videoUrl: candidate, thumbnailUrl: output.thumbnailUrl || output.poster }];
              }
            }
          }
          if (videos.length === 0 && taskResult) {
            const output = taskResult.output ?? taskResult.videos ?? taskResult.data;
            if (typeof output === 'string') {
              videos = [{ videoUrl: output }];
            } else if (Array.isArray(output)) {
              videos = output
                .map((video: any) => {
                  if (typeof video === 'string') return { videoUrl: video };
                  if (typeof video === 'object') {
                    const url =
                      video.videoUrl || video.url || video.uri || video.video || video.src;
                    if (url) return { videoUrl: url, thumbnailUrl: video.thumbnailUrl || video.poster };
                  }
                  return null;
                })
                .filter((v): v is { videoUrl: string; thumbnailUrl?: string } => v !== null);
            } else if (output && typeof output === 'object') {
              const candidate =
                output.videoUrl || output.url || output.uri || output.video || output.src;
              if (candidate) {
                videos = [{ videoUrl: candidate, thumbnailUrl: output.thumbnailUrl || output.poster }];
              }
            }
          }
          if (videos.length > 0) {
            return (
              <div className="flex flex-col gap-2">
                {videos.map((video, index: number) => (
                  <video
                    key={index}
                    src={sanitizeUrl(video.videoUrl)}
                    poster={video.thumbnailUrl ? sanitizeUrl(video.thumbnailUrl) : undefined}
                    controls
                    className="h-40 w-auto max-w-[320px] rounded-lg"
                  />
                ))}
              </div>
            );
          }

          return '-';
        },
      },
      { name: 'createdAt', title: t('fields.created_at'), type: 'time' },
      {
        name: 'action',
        title: t('fields.action'),
        type: 'dropdown',
        callback: (item: AITask) => {
          const items: Button[] = [];

          if (
            item.status === AITaskStatus.PENDING ||
            item.status === AITaskStatus.PROCESSING
          ) {
            items.push({
              title: t('list.buttons.refresh'),
              url: `/activity/ai-tasks/${item.id}/refresh`,
              icon: 'RiRefreshLine',
            });
          }

          return items;
        },
      },
    ],
    data: aiTasks,
    emptyMessage: t('list.empty_message'),
    pagination: {
      total,
      page,
      limit,
    },
  };

  const tabs: Tab[] = [
    {
      name: 'all',
      title: t('list.tabs.all'),
      url: '/activity/ai-tasks',
      is_active: !type || type === 'all',
    },
    {
      name: 'music',
      title: t('list.tabs.music'),
      url: '/activity/ai-tasks?type=music',
      is_active: type === 'music',
    },
    {
      name: 'image',
      title: t('list.tabs.image'),
      url: '/activity/ai-tasks?type=image',
      is_active: type === 'image',
    },
    {
      name: 'video',
      title: t('list.tabs.video'),
      url: '/activity/ai-tasks?type=video',
      is_active: type === 'video',
    },
    {
      name: 'audio',
      title: t('list.tabs.audio'),
      url: '/activity/ai-tasks?type=audio',
      is_active: type === 'audio',
    },
    {
      name: 'text',
      title: t('list.tabs.text'),
      url: '/activity/ai-tasks?type=text',
      is_active: type === 'text',
    },
  ];

  return (
    <div className="space-y-8">
      <TableCard title={t('list.title')} tabs={tabs} table={table} />
    </div>
  );
}
