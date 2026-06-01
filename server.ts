import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API Route to fetch video details from multiple platforms
  app.post("/api/analyze", async (req, res) => {
    let { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: "URL is required" });
    }

    // Extract URL from text if needed (handles shared text with links)
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const matches = url.match(urlRegex);
    if (matches && matches.length > 0) {
      url = matches[0];
    }

    const isTikTok = url.includes("tiktok.com") || url.includes("douyin.com");

    try {
      if (isTikTok) {
        // Using TikWM API for TikTok because it provides rich metadata
        const response = await fetch(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}`);
        const data = await response.json();

        if (data.code !== 0) {
          return res.status(errorStatus(data.code)).json({ error: data.msg || "Failed to fetch TikTok video" });
        }

        // Standardize output for frontend
        return res.json({
          platform: "tiktok",
          data: data.data
        });
      } else {
        // Try Loader.to for most social platforms as it's more reliable in this environment
        const isYT = url.includes("youtube.com") || url.includes("youtu.be");
        const isFB = url.includes("facebook.com") || url.includes("fb.watch");
        const isTW = url.includes("twitter.com") || url.includes("x.com");
        const isIG = url.includes("instagram.com");

        if (isYT || isFB || isTW || isIG) {
          try {
            console.log("Analyzing via Loader.to:", url);
            // format=720 for MP4, format=mp3 for audio. We use 720 as default.
            const loaderResponse = await fetch(`https://loader.to/ajax/download.php?url=${encodeURIComponent(url)}&format=720`);
            
            if (!loaderResponse.ok) {
              throw new Error(`Loader.to HTTP error: ${loaderResponse.status}`);
            }
            
            const loaderData = await loaderResponse.json();

            if (loaderData.success && loaderData.id) {
              const id = loaderData.id;
              // Poll for progress (max 20 attempts, 2s each = 40s total)
              for (let i = 0; i < 20; i++) {
                await new Promise(r => setTimeout(r, 2000));
                const progRes = await fetch(`https://p.savenow.to/api/progress?id=${id}`);
                
                if (!progRes.ok) continue; // Retry polling if temporary network issue
                
                const progData = await progRes.json();
                console.log(`Polling Loader.to (${i+1}/20): progress=${progData.progress}% success=${progData.success}`);

                if ((progData.success === 1 || progData.success === true) && progData.download_url) {
                  return res.json({
                    platform: "other",
                    data: {
                      id: id,
                      title: loaderData.title || progData.text || "Video Download",
                      play: progData.download_url,
                      hdplay: progData.download_url,
                      music: progData.download_url,
                      cover: loaderData.info?.image || "https://images.unsplash.com/photo-1611162617474-5b21e879e113?q=80&w=300&auto=format&fit=crop",
                      author: {
                        nickname: isYT ? "YouTube Video" : isFB ? "Facebook Video" : isIG ? "Instagram Video" : "Social Video",
                        unique_id: "downloader",
                        avatar: isYT ? "https://www.youtube.com/s/desktop/28b8f87e/img/favicon_144x144.png" : "https://www.facebook.com/images/fb_icon_325x325.png"
                      }
                    }
                  });
                }
                
                if (progData.success === -1 || progData.success === false) {
                  console.warn("Loader.to reported an error during conversion:", progData.text);
                  break; // Fall through to Cobalt
                }
              }
            }
          } catch (e: any) {
            console.warn("Loader.to integration failed:", e.message);
          }
        }

        // Final fallback: Try public Cobalt instances
        const instances = [
          "https://cobalt.qwer.host/api/json",
          "https://cobalt.vin/api/json",
          "https://cobalt.fast-it.ru/api/json",
          "https://cobalt.instance.moe/api/json",
          "https://co.waifu.me/api/json",
          "https://cobalt.ayaya.one/api/json",
          "https://cobalt.nightmo.ai/api/json",
          "https://cobalt.softcat.gay/api/json"
        ];
        
        let data: any = null;
        let lastError = "";

        for (const instance of instances) {
          try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 8000); // 8s timeout per instance

            const response = await fetch(instance, {
              method: "POST",
              signal: controller.signal,
              headers: {
                "Accept": "application/json",
                "Content-Type": "application/json",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
              },
              body: JSON.stringify({
                url: url,
                vCodec: "h264",
                vQuality: "720"
              })
            });

            clearTimeout(timeout);

            if (response.ok) {
              data = await response.json();
              if (data.status !== "error") break;
              lastError = data.text || "Instance error";
            }
          } catch (e: any) {
            // Don't log "fetch failed" for every instance unless we really want to debug
            // Silent failure for fallback instances
            lastError = e.message;
          }
        }

        if (!data || data.status === "error") {
          return res.status(400).json({ 
            error: "Hệ thống tải video đang bận. Vui lòng thử lại sau hoặc sử dụng link khác. Gợi ý: Kiểm tra link xem có ở chế độ công khai không." 
          });
        }

        // Map Cobalt v10 response to our structure
        const videoUrl = data.url || (data.picker && data.picker[0]?.url) || "";
        
        return res.json({
          platform: "other",
          data: {
            id: Date.now().toString(),
            title: data.text || "Video Download",
            play: videoUrl,
            hdplay: videoUrl,
            music: videoUrl,
            cover: "https://images.unsplash.com/photo-1611162617474-5b21e879e113?q=80&w=300&auto=format&fit=crop",
            author: {
              nickname: "Video Downloader",
              unique_id: "downloader",
              avatar: "https://images.unsplash.com/photo-1611162617474-5b21e879e113?q=80&w=100&auto=format&fit=crop"
            }
          }
        });
      }
    } catch (error) {
      console.error("Analysis API Error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Keep old TikTok route for compatibility if needed, but point to analyze logic
  app.post("/api/tiktok", async (req, res) => {
    res.redirect(307, "/api/analyze");
  });

  // Proxy route for video streaming (inline viewing for previews)
  app.get("/api/proxy", async (req, res) => {
    const { url } = req.query;
    if (!url) return res.status(400).send("URL is required");

    try {
      const targetUrl = typeof url === "string" ? url : String(url);
      const response = await fetch(targetUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          "Referer": new URL(targetUrl).origin
        }
      });

      if (!response.ok) {
        return res.status(response.status).send(`Failed to fetch video: ${response.statusText}`);
      }

      const contentType = response.headers.get("content-type") || "video/mp4";
      res.setHeader("Content-Type", contentType);
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cache-Control", "public, max-age=3600");

      if (response.body) {
         // @ts-ignore - response.body is a ReadableStream in Node 18+
         const reader = response.body.getReader();
         while (true) {
           const { done, value } = await reader.read();
           if (done) break;
           res.write(value);
         }
         res.end();
      } else {
         const arrayBuffer = await response.arrayBuffer();
         res.send(Buffer.from(arrayBuffer));
      }
    } catch (error: any) {
      console.error("Proxy Error:", error.message);
      res.status(500).send("Proxy failed");
    }
  });

  // Proxy download route to force download
  app.get("/api/download", async (req, res) => {
    const { url, filename } = req.query;
    if (!url) return res.status(400).send("URL is required");

    try {
      const response = await fetch(url as string, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
      });
      if (!response.ok) throw new Error(`Failed to fetch resource: ${response.statusText}`);

      const contentType = response.headers.get("content-type") || "application/octet-stream";
      res.setHeader("Content-Type", contentType);
      res.setHeader("Content-Disposition", `attachment; filename="${filename || 'download'}"`);

      // Using readable stream to pipe data
      const reader = response.body?.getReader();
      if (!reader) {
        const arrayBuffer = await response.arrayBuffer();
        res.send(Buffer.from(arrayBuffer));
        return;
      }

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(value);
      }
      res.end();
    } catch (error) {
      console.error("Download Error:", error);
      res.status(500).send("Download failed");
    }
  });

  function errorStatus(code: number) {
    switch (code) {
      case -1: return 400; // Invalid URL
      case -2: return 404; // Video not found
      default: return 500;
    }
  }

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
