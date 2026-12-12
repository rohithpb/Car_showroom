import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowLeft,
  Flame,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { FirebaseConfigModal } from '../../components/FirebaseConfigModal';
import brandLogo from '../../../images/home page/Need for Speed Garage Logo.png';

export function AdminLoginPage() {
  const { login, isFirebaseConfigured, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [firebaseModalOpen, setFirebaseModalOpen] = useState(false);

  const from = location.state?.from?.pathname || '/admin';

  React.useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      addToast('Admin clearance granted. Welcome back.', 'success');
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#050608] text-white flex flex-col justify-center items-center px-4 py-12 overflow-hidden">
      {/* Ambient Neon Glows */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        <div className="w-[620px] h-[420px] rounded-full bg-gradient-to-tr from-[#ff1379]/15 via-[#00e5ff]/10 to-transparent blur-[130px]" />
      </div>

      {/* Top Return Link */}
      <div className="relative z-10 w-full max-w-md mb-6 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-display font-bold italic uppercase tracking-[0.2em] text-gray-400 hover:text-[#00e5ff] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Showroom</span>
        </Link>

        <button
          type="button"
          onClick={() => setFirebaseModalOpen(true)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-mono uppercase tracking-wider border cursor-pointer transition-colors ${
            isFirebaseConfigured
              ? 'bg-[#22c55e]/10 border-[#22c55e]/30 text-[#4ade80]'
              : 'bg-[#ff8000]/10 border-[#ff8000]/30 text-[#ffb347] hover:border-[#ff8000]'
          }`}
        >
          <Flame className="w-3 h-3" />
          <span>{isFirebaseConfigured ? 'Firebase: Connected' : 'Local Mode • Connect Firebase'}</span>
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md nfs-card rounded-xl p-7 sm:p-8 shadow-[0_25px_70px_rgba(0,0,0,0.9)]"
      >
        {/* Header Logo */}
        <div className="flex flex-col items-center text-center mb-6 pb-6 border-b border-white/10">
          <img
            src={brandLogo}
            alt="Need for Speed Garage"
            className="h-12 w-auto object-contain mb-4 filter drop-shadow-[0_0_12px_rgba(255,19,121,0.55)]"
          />
          <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#ff1379]/10 border border-[#ff1379]/30 mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-[#ff1379]" />
            <span className="text-[10px] font-display font-bold uppercase tracking-[0.25em] text-[#ff3b91]">
              RESTRICTED GARAGE ACCESS
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-black italic uppercase tracking-wider text-white">
            ADMIN COMMAND PORTAL
          </h1>
          <p className="mt-1 text-xs font-body text-gray-400">
            Authenticate to manage fleet inventory, pricing, media, and VIP inquiries.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-display font-bold uppercase tracking-[0.2em] text-gray-400 mb-1.5">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@gmail.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white placeholder-gray-600 focus:border-[#ff1379] focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-display font-bold uppercase tracking-[0.2em] text-gray-400 mb-1.5">
              Access Passcode
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPass ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white placeholder-gray-600 focus:border-[#ff1379] focus:outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-200 cursor-pointer"
                aria-label={showPass ? 'Hide password' : 'Show password'}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-[#ff2800]/10 border border-[#ff2800]/30 flex items-start gap-2 text-xs font-mono text-[#ff6b52]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-lg bg-gradient-to-r from-[#ff1379] to-[#ff2a85] hover:shadow-[0_0_25px_rgba(255,19,121,0.55)] text-white font-display font-black italic uppercase tracking-[0.25em] text-sm transition-all cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'AUTHENTICATING...' : 'ENTER GARAGE COMMAND'}
          </button>
        </form>
      </motion.div>

      <FirebaseConfigModal
        isOpen={firebaseModalOpen}
        onClose={() => setFirebaseModalOpen(false)}
      />
    </div>
  );
}
