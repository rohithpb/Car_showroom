import React, { useState } from 'react';
import { X, Flame, CheckCircle2, AlertCircle, Copy } from 'lucide-react';
import {
  firebaseConfig,
  isFirebaseConfigured,
  saveRuntimeFirebaseConfig,
  clearRuntimeFirebaseConfig,
} from '../lib/firebase';

export function FirebaseConfigModal({ isOpen, onClose, onSeedFirestore, isFirebaseAuthUser }) {
  const [rawJson, setRawJson] = useState('');
  const [apiKey, setApiKey] = useState(firebaseConfig.apiKey || '');
  const [authDomain, setAuthDomain] = useState(
    firebaseConfig.authDomain || 'carshowroom-c5e42.firebaseapp.com'
  );
  const [projectId, setProjectId] = useState(firebaseConfig.projectId || 'carshowroom-c5e42');
  const [storageBucket, setStorageBucket] = useState(
    firebaseConfig.storageBucket || 'carshowroom-c5e42.firebasestorage.app'
  );
  const [messagingSenderId, setMessagingSenderId] = useState(
    firebaseConfig.messagingSenderId || ''
  );
  const [appId, setAppId] = useState(firebaseConfig.appId || '');
  const [error, setError] = useState('');
  const [seeding, setSeeding] = useState(false);

  if (!isOpen) return null;

  const parseSnippet = () => {
    setError('');
    try {
      const extract = (key) => {
        const match = rawJson.match(new RegExp(`${key}\\s*[:=]\\s*["'\`]([^"'\`]+)["'\`]`));
        return match ? match[1].trim() : '';
      };
      const parsed = {
        apiKey: extract('apiKey'),
        authDomain: extract('authDomain'),
        projectId: extract('projectId'),
        storageBucket: extract('storageBucket'),
        messagingSenderId: extract('messagingSenderId'),
        appId: extract('appId'),
      };
      if (!parsed.apiKey || !parsed.appId) {
        throw new Error('Could not detect apiKey and appId from the snippet.');
      }
      setApiKey(parsed.apiKey);
      if (parsed.authDomain) setAuthDomain(parsed.authDomain);
      if (parsed.projectId) setProjectId(parsed.projectId);
      if (parsed.storageBucket) setStorageBucket(parsed.storageBucket);
      if (parsed.messagingSenderId) setMessagingSenderId(parsed.messagingSenderId);
      setAppId(parsed.appId);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!apiKey.trim() || !appId.trim() || !projectId.trim()) {
      setError('API Key, Project ID, and App ID are required.');
      return;
    }
    saveRuntimeFirebaseConfig({
      apiKey: apiKey.trim(),
      authDomain: authDomain.trim(),
      projectId: projectId.trim(),
      storageBucket: storageBucket.trim(),
      messagingSenderId: messagingSenderId.trim(),
      appId: appId.trim(),
    });
    window.location.reload();
  };

  const handleReset = () => {
    clearRuntimeFirebaseConfig();
    window.location.reload();
  };

  const handleSeed = async () => {
    if (!onSeedFirestore) return;
    setSeeding(true);
    setError('');
    try {
      await onSeedFirestore();
    } catch (err) {
      setError(err.message);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-xl bg-[#0a0d14] border border-white/15 shadow-[0_25px_70px_rgba(0,0,0,0.9)] overflow-hidden my-8"
      >
        <div className="px-6 py-4 bg-[#0e121c] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Flame className="w-5 h-5 text-[#ff8000]" />
            <div>
              <h3 className="text-base font-display font-bold italic uppercase tracking-wider text-white">
                Firebase Project Connection
              </h3>
              <p className="text-[11px] font-mono text-gray-400">
                PROJECT ID: <span className="text-[#00e5ff]">{projectId}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white rounded border border-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4">
          <div
            className={`p-3 rounded-lg border flex items-center justify-between gap-3 text-xs font-mono ${
              isFirebaseConfigured
                ? 'bg-[#22c55e]/10 border-[#22c55e]/30 text-[#4ade80]'
                : 'bg-[#ff8000]/10 border-[#ff8000]/30 text-[#ffb347]'
            }`}
          >
            <span className="flex items-center gap-2">
              {isFirebaseConfigured ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              {isFirebaseConfigured
                ? 'Firebase Web SDK is active (Auth, Firestore & Storage enabled).'
                : 'Running in Local Persistence Mode until Firebase Web App keys are added.'}
            </span>
            {isFirebaseConfigured && onSeedFirestore && (
              <button
                type="button"
                onClick={handleSeed}
                disabled={seeding}
                className="px-3 py-1.5 rounded bg-[#00e5ff] text-black font-display font-bold uppercase tracking-wider text-[11px] hover:bg-[#33ecff] transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              >
                {seeding ? 'Syncing...' : 'Sync All Cars to Firestore'}
              </button>
            )}
          </div>

          {isFirebaseConfigured && !isFirebaseAuthUser && (
            <div className="p-3 rounded-lg border border-[#00e5ff]/25 bg-[#00e5ff]/5 text-[11px] font-mono text-gray-300 space-y-1">
              <div className="text-[#00e5ff] font-bold uppercase">
                Cloud Sync Checklist for {projectId}
              </div>
              <p>
                New vehicles &amp; specs are currently saved in your browser database. To enable live cloud sync across devices, open Firebase Console &rarr; <strong>Build &rarr; Firestore Database</strong> (Create database) and <strong>Build &rarr; Authentication</strong> (Enable Email/Password &amp; add <code>admin@gmail.com</code>).
              </p>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1.5">
              Quick Paste `firebaseConfig` from Firebase Console (Optional)
            </label>
            <div className="flex gap-2">
              <textarea
                rows={3}
                value={rawJson}
                onChange={(e) => setRawJson(e.target.value)}
                placeholder={'const firebaseConfig = {\n  apiKey: "...",\n  projectId: "carshowroom-c5e42",\n  appId: "..."\n};'}
                className="flex-1 px-3 py-2 rounded bg-[#050608] border border-white/10 text-xs font-mono text-gray-200 focus:border-[#00e5ff] focus:outline-none"
              />
              <button
                type="button"
                onClick={parseSnippet}
                className="px-3 py-2 rounded bg-white/5 border border-white/15 hover:border-[#00e5ff] text-xs font-display font-bold uppercase tracking-wider text-gray-200 cursor-pointer self-start flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5 text-[#00e5ff]" />
                Parse
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                API Key *
              </label>
              <input
                type="text"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full px-3 py-2 rounded bg-[#050608] border border-white/10 text-xs font-mono text-white focus:border-[#ff1379] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                Project ID *
              </label>
              <input
                type="text"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 rounded bg-[#050608] border border-white/10 text-xs font-mono text-white focus:border-[#ff1379] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                Auth Domain
              </label>
              <input
                type="text"
                value={authDomain}
                onChange={(e) => setAuthDomain(e.target.value)}
                className="w-full px-3 py-2 rounded bg-[#050608] border border-white/10 text-xs font-mono text-white focus:border-[#ff1379] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                Storage Bucket
              </label>
              <input
                type="text"
                value={storageBucket}
                onChange={(e) => setStorageBucket(e.target.value)}
                className="w-full px-3 py-2 rounded bg-[#050608] border border-white/10 text-xs font-mono text-white focus:border-[#ff1379] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                Messaging Sender ID
              </label>
              <input
                type="text"
                value={messagingSenderId}
                onChange={(e) => setMessagingSenderId(e.target.value)}
                className="w-full px-3 py-2 rounded bg-[#050608] border border-white/10 text-xs font-mono text-white focus:border-[#ff1379] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                App ID *
              </label>
              <input
                type="text"
                value={appId}
                onChange={(e) => setAppId(e.target.value)}
                placeholder="1:123456:web:..."
                className="w-full px-3 py-2 rounded bg-[#050608] border border-white/10 text-xs font-mono text-white focus:border-[#ff1379] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs font-mono text-[#ff2800] bg-[#ff2800]/10 border border-[#ff2800]/30 px-3 py-2 rounded">
              {error}
            </p>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/10">
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-2 rounded border border-white/10 text-xs font-display font-bold uppercase tracking-wider text-gray-400 hover:text-white cursor-pointer"
            >
              Reset Runtime Config
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded border border-white/10 text-xs font-display font-bold uppercase tracking-wider text-gray-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded bg-[#ff1379] hover:bg-[#ff2a85] text-white text-xs font-display font-bold italic uppercase tracking-widest shadow-[0_0_20px_rgba(255,19,121,0.45)] cursor-pointer"
              >
                Save & Connect Firebase
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
