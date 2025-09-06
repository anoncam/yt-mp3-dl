# Audio Extractor

Extract audio from YouTube, YouTube Music, and other video platforms.

## Features

- Extract audio from YouTube, YouTube Music, and 1000+ other sites
- Convert to MP3 format
- Clean web interface
- Automatic file cleanup after 30 minutes
- Video information preview

## Prerequisites

- Node.js (v14 or higher)
- yt-dlp (`brew install yt-dlp` on macOS or `pip install yt-dlp`)
- ffmpeg (`brew install ffmpeg` on macOS)

## Installation

```bash
npm install
```

## Usage

```bash
npm start
```

Then open http://localhost:3000 in your browser.

## Supported Platforms

yt-dlp supports 1000+ sites including:
- YouTube
- YouTube Music
- SoundCloud
- Bandcamp
- Vimeo
- Dailymotion
- And many more...

Note: Spotify and Tidal have DRM protection and cannot be directly downloaded. For these platforms, you would need to use their official APIs or SDKs with proper authentication.

## API Endpoints

- `POST /api/extract` - Extract audio from URL
  - Body: `{ url: string }`
  
- `GET /api/info` - Get video/audio information
  - Query: `?url=<video_url>`