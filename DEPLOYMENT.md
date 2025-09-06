# Deployment Options

## ⚠️ Cloudflare Limitations

**Standard Cloudflare Workers/Pages**: ❌ Cannot run yt-dlp (no binary execution)

**Cloudflare Workers Containers (Beta)**: ⚠️ Possible but not recommended
- Limited to 50MB containers
- No persistent storage
- High latency for media processing
- Better suited for API-only services

## ✅ Recommended Alternatives

### 1. **Fly.io** (Best for this app)
```bash
# Install flyctl
curl -L https://fly.io/install.sh | sh

# Deploy
fly launch
fly deploy
```

### 2. **Railway** (Easiest)
```bash
railway login
railway up
```

### 3. **DigitalOcean App Platform**
- Push to GitHub
- Connect repo in DO console
- Auto-deploys with Dockerfile

### 4. **Self-hosted VPS** (Most control)
- Any VPS provider (DigitalOcean, Linode, Vultr)
- Full control over resources
- Best for high usage

## Hybrid Architecture (Cloudflare + Backend)

If you want to use Cloudflare:

1. **Frontend**: Deploy static files to Cloudflare Pages
2. **Backend**: Deploy Node.js server to Fly.io/Railway
3. **API calls**: Frontend on CF Pages → Backend on Fly.io

```bash
# Deploy frontend to Cloudflare Pages
npx wrangler pages deploy public --project-name=yt-dl-frontend

# Deploy backend elsewhere
fly deploy  # or railway up
```

This gives you Cloudflare's CDN benefits while maintaining full yt-dlp functionality.