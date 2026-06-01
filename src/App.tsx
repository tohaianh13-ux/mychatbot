/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Download, Link as LinkIcon, Loader2, Video, Music, CheckCircle2, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface TikTokData {
  id: string;
  title: string;
  cover: string;
  play: string;
  hdplay?: string;
  music: string;
  images?: string[];
  author: {
    id: string;
    unique_id: string;
    nickname: string;
    avatar: string;
  };
}

export default function App() {
  const [url, setUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [videoData, setVideoData] = useState<TikTokData | null>(null);
  const [proxyFailed, setProxyFailed] = useState(false);

  const handleAnalyze = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!url.trim()) return;

    setIsLoading(true);
    setError(null);
    setVideoData(null);
    setProxyFailed(false);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Không thể lấy dữ liệu. Hãy kiểm tra lại link.");
      }

      // data is { platform: string, data: TikTokData }
      setVideoData(data.data);
    } catch (err: any) {
      setError(err.message || "Đã xảy ra lỗi không xác định");
    } finally {
      setIsLoading(false);
    }
  };

  const downloadFile = (fileUrl: string, fileName: string = "download") => {
    const downloadUrl = `/api/download?url=${encodeURIComponent(fileUrl)}&filename=${encodeURIComponent(fileName)}`;
    window.open(downloadUrl, "_blank");
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setUrl(text);
    } catch (err) {
      // Background fallback
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 font-sans selection:bg-cyan-500/30">
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-cyan-500/10 blur-[120px] rounded-full" />
        <div className="absolute top-[20%] -right-[10%] w-[35%] h-[35%] bg-purple-500/10 blur-[120px] rounded-full" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-4 py-12 md:py-20">
        {/* Header */}
        <header className="text-center mb-12">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-sm font-bold mb-6 uppercase tracking-widest"
          >
            <CheckCircle2 size={14} />
            <span>Premium Downloader</span>
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-7xl font-black tracking-tight text-white mb-6"
          >
            Chồn Chồn <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">Iu Thúi Thúi Lắm</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto font-medium"
          >
            Tải Video TikTok, YouTube, Facebook HD/4K không logo và Ảnh Slide miễn phí.
          </motion.p>
        </header>

        {/* Input Section */}
        <div className="max-w-3xl mx-auto">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-slate-800/40 backdrop-blur-2xl border border-slate-700/50 p-2 md:p-4 rounded-[2rem] shadow-2xl flex flex-col md:flex-row gap-4"
          >
            <div className="relative flex-1 group">
              <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none text-slate-500 group-focus-within:text-cyan-400 transition-colors">
                <LinkIcon size={22} />
              </div>
              <input
                type="text"
                id="tiktok-url"
                placeholder="Dán link TikTok, YouTube hoặc Facebook tại đây..."
                className="w-full bg-slate-900/60 border-none rounded-2xl py-5 pl-14 pr-24 text-white placeholder:text-slate-500 focus:ring-2 focus:ring-cyan-500/50 outline-none transition-all text-lg font-medium"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
              />
              <button
                onClick={handlePaste}
                className="absolute inset-y-3 right-3 px-4 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-all font-bold text-xs uppercase tracking-wider border border-slate-700"
              >
                Dán
              </button>
            </div>
            <button
              id="btn-analyze"
              onClick={() => handleAnalyze()}
              disabled={isLoading || !url.trim()}
              className="bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 text-slate-950 font-black py-5 px-10 rounded-2xl shadow-xl shadow-cyan-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-3 min-w-[180px] text-lg uppercase"
            >
              {isLoading ? (
                <>
                  <Loader2 size={24} className="animate-spin" />
                  <span>Xử lý...</span>
                </>
              ) : (
                <>
                  <Download size={24} />
                  <span>Tải Ngay</span>
                </>
              )}
            </button>
          </motion.div>
        </div>

        {/* Error Message */}
        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="mt-8 max-w-3xl mx-auto flex items-center gap-4 p-5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400"
            >
              <AlertCircle size={24} className="shrink-0" />
              <p className="font-medium">{error}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Result Section */}
        <AnimatePresence>
          {videoData && (
            <motion.div 
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-16 bg-slate-800/20 backdrop-blur-md rounded-[2.5rem] border border-slate-700/50 p-6 md:p-10 overflow-hidden"
            >
              <div className="grid lg:grid-cols-[320px_1fr] gap-10">
                {/* Visual Preview */}
                <div className="space-y-6">
                  <div className="relative aspect-[9/16] rounded-3xl overflow-hidden border border-slate-700/50 shadow-2xl bg-slate-900 group">
                    {videoData.play ? (
                      <div className="relative w-full h-full">
                        <video 
                          key={`${videoData.play}-${proxyFailed}`}
                          src={proxyFailed ? videoData.play : `/api/proxy?url=${encodeURIComponent(videoData.play)}`} 
                          controls 
                          poster={videoData.cover}
                          className="w-full h-full object-cover"
                          playsInline
                          crossOrigin={proxyFailed ? undefined : "anonymous"}
                          preload="metadata"
                          onLoadedMetadata={() => setProxyFailed(false)}
                          onError={() => {
                            console.error("Video playback failed for", videoData.play);
                            if (!proxyFailed) {
                              setProxyFailed(true);
                            }
                          }}
                        />
                        {proxyFailed && (
                          <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-slate-950/60 backdrop-blur-sm">
                            <div className="text-center space-y-4">
                              <div className="mx-auto w-12 h-12 rounded-full bg-amber-500/20 flex items-center justify-center text-amber-500">
                                <AlertCircle size={24} />
                              </div>
                              <div className="space-y-1">
                                <p className="text-sm font-bold text-white">Xem trước không khả dụng</p>
                                <p className="text-[10px] text-slate-300">Link video này bị chặn xem trực tiếp. Vui lòng bấm "Tải Video" bên dưới để lưu về máy.</p>
                              </div>
                              <button 
                                onClick={() => setProxyFailed(false)}
                                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-white border border-slate-700 hover:bg-slate-750 transition-colors"
                              >
                                Thử lại Proxy
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <img 
                        src={videoData.cover} 
                        alt="Cover" 
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute top-4 left-4 z-20">
                      <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/60 backdrop-blur-md border border-white/10 text-[10px] font-bold text-white uppercase tracking-widest">
                        Preview
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3 p-4 rounded-2xl bg-slate-900/40 border border-slate-700/30">
                    <img src={videoData.author.avatar} alt="Author" className="w-10 h-10 rounded-full border-2 border-cyan-500/30" />
                    <div className="overflow-hidden">
                      <p className="font-bold text-white truncate text-sm">{videoData.author.nickname}</p>
                      <p className="text-cyan-400 text-xs truncate">@{videoData.author.unique_id}</p>
                    </div>
                  </div>
                </div>

                {/* Download Controls */}
                <div className="flex flex-col gap-8 py-2">
                  <div className="space-y-4">
                    <h2 className="text-2xl md:text-3xl font-black text-white leading-tight">
                      {videoData.title || "Đã sẵn sàng tải xuống!"}
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      <span className="px-3 py-1 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 text-[10px] font-bold uppercase tracking-widest">Video Gốc</span>
                      <span className="px-3 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[10px] font-bold uppercase tracking-widest">Đã xóa Logo</span>
                      {videoData.hdplay && <span className="px-3 py-1 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400 text-[10px] font-bold uppercase tracking-widest">Chất lượng HD</span>}
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="grid sm:grid-cols-2 gap-4">
                      {/* Video Downloads */}
                      <button
                        onClick={() => downloadFile(videoData.play, `SnapTik_Video_${videoData.id}.mp4`)}
                        className="flex flex-col items-center justify-center gap-1 p-5 rounded-2xl bg-white text-slate-950 font-black hover:bg-cyan-50 transition-all hover:translate-y-[-2px] shadow-lg shadow-white/5"
                      >
                        <div className="flex items-center gap-2">
                          <Video size={20} />
                          <span>TẢI VIDEO (NO LOGO)</span>
                        </div>
                        <span className="text-[10px] opacity-60 font-medium tracking-normal">Dung lượng mặc định</span>
                      </button>
                      
                      {videoData.hdplay && (
                        <button
                          onClick={() => downloadFile(videoData.hdplay!, `SnapTik_Video_HD_${videoData.id}.mp4`)}
                          className="flex flex-col items-center justify-center gap-1 p-5 rounded-2xl bg-cyan-500 text-slate-950 font-black hover:bg-cyan-400 transition-all hover:translate-y-[-2px] shadow-lg shadow-cyan-500/20"
                        >
                          <div className="flex items-center gap-2">
                            <CheckCircle2 size={20} />
                            <span>TẢI VIDEO HD (4K)</span>
                          </div>
                          <span className="text-[10px] text-slate-900/60 font-medium tracking-normal">Chất lượng cao nhất</span>
                        </button>
                      )}

                      {/* Music Download */}
                      <button
                        onClick={() => downloadFile(videoData.music, `SnapTik_Music_${videoData.id}.mp3`)}
                        className="flex flex-col items-center justify-center gap-1 p-5 rounded-2xl bg-slate-800 text-white font-black hover:bg-slate-700 border border-slate-700 transition-all hover:translate-y-[-2px] sm:col-span-2"
                      >
                        <div className="flex items-center gap-2">
                          <Music size={20} />
                          <span>TẢI NHẠC NỀN (MP3)</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium tracking-normal">Lưu file âm thanh chất lượng 320kbps</span>
                      </button>
                    </div>

                    {/* Image Slides (if available) */}
                    {videoData.images && videoData.images.length > 0 && (
                      <div className="pt-6 border-t border-slate-700/50">
                        <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Danh sách ảnh Slide ({videoData.images.length})</p>
                        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
                          {videoData.images.map((img, idx) => (
                            <button
                              key={idx}
                              onClick={() => downloadFile(img, `SnapTik_Image_${videoData.id}_${idx + 1}.jpg`)}
                              className="relative aspect-square rounded-xl overflow-hidden border border-slate-700 hover:border-cyan-500 transition-colors group"
                            >
                              <img src={img} alt={`Slide ${idx + 1}`} className="w-full h-full object-cover" />
                              <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                <Download size={16} className="text-white" />
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Feature Stats */}
                  <div className="grid grid-cols-3 gap-6 pt-6 mt-auto">
                    <div className="text-center">
                      <p className="text-[10px] text-slate-500 uppercase font-black tracking-tighter mb-1">Chất lượng</p>
                      <p className="text-sm text-cyan-400 font-bold">1080p / 4K</p>
                    </div>
                    <div className="text-center border-x border-slate-700 px-4">
                      <p className="text-[10px] text-slate-500 uppercase font-black tracking-tighter mb-1">Watermark</p>
                      <p className="text-sm text-green-400 font-bold">Đã loại bỏ</p>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] text-slate-500 uppercase font-black tracking-tighter mb-1">Tốc độ</p>
                      <p className="text-sm text-purple-400 font-bold">~250ms</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Feature Grid */}
        <section className="mt-24 grid md:grid-cols-3 gap-8">
          <div className="bg-slate-800/30 p-8 rounded-3xl border border-slate-700/30">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 flex items-center justify-center text-cyan-400 mb-6">
              <Video size={24} />
            </div>
            <h3 className="text-xl font-bold text-white mb-3 text-left">Đa nền tảng</h3>
            <p className="text-slate-400 text-sm text-left">Hỗ trợ tải video chất lượng cao từ TikTok, YouTube, Facebook, Douyin và nhiều nền tảng khác.</p>
          </div>
          <div className="bg-slate-800/30 p-8 rounded-3xl border border-slate-700/30">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 flex items-center justify-center text-purple-400 mb-6">
              <Download size={24} />
            </div>
            <h3 className="text-xl font-bold text-white mb-3 text-left">Không hình mờ</h3>
            <p className="text-slate-400 text-sm text-left">Công nghệ bóc tách thông minh giúp loại bỏ hoàn toàn Logo và ID người dùng dính trên video.</p>
          </div>
          <div className="bg-slate-800/30 p-8 rounded-3xl border border-slate-700/30">
            <div className="w-12 h-12 rounded-2xl bg-orange-500/20 flex items-center justify-center text-orange-400 mb-6">
              <Music size={24} />
            </div>
            <h3 className="text-xl font-bold text-white mb-3 text-left">Tải Ảnh & MP3</h3>
            <p className="text-slate-400 text-sm text-left">Dễ dàng tải về bộ sưu tập ảnh slide và trích xuất nhạc phim định dạng MP3 cực nhanh.</p>
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer className="relative z-10 py-16 text-center border-t border-slate-800/50 mt-24 bg-slate-900/40 backdrop-blur-lg">
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8 mb-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-slate-950 font-black italic shadow-lg shadow-cyan-500/30">C</div>
              <span className="font-black text-xl text-white tracking-tight uppercase">Chồn Chồn Iu Thúi Thúi Lắm</span>
            </div>
            <div className="flex flex-wrap justify-center gap-8 text-sm font-bold uppercase tracking-widest text-slate-500">
              <a href="#" className="hover:text-cyan-400 transition-colors">Tải Ảnh</a>
              <a href="#" className="hover:text-cyan-400 transition-colors">Tải Nhạc</a>
              <a href="#" className="hover:text-cyan-400 transition-colors">Hướng dẫn</a>
              <a href="#" className="hover:text-cyan-400 transition-colors">Quyền riêng tư</a>
            </div>
          </div>
          <div className="text-slate-600 text-xs font-medium space-y-2">
            <p>© 2026 Chồn Chồn Iu Thúi Thúi Lắm. Developed for speed and quality.</p>
            <p>Ứng dụng này không thuộc sở hữu của TikTok hay ByteDance.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
