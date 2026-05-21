import React, { useEffect, useState } from 'react';
import { usePwa } from '../context/PwaContext';
import MediaViewer from './MediaViewer';

export default function ContentCatalog() {
  const { module9Content, fetchModule9Content } = usePwa();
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
    <div className="flex flex-col h-full bg-slate-950 text-white p-6 overflow-y-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Training Catalog</h1>
        <p className="text-slate-400 mt-1">Select a module to begin your training</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center py-12">
          <svg className="animate-spin h-8 w-8 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
      ) : error ? (
        <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-4 rounded-lg text-center">
          {error}
        </div>
      ) : module9Content.length === 0 ? (
        <div className="text-center text-slate-500 py-12">
          No training modules available at this time.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {module9Content.map((item) => {
            const isLocked = item.is_locked;
            
            return (
              <div 
                key={item.id}
                onClick={() => !isLocked && setSelectedMedia(item)}
                className={`relative rounded-xl p-5 border transition-colors ${
                  isLocked 
                    ? 'border-slate-800 bg-slate-900/50 cursor-not-allowed' 
                    : 'border-slate-700 bg-slate-800 cursor-pointer active:scale-[0.98]'
                }`}
              >
                {/* Backdrop Blur Overlay for Locked Items */}
                {isLocked && (
                  <div 
                    className="absolute inset-0 z-10 rounded-xl"
                    style={{ backdropFilter: 'blur(4px)' }}
                  >
                    <div className="w-full h-full flex items-center justify-center bg-black/20">
                      <div className="bg-slate-900/90 rounded-full px-4 py-2 flex items-center gap-2 border border-slate-700 shadow-xl">
                        <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                        <span className="text-sm font-semibold text-slate-300">Locked</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-lg bg-slate-700 flex items-center justify-center flex-shrink-0">
                    <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg text-slate-100">{item.title}</h3>
                    <p className="text-sm text-slate-400 mt-1 line-clamp-2">
                      {item.description || 'No description available.'}
                    </p>
                    
                    <div className="flex items-center gap-3 mt-3">
                      <span className="text-xs font-medium px-2 py-1 bg-slate-700 rounded text-slate-300">
                        {item.file_type?.toUpperCase() || 'VIDEO'}
                      </span>
                      {item.is_watermarked && (
                        <span className="text-xs font-medium px-2 py-1 bg-blue-900/50 text-blue-400 rounded border border-blue-800">
                          Watermarked
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
