const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0'; // Important for Railway

app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/downloads', express.static('downloads'));

if (!fs.existsSync('downloads')) {
    fs.mkdirSync('downloads');
}

if (!fs.existsSync('temp')) {
    fs.mkdirSync('temp');
}

// Helper function to sanitize filename
function sanitizeFilename(filename) {
    return filename
        .replace(/[<>:"/\\|?*]/g, '') // Remove invalid characters
        .replace(/\s+/g, ' ') // Replace multiple spaces with single space
        .trim()
        .substring(0, 200); // Limit length
}

// Server-Sent Events endpoint for streaming output
app.get('/api/extract-stream', async (req, res) => {
    const { url } = req.query;
    
    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }

    // Set up SSE
    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
    });

    const jobId = uuidv4();
    const tempPath = path.join('temp', jobId);
    
    // Send initial command
    res.write(`data: ${JSON.stringify({ 
        type: 'command', 
        text: '$ yt-dlp -x --audio-format mp3 --embed-metadata --add-metadata ' + url 
    })}\n\n`);

    // yt-dlp will handle all metadata and embedding automatically
    const ytDlpArgs = [
        '-x',
        '--audio-format', 'mp3',
        '--audio-quality', '192K',
        '--embed-thumbnail',
        '--add-metadata',
        '--parse-metadata', '%(title)s:%(meta_title)s',
        '--parse-metadata', '%(uploader)s:%(meta_artist)s',
        '--parse-metadata', '%(album)s:%(meta_album)s',
        '--parse-metadata', '%(upload_date)s:%(meta_date)s',
        '-o', `${tempPath}/%(title)s - %(uploader)s.%(ext)s`,
        '--no-playlist',
        '--newline',
        '--progress',
        url
    ];

    const ytDlp = spawn('yt-dlp', ytDlpArgs);
    
    let videoTitle = '';
    let artistName = '';

    ytDlp.stdout.on('data', (data) => {
        const lines = data.toString().split('\n').filter(line => line.trim());
        lines.forEach(line => {
            // Clean ANSI codes and format for terminal display
            const cleanLine = line.replace(/\x1b\[[0-9;]*m/g, '');
            
            // Try to extract title and artist from output
            if (cleanLine.includes('[download] Destination:')) {
                const match = cleanLine.match(/\[download\] Destination: (.+)/);
                if (match) {
                    const filename = path.basename(match[1], '.mp3');
                    const parts = filename.split(' - ');
                    if (parts.length >= 2) {
                        videoTitle = parts[0];
                        artistName = parts[1];
                    }
                }
            }
            
            res.write(`data: ${JSON.stringify({ 
                type: 'output', 
                text: cleanLine 
            })}\n\n`);
        });
    });

    ytDlp.stderr.on('data', (data) => {
        const lines = data.toString().split('\n').filter(line => line.trim());
        lines.forEach(line => {
            const cleanLine = line.replace(/\x1b\[[0-9;]*m/g, '');
            res.write(`data: ${JSON.stringify({ 
                type: 'error', 
                text: cleanLine 
            })}\n\n`);
        });
    });

    ytDlp.on('close', (code) => {
        if (code !== 0) {
            res.write(`data: ${JSON.stringify({ 
                type: 'error', 
                text: 'Process exited with error code ' + code 
            })}\n\n`);
            res.write(`data: ${JSON.stringify({ type: 'done', success: false })}\n\n`);
            res.end();
            return;
        }

        // Find the output file
        if (fs.existsSync(tempPath)) {
            const files = fs.readdirSync(tempPath).filter(f => f.endsWith('.mp3'));
            
            if (files.length > 0) {
                const tempFile = path.join(tempPath, files[0]);
                const outputFilename = sanitizeFilename(files[0]);
                const outputPath = path.join('downloads', outputFilename);
                
                // Move file to downloads
                fs.renameSync(tempFile, outputPath);
                
                // Clean up temp directory
                fs.rmdirSync(tempPath, { recursive: true });
                
                const stats = fs.statSync(outputPath);
                
                res.write(`data: ${JSON.stringify({ 
                    type: 'output', 
                    text: '✓ Audio extraction complete with metadata' 
                })}\n\n`);
                
                res.write(`data: ${JSON.stringify({ 
                    type: 'output', 
                    text: `✓ File saved: ${outputFilename}` 
                })}\n\n`);
                
                res.write(`data: ${JSON.stringify({ 
                    type: 'done', 
                    success: true,
                    filename: outputFilename,
                    downloadUrl: `/downloads/${encodeURIComponent(outputFilename)}`,
                    size: stats.size,
                    title: videoTitle,
                    artist: artistName
                })}\n\n`);

                // Schedule cleanup
                setTimeout(() => {
                    if (fs.existsSync(outputPath)) {
                        fs.unlinkSync(outputPath);
                    }
                }, 30 * 60 * 1000);
            } else {
                res.write(`data: ${JSON.stringify({ 
                    type: 'error', 
                    text: 'No output file generated' 
                })}\n\n`);
                res.write(`data: ${JSON.stringify({ type: 'done', success: false })}\n\n`);
            }
        } else {
            res.write(`data: ${JSON.stringify({ 
                type: 'error', 
                text: 'Output directory not found' 
            })}\n\n`);
            res.write(`data: ${JSON.stringify({ type: 'done', success: false })}\n\n`);
        }
        
        res.end();
    });

    // Handle client disconnect
    req.on('close', () => {
        ytDlp.kill();
        // Clean up temp directory if it exists
        if (fs.existsSync(tempPath)) {
            fs.rmSync(tempPath, { recursive: true, force: true });
        }
    });
});

app.get('/api/info', async (req, res) => {
    const { url } = req.query;

    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }

    const ytDlp = spawn('yt-dlp', [
        '--dump-json',
        '--no-playlist',
        url
    ]);

    let output = '';
    let errorOutput = '';

    ytDlp.stdout.on('data', (data) => {
        output += data.toString();
    });

    ytDlp.stderr.on('data', (data) => {
        errorOutput += data.toString();
    });

    ytDlp.on('close', (code) => {
        if (code !== 0) {
            return res.status(500).json({ 
                error: 'Failed to get video info',
                details: errorOutput 
            });
        }

        try {
            const info = JSON.parse(output);
            res.json({
                title: info.title || 'Unknown',
                duration: info.duration || 0,
                thumbnail: info.thumbnail || '',
                uploader: info.uploader || info.artist || 'Unknown',
                album: info.album || '',
                artist: info.artist || info.uploader || 'Unknown'
            });
        } catch (e) {
            res.status(500).json({ error: 'Failed to parse video info' });
        }
    });
});

app.listen(PORT, HOST, () => {
    console.log(`Server running on http://${HOST}:${PORT}`);
});