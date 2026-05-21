import React, { useState } from 'react';
import { usePwa } from '../context/PwaContext';

export default function TrainerDashboard() {
  const { traineeProgress, attestPhysicalTraining } = usePwa();
  const [attesting, setAttesting] = useState({});

  const handleSignOff = async (traineeId, assetId) => {
    const key = `${traineeId}-${assetId}`;
    setAttesting((prev) => ({ ...prev, [key]: true }));
    try {
      await attestPhysicalTraining(traineeId, assetId);
      // Depending on your backend, you might want to fetch progress again or mark it locally
      alert('Training signed off successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to sign off training.');
    } finally {
      setAttesting((prev) => ({ ...prev, [key]: false }));
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-6 overflow-y-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Trainer Dashboard</h1>
        <p className="text-slate-400 mt-1">Review trainee progress and attest physical training</p>
      </div>

      {(!traineeProgress || traineeProgress.length === 0) ? (
        <div className="text-center text-slate-500 py-12">
          No trainee progress data available.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {traineeProgress.map((record, index) => {
            const progress = Number(record.progress) || 0;
            const isComplete = progress >= 100;
            // Generate a safe unique key if one isn't provided
            const key = record.id || `${record.traineeId}-${record.assetId}-${index}`;
            const isAttesting = attesting[`${record.traineeId}-${record.assetId}`];

            return (
              <div key={key} className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-semibold text-lg text-slate-100">
                      {record.traineeName || `Trainee #${record.traineeId || 'Unknown'}`}
                    </h3>
                    <p className="text-sm text-slate-400 mt-0.5">
                      {record.assetTitle || `Asset #${record.assetId || 'Unknown'}`}
                    </p>
                  </div>
                  <span className="text-xs font-bold px-2 py-1 bg-slate-800 rounded text-blue-400">
                    {progress}%
                  </span>
                </div>

                {/* Progress Bar Container */}
                <div className="w-full bg-slate-800 rounded-full h-2.5 mb-5 overflow-hidden">
                  <div
                    className={`h-2.5 rounded-full ${isComplete ? 'bg-green-500' : 'bg-blue-500'}`}
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>

                {/* Action Area */}
                <div className="pt-2 border-t border-slate-800 flex justify-end">
                  <button
                    onClick={() => handleSignOff(record.traineeId, record.assetId)}
                    disabled={!isComplete || isAttesting}
                    className={`px-4 py-2 rounded-lg font-semibold text-sm transition-colors flex items-center justify-center min-w-[120px] ${
                      isComplete
                        ? 'bg-green-600 hover:bg-green-700 text-white shadow-md shadow-green-900/20 active:bg-green-800'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {isAttesting ? (
                      <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                    ) : (
                      'Sign Off'
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
