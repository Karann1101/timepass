import React, { useEffect, useState } from 'react';
import { usePwa } from '../context/PwaContext';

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
    <div className="flex flex-col h-full bg-slate-950 text-white relative">
      <div className="flex items-center p-4 border-b border-slate-800">
        <button onClick={onBack} className="text-blue-500 font-medium mr-4 flex items-center">
          <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>
        <h2 className="text-lg font-bold truncate">{item.title}</h2>
      </div>

      <div className="flex-1 relative flex items-center justify-center bg-black overflow-hidden">
        {item.file_type === 'video' || item.file_type?.toLowerCase() === 'video' ? (
          <div className="relative w-full h-full flex items-center justify-center">
            <video 
              src={`http://localhost:8000/${item.file_url}`} 
              controls 
              className="w-full max-h-full object-contain"
              onEnded={handleVideoEnded}
              autoPlay
            />
            {item.is_watermarked && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden opacity-30 mix-blend-overlay rotate-[-30deg]">
                <p className="text-white text-3xl font-bold whitespace-nowrap tracking-widest uppercase">
                  [CONFIDENTIAL - USER: {activeUser?.name || activeUser?.username || 'UNKNOWN'}]
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="p-6 text-center text-slate-400">
            <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p>Non-video formats like {item.file_type} are handled externally or require a different viewer.</p>
          </div>
        )}
      </div>

      {hasEnded && (
        <div className="p-4 bg-green-900/30 border-t border-green-800 text-center text-green-400 font-medium">
          Module Completed
        </div>
      )}
    </div>
  );
}
