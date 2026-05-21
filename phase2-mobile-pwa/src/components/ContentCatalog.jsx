import React, { useEffect, useState } from 'react';
import { usePwa } from '../context/PwaContext';
import MediaViewer from './MediaViewer';
import { Lock, PlayCircle, BookOpen, User } from 'lucide-react';

export default function ContentCatalog() {
  const { activeUser, module9Content, fetchModule9Content, logoutUser } = usePwa();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedMedia, setSelectedMedia] = useState(null);

  useEffect(() => {
    async function loadData() {
      try {
        await fetchModule9Content();
      } catch (err) {
        setError('Failed to load training modules. Please pull to refresh.');
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [fetchModule9Content]);

  if (selectedMedia) {
    return <MediaViewer item={selectedMedia} onBack={() => setSelectedMedia(null)} />;
  }

  return (
    <div className="max-w-md mx-auto min-h-screen relative shadow-2xl bg-[#0a0f1c] text-white flex flex-col pb-8">
      {/* Sticky Glass Header */}
      <div className="sticky top-0 z-40 bg-[#0a0f1c]/80 backdrop-blur-xl border-b border-white/5 px-6 py-5 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center shadow-lg shadow-blue-900/50 border border-white/10">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Training Hub</h1>
            <p className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest">{activeUser?.role || 'Trainee'}</p>
          </div>
        </div>
        <button onClick={logoutUser} className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all">
          <User className="w-4 h-4" />
        </button>
      </div>

      <div className="p-6 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Available Modules</h2>
          <span className="text-[10px] bg-white/5 border border-white/10 px-2.5 py-1 rounded text-slate-400">{module9Content.length} Assets</span>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-blue-500">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mb-4"></div>
            <p className="text-sm font-medium tracking-widest uppercase text-blue-500/70">Syncing Library</p>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 backdrop-blur-md border border-red-500/20 text-red-400 text-sm rounded-xl p-4 text-center">
            {error}
          </div>
        ) : module9Content.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500">
            <BookOpen className="w-12 h-12 mb-4 opacity-50" />
            <p className="text-sm tracking-widest uppercase">Library is empty.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {module9Content.map((item) => {
              const isLocked = item.is_locked;
              
              return (
                <div 
                  key={item.id}
                  className="bg-gradient-to-br from-[#121829] to-[#0a0f1c] border border-white/5 rounded-3xl p-5 flex flex-col gap-5 shadow-xl relative overflow-hidden group hover:border-white/10 transition-all"
                >
                  {/* Backdrop Blur Overlay for Locked Items */}
                  {isLocked && (
                    <div className="absolute inset-0 z-20 backdrop-blur-xl bg-[#0a0f1c]/60 flex items-center justify-center">
                      <div className="bg-white/5 rounded-full p-6 border border-white/10 shadow-2xl flex flex-col items-center gap-2">
                        <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center mb-1">
                          <Lock className="w-6 h-6 text-white/70" />
                        </div>
                        <span className="text-[10px] font-bold text-white/70 uppercase tracking-widest">Locked Module</span>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-between items-start relative z-10">
                    <div className="flex gap-4 items-start">
                      <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 flex-shrink-0">
                        <PlayCircle className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-white/90 leading-tight tracking-tight mb-1">{item.title}</h3>
                        <p className="text-xs text-slate-400 line-clamp-2">
                          {item.description || 'Interactive digital training module.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="relative z-10 flex flex-wrap items-center gap-2">
                    <span className="bg-blue-500/10 text-blue-400 text-[9px] font-bold px-2 py-1 rounded-full border border-blue-500/20 tracking-wider">
                      {item.file_type?.toUpperCase() || 'MP4'}
                    </span>
                    <span className="bg-emerald-500/10 text-emerald-400 text-[9px] font-bold px-2 py-1 rounded-full border border-emerald-500/20 tracking-wider">
                      v1.0
                    </span>
                    {item.is_watermarked && (
                      <span className="bg-purple-500/10 text-purple-400 text-[9px] font-bold px-2 py-1 rounded-full border border-purple-500/20 tracking-wider">
                        CONFIDENTIAL
                      </span>
                    )}
                  </div>

                  {!isLocked && (
                    <button
                      onClick={() => setSelectedMedia(item)}
                      className="w-full bg-white/5 hover:bg-blue-600 border border-white/5 hover:border-blue-500 text-white font-bold tracking-widest uppercase text-xs py-4 rounded-xl transition-all flex items-center justify-center gap-2 mt-2 group-hover:shadow-[0_10px_20px_-10px_rgba(37,99,235,0.5)] relative z-10"
                    >
                      <PlayCircle className="w-4 h-4" />
                      Start Module
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
