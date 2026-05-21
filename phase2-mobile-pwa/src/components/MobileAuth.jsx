import React, { useState } from 'react';
import { usePwa } from '../context/PwaContext';
import { Eye, EyeOff } from 'lucide-react';

export default function MobileAuth() {
  const { loginUser, registerUser } = usePwa();
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState('TRAINEE');
  
  // Form State
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      if (isLogin) {
        await loginUser({ employee_id: employeeId, password });
      } else {
        await registerUser({
          employee_id: employeeId,
          full_name: fullName,
          mobile_number: mobileNumber,
          password: password,
          role: role,
        });
        setSuccess("Account created! You can now log in.");
        setTimeout(() => setIsLogin(true), 2000);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto min-h-screen relative shadow-2xl bg-[#0a0f1c] text-white overflow-hidden flex flex-col">
      {/* High-end radial gradient background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-900/20 via-[#0a0f1c] to-[#0a0f1c] pointer-events-none"></div>

      <div className="flex-1 flex flex-col justify-center px-8 relative z-10">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-black tracking-tight mb-2">
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </h1>
          <p className="text-sm text-slate-400 font-medium">
            {isLogin ? 'Secure access to your training modules' : 'Join the secure learning platform'}
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 backdrop-blur-md border border-red-500/20 text-red-400 text-sm rounded-xl p-4 mb-6 text-center">
            {error}
          </div>
        )}
        
        {success && (
          <div className="bg-emerald-500/10 backdrop-blur-md border border-emerald-500/20 text-emerald-400 text-sm rounded-xl p-4 mb-6 text-center">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          
          {/* Pill Selector for Role (Only on Signup) */}
          {!isLogin && (
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-1 rounded-2xl flex relative mb-2">
              <button
                type="button"
                onClick={() => setRole('TRAINEE')}
                className={`flex-1 py-3 text-sm font-bold tracking-widest rounded-xl transition-all duration-300 z-10 ${role === 'TRAINEE' ? 'text-white' : 'text-slate-500'}`}
              >
                TRAINEE
              </button>
              <button
                type="button"
                onClick={() => setRole('TRAINER')}
                className={`flex-1 py-3 text-sm font-bold tracking-widest rounded-xl transition-all duration-300 z-10 ${role === 'TRAINER' ? 'text-white' : 'text-slate-500'}`}
              >
                TRAINER
              </button>
              {/* Sliding Pill Indicator */}
              <div 
                className={`absolute top-1 bottom-1 w-[calc(50%-4px)] bg-blue-600 rounded-xl transition-all duration-300 shadow-[0_0_15px_rgba(37,99,235,0.5)] ${role === 'TRAINEE' ? 'left-1' : 'left-[calc(50%+2px)]'}`}
              ></div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">Employee ID</label>
            <input
              type="text"
              required
              className="w-full bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl px-5 py-4 text-white text-lg focus:outline-none focus:border-blue-500 focus:bg-white/10 transition-all placeholder:text-slate-600"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              placeholder="EMP-XXXX"
            />
          </div>

          {!isLogin && (
            <>
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">Full Name</label>
                <input
                  type="text"
                  required
                  className="w-full bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl px-5 py-4 text-white text-lg focus:outline-none focus:border-blue-500 focus:bg-white/10 transition-all placeholder:text-slate-600"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="John Doe"
                />
              </div>
              
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">Mobile Number</label>
                <input
                  type="tel"
                  required
                  className="w-full bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl px-5 py-4 text-white text-lg focus:outline-none focus:border-blue-500 focus:bg-white/10 transition-all placeholder:text-slate-600"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="555-0199"
                />
              </div>
            </>
          )}

          <div className="flex flex-col gap-1.5 relative">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                className="w-full bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl pl-5 pr-12 py-4 text-white text-lg focus:outline-none focus:border-blue-500 focus:bg-white/10 transition-all placeholder:text-slate-600"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-500 hover:text-white transition-colors"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || !!success}
            className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold tracking-widest uppercase text-sm py-5 rounded-2xl transition-all shadow-[0_10px_20px_-10px_rgba(37,99,235,0.5)] mt-4 disabled:opacity-50 flex justify-center items-center"
          >
            {isLoading ? (
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              isLogin ? 'Authenticate' : 'Secure Registration'
            )}
          </button>
        </form>

        <button 
          onClick={() => { setIsLogin(!isLogin); setError(null); setSuccess(null); }} 
          className="mt-8 text-sm font-medium text-slate-400 hover:text-white transition-colors"
        >
          {isLogin ? "Don't have an account? Sign Up" : "Already registered? Sign In"}
        </button>
      </div>
    </div>
  );
}
