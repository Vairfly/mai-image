'use client';

import { useState } from 'react';

import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/shared/components/ui/dialog';

import VideoGallery from './video-gallery';
import { GeneratedVideo } from './video-card';

export default function ActivityVideoGallery() {
  const [selectedVideo, setSelectedVideo] = useState<GeneratedVideo | null>(null);

  const handleVideoSelect = (video: GeneratedVideo) => {
    if (!video.videoUrl) return;
    setSelectedVideo(video);
  };

  return (
    <>
      <VideoGallery onVideoSelect={handleVideoSelect} />

      <Dialog
        open={!!selectedVideo}
        onOpenChange={(open) => {
          if (!open) setSelectedVideo(null);
        }}
      >
        <DialogContent className="max-w-5xl border-none bg-transparent p-0 shadow-none">
          <DialogTitle className="sr-only">Video Preview</DialogTitle>
          {selectedVideo?.videoUrl ? (
            <div className="overflow-hidden rounded-xl bg-black">
              <video
                src={selectedVideo.videoUrl}
                controls
                autoPlay
                playsInline
                className="h-auto max-h-[80vh] w-full"
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
