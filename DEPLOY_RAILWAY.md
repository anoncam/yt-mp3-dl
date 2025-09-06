# Deploy to Railway

## Option 1: Deploy via GitHub (Recommended)

1. **Push to GitHub:**
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin YOUR_GITHUB_REPO_URL
git push -u origin main
```

2. **Deploy on Railway:**
- Go to [railway.app](https://railway.app)
- Click "New Project"
- Select "Deploy from GitHub repo"
- Choose your repository
- Railway will automatically detect and deploy

## Option 2: Deploy via CLI

1. **Login to Railway:**
```bash
railway login
# This will open a browser for authentication
```

2. **Initialize and Deploy:**
```bash
railway link  # Link to existing project or create new
railway up    # Deploy the application
```

3. **Get your URL:**
```bash
railway domain
```

## Environment Variables

Railway will automatically set the PORT variable. No additional configuration needed.

## What Railway Will Do

1. Detect Node.js app from `package.json`
2. Read `nixpacks.toml` for Python and ffmpeg installation
3. Install all dependencies including yt-dlp
4. Start the server on the assigned port
5. Provide you with a public URL

## Files Ready for Deployment

✅ `package.json` - Node.js dependencies
✅ `server.js` - Main application (configured for Railway)
✅ `public/index.html` - Frontend
✅ `nixpacks.toml` - Build configuration
✅ `Dockerfile` - Alternative if nixpacks fails
✅ `.gitignore` - Excludes unnecessary files

## Expected URL Format

Your app will be available at:
```
https://YOUR-APP-NAME.up.railway.app
```

## Testing After Deployment

Once deployed, test with:
1. Visit the Railway URL
2. Paste a YouTube URL
3. Click "extract mp3"
4. Download the file

The deployment should take 3-5 minutes for the initial build.