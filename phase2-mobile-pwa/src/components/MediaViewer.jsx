import React, { useEffect, useState } from 'react';
import { usePwa } from '../context/PwaContext';
import { ChevronLeft, ShieldCheck, CheckCircle2 } from 'lucide-react';

export default function MediaViewer({ item, onBack }) {
  const { activeUser, updateWatchProgress } = usePwa();
  const [hasEnded, setHasEnded] = useState(false);

  const handleVideoEnded = async () => {
    if (hasEnded) return; // Prevent multiple calls
    setHasEnded(true);
    try {
      await updateWatchProgress(item.id, 100);
      console.log('Progress updated to 100%');
    } catch (err) {
      console.error('Failed to update progress on completion', err);
    }
  };

  return (
    <div className="max-w-md mx-auto min-h-screen relative shadow-2xl bg-[#030712] text-white flex flex-col overflow-hidden">
      
      {/* Secure Status Badge & Nav */}
      <div className="absolute top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/80 to-transparent pt-6 pb-12 px-6 flex justify-between items-center pointer-events-auto">
        <button 
          onClick={onBack} 
          className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition-all shadow-lg"
        >
          <ChevronLeft className="w-5 h-5 ml-[-2px]" />
        </button>

        <div className="flex items-center gap-2 bg-black/40 backdrop-blur-xl border border-white/10 rounded-full px-3 py-1.5 shadow-2xl">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]"></div>
          <span className="text-[10px] font-bold text-white/90 uppercase tracking-widest flex items-center gap-1.5">
            <ShieldCheck className="w-3 h-3 text-emerald-400" />
            Secure Stream
          </span>
        </div>
      </div>

      {/* Cinematic Viewer Area */}
      <div className="flex-1 relative flex flex-col justify-center bg-[#030712]">
        
        {/* Glow Effects */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-blue-600/10 blur-[100px] pointer-events-none rounded-full"></div>

        {item.file_type === 'video' || item.file_type?.toLowerCase() === 'video' ? (
          <div className="relative w-full aspect-video flex items-center justify-center z-10 shadow-2xl bg-black">
            <video 
              src={item.signed_url || (item.file_url && `http://localhost:8000/${item.file_url}`)} 
              controls 
              className="w-full h-full object-cover"
              onEnded={handleVideoEnded}
              autoPlay
              controlsList="nodownload"
            />
            {/* Strict Module 9 Watermark */}
            {item.is_watermarked && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden mix-blend-overlay">
                <p className="text-white/20 text-3xl font-black whitespace-nowrap tracking-widest uppercase rotate-[-30deg] drop-shadow-md select-none">
                  [CONFIDENTIAL • {activeUser?.name || activeUser?.username || 'UNKNOWN'}]
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="p-8 text-center text-slate-400 z-10 flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10 mb-4">
               <ShieldCheck className="w-8 h-8 opacity-50" />
            </div>
            <p className="text-xs uppercase tracking-widest font-bold">Unsupported Format</p>
            <p className="text-[10px] mt-2">Non-video formats ({item.file_type}) require external viewer.</p>
          </div>
        )}

        {/* Video Metadata */}
        <div className="absolute bottom-0 left-0 right-0 z-40 bg-gradient-to-t from-black via-black/80 to-transparent pt-16 pb-8 px-6 pointer-events-none">
          <h2 className="text-xl font-bold tracking-tight text-white mb-2 leading-tight">{item.title}</h2>
          <div className="flex items-center gap-3">
             <span className="text-[10px] bg-blue-600/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded uppercase font-bold tracking-widest">
               {item.file_type?.toUpperCase() || 'MP4'}
             </span>
             <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">
               {hasEnded ? 'Completed' : 'In Progress'}
             </span>
          </div>
        </div>
      </div>

      {/* Completion Toast */}
      {hasEnded && (
        <div className="absolute bottom-6 left-6 right-6 z-50 bg-emerald-500/10 backdrop-blur-xl border border-emerald-500/30 rounded-2xl p-4 flex items-center gap-3 shadow-[0_10px_30px_-10px_rgba(16,185,129,0.3)] animate-in slide-in-from-bottom-5">
          <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 flex-shrink-0">
             <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-emerald-400 tracking-tight">Module Completed</h4>
            <p className="text-[10px] text-emerald-400/70 font-medium uppercase tracking-widest">Training log automatically updated</p>
          </div>
        </div>
      )}
    </div>
  );
}
