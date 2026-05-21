import React from 'react';
import { usePwa } from '../context/PwaContext';

export default function TrainerDashboard() {
  const { activeUser, traineeProgress, attestPhysicalTraining, logoutUser } = usePwa();

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#0a0f1c] text-white flex flex-col relative pb-8">

      {/* Sticky Glass Header */}
      <div className="sticky top-0 z-40 bg-[#0a0f1c]/80 backdrop-blur-xl border-b border-white/5 px-6 py-5 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Supervisor Portal</h1>
          <p className="text-xs text-emerald-400 font-medium">Trainer • {activeUser.name}</p>
        </div>
        <button onClick={logoutUser} className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
        </button>
      </div>

      <div className="p-5 flex flex-col gap-5">
        <div className="flex items-center justify-between mb-2 mt-1">
          <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Active Clearance Roster</h2>
          <span className="text-[10px] bg-white/5 border border-white/10 px-2 py-0.5 rounded text-slate-400">{traineeProgress.length} Records</span>
        </div>

        {traineeProgress.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500">
            <svg className="w-12 h-12 mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path></svg>
            <p>Roster is currently empty.</p>
          </div>
        ) : (
          traineeProgress.map((record) => {
            const isVideoComplete = record.watch_percentage >= 100;
            const isFullyCleared = record.physical_verified;

            return (
              <div key={record.id} className="bg-gradient-to-br from-[#121829] to-[#0a0f1c] border border-white/5 rounded-2xl p-5 flex flex-col gap-5 shadow-lg relative overflow-hidden group hover:border-white/10 transition-all">

                {/* Status Indicator Glow */}
                {isFullyCleared && <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 blur-3xl pointer-events-none rounded-full"></div>}

                <div className="flex justify-between items-start relative z-10">
                  <div className="flex gap-3 items-center">
                    <div className="w-10 h-10 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 font-bold text-sm">
                      {record.trainee_id.slice(-2)}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white/90">{record.trainee_id}</h3>
                      <p className="text-[10px] text-slate-500 font-mono tracking-wider">ASSET: {record.asset_id}</p>
                    </div>
                  </div>
                  {isFullyCleared && (
                    <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-bold px-2.5 py-1 rounded-full border border-emerald-500/20 tracking-wider flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>
                      CLEARED
                    </span>
                  )}
                </div>

                {/* Sleek Progress Bar */}
                <div className="relative z-10">
                  <div className="flex justify-between text-[10px] mb-1.5 font-semibold uppercase tracking-wider">
                    <span className="text-slate-500">Digital Module</span>
                    <span className={isVideoComplete ? 'text-blue-400' : 'text-slate-400'}>{Math.floor(record.watch_percentage)}%</span>
                  </div>
                  <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-1.5 rounded-full transition-all duration-1000 ease-out ${isVideoComplete ? 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]' : 'bg-slate-600'}`}
                      style={{ width: `${Math.min(record.watch_percentage, 100)}%` }}
                    ></div>
                  </div>
                </div>

                {/* Smart Action Button */}
                <button
                  onClick={() => attestPhysicalTraining(record.trainee_id, record.asset_id)}
                  disabled={!isVideoComplete || isFullyCleared}
                  className={`w-full py-3.5 rounded-xl text-sm font-bold transition-all relative z-10 flex items-center justify-center gap-2 ${isFullyCleared
                      ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 cursor-not-allowed'
                      : !isVideoComplete
                        ? 'bg-white/5 text-slate-500 border border-white/5 cursor-not-allowed'
                        : 'bg-gradient-to-r from-emerald-500 to-emerald-400 text-white shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:-translate-y-0.5'
                    }`}
                >
                  {isFullyCleared ? 'Physical Verification Complete' : !isVideoComplete ? 'Awaiting Digital Completion' : 'Sign Off Physical Training'}
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}