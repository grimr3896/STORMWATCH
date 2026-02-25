import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Cloud, Sun, CloudRain, CloudSun, Wind, Droplets, Eye, 
  Sunrise, Sunset, Shield, Lock, Send, User as UserIcon, 
  MessageSquare, LogOut, ChevronRight, ChevronLeft, Copy, 
  Plus, Search, X, Check, CheckCheck
} from 'lucide-react';
import { User, Chat, Message, Screen, MessagingView } from './types';
import { storage } from './storage';

// --- Components ---

const Toast = ({ message, onHide }: { message: string; onHide: () => void }) => {
  useEffect(() => {
    const timer = setTimeout(onHide, 2200);
    return () => clearTimeout(timer);
  }, [onHide]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20, x: '-50%' }}
      animate={{ opacity: 1, y: 0, x: '-50%' }}
      exit={{ opacity: 0, y: 20, x: '-50%' }}
      className="fixed bottom-24 left-1/2 bg-slate-800 border border-border rounded-full px-5 py-2 text-sm z-[9999] whitespace-nowrap shadow-xl"
    >
      {message}
    </motion.div>
  );
};

export default function App() {
  const [screen, setScreen] = useState<Screen>('portal');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Portal State
  const [portalTab, setPortalTab] = useState<'signup' | 'signin'>('signup');
  const [portalView, setPortalView] = useState<'form' | 'check-email' | 'verified' | 'dashboard'>('form');
  
  // Sign Up Fields
  const [regEmail, setRegEmail] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regPin, setRegPin] = useState('');
  const [regConfirmPin, setRegConfirmPin] = useState('');
  const [regError, setRegError] = useState('');
  
  // Sign In Fields
  const [siEmail, setSiEmail] = useState('');
  const [siPassword, setSiPassword] = useState('');
  const [siError, setSiError] = useState('');

  // Weather State
  const [weatherSearch, setWeatherSearch] = useState('');
  const [pendingUID, setPendingUID] = useState<string | null>(null);
  const [pinBuffer, setPinBuffer] = useState('');
  const [pinAttempts, setPinAttempts] = useState(0);
  const [pinLockUntil, setPinLockUntil] = useState(0);
  const [pinError, setPinError] = useState('');
  const [weatherTime, setWeatherTime] = useState(new Date());
  const [weatherCondition, setWeatherCondition] = useState<'clear' | 'cloudy' | 'rain' | 'storm' | 'snow'>('clear');

  useEffect(() => {
    const timer = setInterval(() => setWeatherTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const getThemeClass = () => {
    const hour = weatherTime.getHours();
    if (hour >= 0 && hour < 5) return 'theme-predawn';
    if (hour >= 5 && hour < 7) return 'theme-sunrise';
    if (hour >= 7 && hour < 11) return 'theme-morning';
    if (hour >= 11 && hour < 15) return 'theme-midday';
    if (hour >= 15 && hour < 18) return 'theme-afternoon';
    if (hour >= 18 && hour < 20) return 'theme-sunset';
    if (hour >= 20 && hour < 22) return 'theme-evening';
    return 'theme-night';
  };

  // Messaging State
  const [msgView, setMsgView] = useState<MessagingView>('chats');
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const [ncUidInput, setNcUidInput] = useState('');
  const [ncError, setNcError] = useState('');
  const [msgInput, setMsgInput] = useState('');

  // Change PIN State
  const [isChangePinModalOpen, setIsChangePinModalOpen] = useState(false);
  const [cpStep, setCpStep] = useState<'verify' | 'new' | 'confirm'>('verify');
  const [cpBuffer, setCpBuffer] = useState('');
  const [cpError, setCpError] = useState('');
  const [cpNewPin, setCpNewPin] = useState('');

  const threadEndRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<number | null>(null);

  // Initialize
  useEffect(() => {
    const session = storage.getSession();
    if (session && session.exp > Date.now()) {
      const users = storage.getUsers();
      if (users[session.uid]) {
        setCurrentUser(users[session.uid]);
        setScreen('messaging');
      }
    }
  }, []);

  useEffect(() => {
    // Panic Exit: Ctrl+W
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key.toLowerCase() === 'w') {
        e.preventDefault();
        if (screen === 'messaging') setScreen('weather');
      }
    };

    // Panic Exit: Shake
    let lastShake = 0;
    const handleMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const threshold = 15;
      const delta = Math.sqrt((acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2);
      if (delta > threshold) {
        const now = Date.now();
        if (now - lastShake > 500) {
          lastShake = now;
          if (screen === 'messaging') setScreen('weather');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('devicemotion', handleMotion);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('devicemotion', handleMotion);
    };
  }, [screen]);

  useEffect(() => {
    if (threadEndRef.current) {
      threadEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [currentChatId, msgView]);

  const showToast = (msg: string) => setToast(msg);

  // --- Portal Logic ---
  const handleRegister = () => {
    if (!regEmail.includes('@')) { setRegError('Enter a valid email address'); return; }
    if (!/^[a-z0-9_-]{3,20}$/.test(regUsername)) { setRegError('Username must be 3–20 characters (a-z, 0-9, _, -)'); return; }
    if (regPassword.length < 8) { setRegError('Password must be at least 8 characters'); return; }
    if (regPassword !== regConfirmPassword) { setRegError('Passwords do not match'); return; }
    if (!/^\d{4}$/.test(regPin)) { setRegError('PIN must be exactly 4 digits'); return; }
    if (regPin !== regConfirmPin) { setRegError('PINs do not match'); return; }
    
    const users = storage.getUsers();
    if (Object.keys(users).length >= 50) {
      setRegError('Max 50 members reached.'); return;
    }
    
    if (users[regUsername]) {
      setRegError('Username already taken'); return;
    }

    if (Object.values(users).find(u => u.email === regEmail)) {
      setRegError('An account with this email already exists'); return;
    }

    setRegError('');
    
    // Create user (unverified)
    users[regUsername] = {
      uid: regUsername,
      name: regUsername,
      email: regEmail,
      password: regPassword,
      pin: regPin,
      createdAt: Date.now(),
      isVerified: false
    };
    storage.saveUsers(users);
    setPortalView('check-email');
  };

  const handleVerifyEmail = () => {
    const users = storage.getUsers();
    if (users[regUsername]) {
      users[regUsername].isVerified = true;
      storage.saveUsers(users);
      setPortalView('verified');
    }
  };

  const handleSignin = () => {
    const users = storage.getUsers();
    const user = Object.values(users).find(u => u.email === siEmail && u.password === siPassword);
    
    if (!user) {
      setSiError('Incorrect email or password. Please try again.');
      return;
    }

    if (!user.isVerified) {
      setSiError('Please verify your email first.');
      return;
    }

    setSiError('');
    setCurrentUser(user);
    setPortalView('dashboard');
  };

  const logoutPortal = () => {
    setCurrentUser(null);
    setPortalView('form');
    setPortalTab('signin');
  };

  // --- Weather Logic ---
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleWeatherSearch = (val: string) => {
    setWeatherSearch(val);
    
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    
    searchTimeoutRef.current = setTimeout(() => {
      const users = storage.getUsers();
      const user = users[val.trim()];
      if (user && user.isVerified) {
        setPendingUID(val.trim());
        setWeatherSearch('');
        setPinBuffer('');
        setPinError('');
      }
    }, 400); // 400ms debounce as per spec
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartRef.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartRef.current === null) return;
    const touchEnd = e.touches[0].clientY;
    const diff = touchEnd - touchStartRef.current;
    if (diff > 150 && screen === 'messaging') {
      setScreen('weather');
      touchStartRef.current = null;
    }
  };

  const handleTouchEnd = () => {
    touchStartRef.current = null;
  };

  const handleCpKey = (digit: string) => {
    if (cpBuffer.length >= 4) return;
    const newBuffer = cpBuffer + digit;
    setCpBuffer(newBuffer);

    if (newBuffer.length === 4) {
      setTimeout(() => {
        if (cpStep === 'verify') {
          if (newBuffer === currentUser?.pin) {
            setCpStep('new');
            setCpBuffer('');
            setCpError('');
          } else {
            setCpError('Incorrect current PIN.');
            setCpBuffer('');
          }
        } else if (cpStep === 'new') {
          setCpNewPin(newBuffer);
          setCpStep('confirm');
          setCpBuffer('');
          setCpError('');
        } else if (cpStep === 'confirm') {
          if (newBuffer === cpNewPin) {
            const users = storage.getUsers();
            if (currentUser) {
              users[currentUser.uid].pin = newBuffer;
              storage.saveUsers(users);
              setCurrentUser({ ...currentUser, pin: newBuffer });
              showToast('✓ PIN changed successfully');
              setIsChangePinModalOpen(false);
              setCpStep('verify');
              setCpBuffer('');
              setCpNewPin('');
            }
          } else {
            setCpError('PINs do not match.');
            setCpBuffer('');
          }
        }
      }, 300);
    }
  };

  const handlePinKey = (digit: string) => {
    if (Date.now() < pinLockUntil) {
      const remaining = Math.ceil((pinLockUntil - Date.now()) / 60000);
      setPinError(`Locked. Try again in ${remaining} min.`);
      return;
    }
    if (pinBuffer.length >= 4) return;
    const newBuffer = pinBuffer + digit;
    setPinBuffer(newBuffer);
    
    if (newBuffer.length === 4) {
      setTimeout(() => {
        const users = storage.getUsers();
        const user = users[pendingUID!];
        if (newBuffer === user.pin) {
          setPinAttempts(0);
          setCurrentUser(user);
          storage.setSession(user.uid);
          storage.initSelfChat(user.uid); // Initialize self-chat
          setPendingUID(null);
          setScreen('messaging');
          setMsgView('chats');
        } else {
          const newAttempts = pinAttempts + 1;
          setPinAttempts(newAttempts);
          setPinBuffer('');
          if (newAttempts >= 3) {
            setPinLockUntil(Date.now() + 15 * 60 * 1000);
            setPinError('Too many attempts. Locked for 15 minutes.');
          } else {
            setPinError(`Incorrect PIN. ${3 - newAttempts} attempt(s) left.`);
          }
        }
      }, 200);
    }
  };

  // --- Messaging Logic ---
  const startChat = () => {
    const targetUID = ncUidInput.trim();
    const users = storage.getUsers();
    if (!targetUID) { setNcError('Please enter a UID.'); return; }
    
    if (targetUID === currentUser?.uid) { 
      // Redirect to self-chat
      const chats = storage.getChats();
      const selfChatId = Object.keys(chats).find(id => chats[id].isSelfChat && chats[id].members.includes(currentUser.uid));
      if (selfChatId) {
        setIsNewChatModalOpen(false);
        setCurrentChatId(selfChatId);
        setMsgView('thread');
        setNcUidInput('');
        setNcError('');
        return;
      }
    }
    
    if (!users[targetUID]) { setNcError('UID not found.'); return; }
    
    const chats = storage.getChats();
    let chatId = Object.keys(chats).find(id => 
      chats[id].members.includes(currentUser!.uid) && chats[id].members.includes(targetUID)
    );

    if (!chatId) {
      chatId = `chat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      chats[chatId] = { 
        id: chatId, 
        members: [currentUser!.uid, targetUID], 
        createdAt: Date.now(), 
        lastAt: Date.now() 
      };
      storage.saveChats(chats);
    }

    setIsNewChatModalOpen(false);
    setCurrentChatId(chatId);
    setMsgView('thread');
  };

  const sendMessage = () => {
    if (!currentChatId || !currentUser || !msgInput.trim()) return;
    const msgs = storage.getMsgs();
    const chats = storage.getChats();
    const chat = chats[currentChatId];
    const toUID = chat.isSelfChat ? currentUser.uid : chat.members.find(m => m !== currentUser.uid)!;

    if (!msgs[currentChatId]) msgs[currentChatId] = [];
    msgs[currentChatId].push({
      from: currentUser.uid,
      to: toUID,
      text: msgInput.trim(),
      ts: Date.now(),
      read: chat.isSelfChat ? true : false
    });
    chat.lastAt = Date.now();

    storage.saveMsgs(msgs);
    storage.saveChats(chats);
    setMsgInput('');
  };

  const logout = () => {
    storage.clearSession();
    setCurrentUser(null);
    setScreen('portal');
    setPortalView('form');
    setPortalTab('signin');
    setRegEmail('');
    setRegUsername('');
    setRegPassword('');
    setRegConfirmPassword('');
    setRegPin('');
    setRegConfirmPin('');
    setSiEmail('');
    setSiPassword('');
  };

  // --- Render Helpers ---

  const renderPortal = () => {
    const renderForm = () => (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white/5 border border-white/10 rounded-3xl p-10 w-full max-w-md backdrop-blur-xl shadow-2xl"
      >
        <div className="text-center mb-8">
          <span className="text-5xl mb-4 block">⚡</span>
          <h1 className="font-display text-3xl font-bold tracking-tight bg-gradient-to-br from-blue-400 to-purple-400 bg-clip-text text-transparent">
            StormWatch Portal
          </h1>
          <p className="text-muted text-sm mt-2">Member registration & access</p>
        </div>

        <div className="flex bg-white/5 rounded-xl p-1 mb-8">
          <button 
            onClick={() => setPortalTab('signup')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${portalTab === 'signup' ? 'bg-accent text-white shadow-lg' : 'text-muted'}`}
          >
            Sign Up
          </button>
          <button 
            onClick={() => setPortalTab('signin')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${portalTab === 'signin' ? 'bg-accent text-white shadow-lg' : 'text-muted'}`}
          >
            Sign In
          </button>
        </div>

        {portalTab === 'signup' ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-muted uppercase tracking-wider">Email Address</label>
              <input 
                type="email" 
                value={regEmail}
                onChange={e => setRegEmail(e.target.value)}
                placeholder="eden@example.com"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-text outline-none focus:border-accent transition-colors"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-muted uppercase tracking-wider">Username (Unique ID)</label>
              <input 
                type="text" 
                value={regUsername}
                onChange={e => setRegUsername(e.target.value)}
                placeholder="eden_frost"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-text outline-none focus:border-accent transition-colors"
              />
              <p className="text-[10px] text-muted">Lowercase letters, numbers, _ and - only</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted uppercase tracking-wider">Password</label>
                <input 
                  type="password" 
                  value={regPassword}
                  onChange={e => setRegPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-text outline-none focus:border-accent transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted uppercase tracking-wider">Confirm</label>
                <input 
                  type="password" 
                  value={regConfirmPassword}
                  onChange={e => setRegConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-text outline-none focus:border-accent transition-colors"
                />
              </div>
            </div>
            <div className="w-full flex items-center gap-4 py-2">
              <div className="flex-1 h-[1px] bg-white/5" />
              <span className="text-[10px] text-muted uppercase tracking-widest">App Unlock PIN</span>
              <div className="flex-1 h-[1px] bg-white/5" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted uppercase tracking-wider">4-Digit PIN</label>
                <input 
                  type="password" 
                  value={regPin}
                  onChange={e => setRegPin(e.target.value)}
                  maxLength={4}
                  placeholder="••••"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-text outline-none focus:border-accent transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted uppercase tracking-wider">Confirm PIN</label>
                <input 
                  type="password" 
                  value={regConfirmPin}
                  onChange={e => setRegConfirmPin(e.target.value)}
                  maxLength={4}
                  placeholder="••••"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-text outline-none focus:border-accent transition-colors"
                />
              </div>
            </div>
            {regError && <p className="text-red-500 text-xs">{regError}</p>}
            <button 
              onClick={handleRegister}
              className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3.5 rounded-xl font-bold text-sm shadow-lg hover:opacity-90 transition-opacity active:scale-[0.98]"
            >
              Create Account →
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-muted uppercase tracking-wider">Email Address</label>
              <input 
                type="email" 
                value={siEmail}
                onChange={e => setSiEmail(e.target.value)}
                placeholder="eden@example.com"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-text outline-none focus:border-accent transition-colors"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-muted uppercase tracking-wider">Password</label>
              <input 
                type="password" 
                value={siPassword}
                onChange={e => setSiPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-text outline-none focus:border-accent transition-colors"
              />
            </div>
            {siError && <p className="text-red-500 text-xs">{siError}</p>}
            <button 
              onClick={handleSignin}
              className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3.5 rounded-xl font-bold text-sm shadow-lg hover:opacity-90 transition-opacity active:scale-[0.98]"
            >
              Sign In →
            </button>
            <button className="w-full text-blue-400 text-xs text-center hover:underline">Forgot password?</button>
          </div>
        )}
      </motion.div>
    );

    const renderCheckEmail = () => (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white/5 border border-white/10 rounded-3xl p-10 w-full max-w-md backdrop-blur-xl shadow-2xl text-center"
      >
        <span className="text-6xl mb-6 block">📬</span>
        <h2 className="text-2xl font-bold mb-4">Check your inbox</h2>
        <p className="text-muted text-sm mb-6 leading-relaxed">
          We sent a verification link to:
        </p>
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 mb-8">
          <p className="text-blue-400 font-medium">{regEmail}</p>
        </div>
        <p className="text-muted text-xs mb-8">Click the link in that email to activate your account. It expires in 24 hours.</p>
        <button 
          onClick={handleVerifyEmail}
          className="w-full bg-white/5 border border-white/10 py-3 rounded-xl text-sm font-medium hover:bg-white/10 transition-colors mb-4"
        >
          (Simulate) Click Verification Link
        </button>
        <button className="text-blue-400 text-xs hover:underline" onClick={() => setPortalView('form')}>Wrong email? ← Start over</button>
      </motion.div>
    );

    const renderVerified = () => (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white/5 border border-white/10 rounded-3xl p-10 w-full max-w-md backdrop-blur-xl shadow-2xl text-center"
      >
        <span className="text-6xl mb-6 block">✅</span>
        <h2 className="text-2xl font-bold mb-2">You're in, {regUsername}</h2>
        <p className="text-muted text-sm mb-8">Your email has been confirmed. Your Unique ID is ready.</p>
        
        <div className="bg-blue-500/10 border border-blue-500/30 border-dashed rounded-2xl p-6 mb-6">
          <p className="text-[11px] text-muted uppercase tracking-widest mb-2">Your Unique ID</p>
          <p className="font-display text-2xl font-bold text-blue-400 tracking-wider mb-4">{regUsername}</p>
          <button 
            onClick={() => {
              navigator.clipboard.writeText(regUsername);
              showToast('✓ ID copied!');
            }}
            className="bg-accent/20 border border-accent/40 rounded-lg px-4 py-2 text-xs font-semibold text-blue-400 hover:bg-accent/30 transition-colors"
          >
            📋 Copy ID
          </button>
        </div>
        
        <p className="text-amber-500 text-xs mb-8 leading-relaxed">
          ⚠️ Save this ID — you'll need it to unlock the app. Share it with contacts so they can message you.
        </p>
        
        <button 
          onClick={() => setScreen('weather')}
          className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3.5 rounded-xl font-bold text-sm shadow-lg"
        >
          Open StormWatch App →
        </button>
      </motion.div>
    );

    const renderDashboard = () => (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white/5 border border-white/10 rounded-3xl p-10 w-full max-w-md backdrop-blur-xl shadow-2xl"
      >
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold bg-gradient-to-br from-blue-400 to-purple-400 bg-clip-text text-transparent">StormWatch Portal</h2>
          <button onClick={logoutPortal} className="text-muted hover:text-white text-xs font-medium">Sign Out</button>
        </div>

        <div className="bg-white/5 rounded-2xl p-5 mb-6 border border-white/5">
          <p className="text-sm font-semibold mb-1">Welcome back, {currentUser?.uid}</p>
          <p className="text-[11px] text-muted">Member since {new Date(currentUser?.createdAt || 0).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
        </div>

        <div className="bg-blue-500/10 border border-blue-500/30 border-dashed rounded-2xl p-6 mb-8 text-center">
          <p className="text-[11px] text-muted uppercase tracking-widest mb-2">Your Unique ID</p>
          <p className="font-display text-2xl font-bold text-blue-400 tracking-wider mb-4">{currentUser?.uid}</p>
          <button 
            onClick={() => {
              navigator.clipboard.writeText(currentUser?.uid || '');
              showToast('✓ ID copied!');
            }}
            className="bg-accent/20 border border-accent/40 rounded-lg px-4 py-2 text-xs font-semibold text-blue-400 hover:bg-accent/30 transition-colors"
          >
            📋 Copy ID
          </button>
        </div>

        <div className="space-y-3 mb-8">
          <p className="text-[11px] font-semibold text-muted uppercase tracking-wider ml-1">Account</p>
          <div className="bg-white/5 rounded-2xl overflow-hidden border border-white/5">
            {[
              { icon: Send, label: currentUser?.email, action: () => {} },
              { icon: Lock, label: 'Change Password', action: () => showToast('Coming soon') },
              { icon: Shield, label: 'Change App PIN', action: () => showToast('Coming soon') },
            ].map((row, i) => (
              <button key={i} onClick={row.action} className="w-full flex items-center gap-4 px-4 py-4 border-b border-white/5 last:border-none hover:bg-white/5 transition-colors">
                <row.icon className="w-4 h-4 text-muted" />
                <span className="flex-1 text-left text-sm truncate">{row.label}</span>
                <ChevronRight className="w-4 h-4 text-muted" />
              </button>
            ))}
          </div>
        </div>

        <button 
          onClick={() => setScreen('weather')}
          className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3.5 rounded-xl font-bold text-sm shadow-lg"
        >
          Open StormWatch App →
        </button>
      </motion.div>
    );

    return (
      <div className="portal-gradient min-h-screen flex items-center justify-center p-6">
        {portalView === 'form' && renderForm()}
        {portalView === 'check-email' && renderCheckEmail()}
        {portalView === 'verified' && renderVerified()}
        {portalView === 'dashboard' && renderDashboard()}
      </div>
    );
  };

  const renderWeather = () => {
    const themeClass = getThemeClass();
    const formattedTime = weatherTime.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
    const formattedDate = weatherTime.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });

    return (
      <div className={`${themeClass} min-h-screen overflow-y-auto pb-10 transition-colors duration-1000 relative`}>
        {/* Weather Animations */}
        {weatherCondition === 'rain' && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
            {[...Array(30)].map((_, i) => (
              <div 
                key={i} 
                className="absolute w-[1px] h-10 bg-blue-200/20 animate-rain"
                style={{ 
                  left: `${Math.random() * 100}%`, 
                  top: `-${Math.random() * 100}%`,
                  animationDelay: `${Math.random() * 2}s`,
                  animationDuration: `${0.4 + Math.random() * 0.4}s`
                }}
              />
            ))}
          </div>
        )}

        <div className="relative z-10">
          {/* Header */}
          <div className="h-[52px] flex items-center justify-between px-4">
            <div className="flex items-center gap-2">
              <Cloud className="w-[18px] h-[18px] text-white" />
              <span className="font-display font-semibold text-[17px] text-white">StormWatch</span>
            </div>
            <div className="flex items-center gap-3">
              <button className="w-9 h-9 flex items-center justify-center text-white/80"><X className="w-5 h-5 rotate-45" /></button>
              <button className="text-white/80 text-sm font-medium">°F</button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="px-4 py-2">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/55 w-4 h-4" />
              <input 
                type="text" 
                value={weatherSearch}
                onChange={e => handleWeatherSearch(e.target.value)}
                placeholder="Search city or location..."
                className="w-full bg-white/14 border border-white/20 rounded-full py-3 pl-11 pr-4 text-white placeholder:text-white/55 outline-none backdrop-blur-2xl focus:bg-white/18 focus:border-white/50 transition-all text-[15px]"
              />
            </div>
          </div>

          {/* Weather Hero */}
          <div className="text-center pt-6 pb-9 px-5">
            <p className="text-white/80 font-medium text-base flex items-center justify-center gap-1.5">
              <span className="text-xs">📍</span> New York City, NY
            </p>
            <p className="text-white/55 text-[13px] mt-0.5">{formattedDate} · {formattedTime}</p>
            
            <div className="flex justify-center my-5">
              <CloudSun className="w-24 h-24 text-white drop-shadow-2xl animate-float" />
            </div>
            
            <div className="relative inline-block">
              <h2 className="font-display text-[96px] font-extralight text-white leading-none tracking-tighter">68</h2>
              <span className="absolute top-2 -right-6 text-[60px] font-light text-white">°</span>
            </div>
            
            <p className="text-lg text-white/85 mt-1 capitalize">Partly Cloudy</p>
            
            <div className="flex justify-center gap-6 mt-4 text-base font-medium">
              <span className="text-white">↑ 74°</span>
              <span className="text-white/65 font-normal">↓ 55°</span>
            </div>
            
            <p className="text-[13px] text-white/60 mt-2">Feels like 64° · Humidity 61% · Wind 12 mph</p>
          </div>

          {/* Hourly Forecast */}
          <div className="mb-6">
            <p className="px-4 text-[11px] font-medium text-white/50 uppercase tracking-[1.5px] mb-2.5">Hourly Forecast</p>
            <div className="flex gap-2 px-4 overflow-x-auto no-scrollbar snap-x snap-mandatory">
              {['NOW', '3PM', '4PM', '5PM', '6PM', '7PM', '8PM'].map((time, i) => (
                <div 
                  key={i} 
                  className={`flex-shrink-0 w-16 rounded-2xl p-2.5 text-center snap-start border backdrop-blur-md transition-all ${i === 0 ? 'bg-white/16 border-white/35' : 'bg-white/8 border-white/10'}`}
                >
                  <p className={`text-[12px] font-medium mb-1 ${i === 0 ? 'text-accent' : 'text-white/70'}`}>{time}</p>
                  <CloudSun className="w-7 h-7 text-white mx-auto my-1" />
                  <p className="font-display text-[15px] font-medium text-white">{68 + i}°</p>
                  {i % 3 === 0 && <p className="text-[11px] text-white/50 mt-1">💧 20%</p>}
                </div>
              ))}
            </div>
          </div>

          {/* 7-Day Forecast */}
          <div className="mx-4 mb-6 bg-white/8 backdrop-blur-xl border border-white/10 rounded-[20px] overflow-hidden">
            <p className="px-4 py-3 text-[11px] font-medium text-white/50 uppercase tracking-[1.5px] border-b border-white/7">7-Day Forecast</p>
            {[
              {day:'Today', icon:CloudSun, desc:'Partly Cloudy', hi:74, lo:55, fill: 60},
              {day:'Fri', icon:Sun, desc:'Sunny', hi:78, lo:57, fill: 80},
              {day:'Sat', icon:CloudRain, desc:'Showers', hi:62, lo:49, fill: 30},
              {day:'Sun', icon:CloudRain, desc:'Rain', hi:58, lo:47, fill: 20},
              {day:'Mon', icon:CloudSun, desc:'Mostly Clear', hi:65, lo:51, fill: 45},
              {day:'Tue', icon:Sun, desc:'Sunny', hi:77, lo:58, fill: 75},
              {day:'Wed', icon:CloudSun, desc:'Partly Cloudy', hi:72, lo:55, fill: 55}
            ].map((f, i) => (
              <div key={i} className="flex items-center h-[52px] px-4 border-b border-white/7 last:border-none">
                <span className={`w-12 text-sm font-medium ${i === 0 ? 'text-white' : 'text-white/80'}`}>{f.day}</span>
                <f.icon className="w-6 h-6 text-white mx-2" />
                <span className="flex-1 text-[13px] text-white/65 truncate pr-2">{f.desc}</span>
                <div className="w-20 h-1 bg-white/15 rounded-full overflow-hidden mx-2">
                  <div className="h-full bg-white rounded-full" style={{ width: `${f.fill}%`, marginLeft: `${(100-f.fill)/2}%` }} />
                </div>
                <span className="w-[30px] text-sm font-medium text-white text-right">{f.hi}°</span>
                <span className="w-[30px] text-[13px] text-white/45 text-right">{f.lo}°</span>
              </div>
            ))}
          </div>

          {/* Conditions Grid */}
          <div className="grid grid-cols-2 gap-2.5 px-4 mb-6">
            <div className="bg-white/8 backdrop-blur-xl border border-white/10 rounded-[18px] p-4 min-h-[100px]">
              <p className="text-[11px] font-medium text-white/50 uppercase tracking-[0.8px] mb-2 flex items-center gap-1.5"><Droplets className="w-3.5 h-3.5" /> Humidity</p>
              <p className="font-display text-[28px] font-semibold text-white">61%</p>
              <div className="w-full h-1 bg-white/15 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-white rounded-full w-[61%]" />
              </div>
            </div>
            <div className="bg-white/8 backdrop-blur-xl border border-white/10 rounded-[18px] p-4 min-h-[100px]">
              <p className="text-[11px] font-medium text-white/50 uppercase tracking-[0.8px] mb-2 flex items-center gap-1.5"><Wind className="w-3.5 h-3.5" /> Wind</p>
              <p className="font-display text-[28px] font-semibold text-white">12 <span className="text-sm font-normal text-white/60">mph</span></p>
              <p className="text-[12px] text-white/60 mt-1 flex items-center gap-1">↖ NW</p>
            </div>
            <div className="bg-white/8 backdrop-blur-xl border border-white/10 rounded-[18px] p-4 min-h-[100px]">
              <p className="text-[11px] font-medium text-white/50 uppercase tracking-[0.8px] mb-2 flex items-center gap-1.5"><Sun className="w-3.5 h-3.5" /> UV Index</p>
              <p className="font-display text-[28px] font-semibold text-white">3</p>
              <p className="text-[12px] text-yellow-500 font-medium mt-1">MODERATE</p>
            </div>
            <div className="bg-white/8 backdrop-blur-xl border border-white/10 rounded-[18px] p-4 min-h-[100px]">
              <p className="text-[11px] font-medium text-white/50 uppercase tracking-[0.8px] mb-2 flex items-center gap-1.5"><Eye className="w-3.5 h-3.5" /> Visibility</p>
              <p className="font-display text-[28px] font-semibold text-white">10 <span className="text-sm font-normal text-white/60">mi</span></p>
              <p className="text-[12px] text-white/60 mt-1">Clear</p>
            </div>
          </div>

          {/* Sun Arc Card */}
          <div className="mx-4 mb-6 bg-white/8 backdrop-blur-xl border border-white/10 rounded-[20px] p-5">
            <p className="text-[11px] font-medium text-white/50 uppercase tracking-[0.8px] mb-4 flex items-center gap-1.5"><Sunrise className="w-3.5 h-3.5" /> Sun & Moon</p>
            <div className="relative h-20 mb-4">
              <svg className="w-full h-full" viewBox="0 0 300 100">
                <path d="M 10 90 A 140 140 0 0 1 290 90" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
                <circle cx="150" cy="30" r="6" fill="#f5c84a" className="animate-pulse-glow" />
              </svg>
              <div className="absolute bottom-0 left-0 text-[12px] text-white/70">🌅 6:48 AM</div>
              <div className="absolute bottom-0 right-0 text-[12px] text-white/70">🌇 5:52 PM</div>
            </div>
            <p className="text-center text-[11px] text-white/40">Daylight: 11h 4m</p>
          </div>

          {/* Air Quality Card */}
          <div className="mx-4 mb-6 bg-white/8 backdrop-blur-xl border border-white/10 rounded-[20px] p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="text-2xl font-display font-bold text-white">AQI 32</span>
                <span className="bg-green-500/20 text-green-500 text-[10px] font-bold px-2 py-0.5 rounded-full">GOOD</span>
              </div>
            </div>
            <div className="w-full h-1.5 bg-white/10 rounded-full relative overflow-hidden mb-4">
              <div className="absolute inset-0 bg-gradient-to-r from-green-500 via-yellow-500 to-red-500 opacity-30" />
              <div className="absolute top-0 bottom-0 w-1.5 bg-white rounded-full shadow-[0_0_8px_white]" style={{ left: '32%' }} />
            </div>
            <p className="text-[11px] text-white/60">PM2.5: 8.2 · PM10: 14.1 · O₃: 42</p>
          </div>

          {/* Weather Map Placeholder */}
          <div className="mx-4 mb-6 rounded-[20px] overflow-hidden border border-white/10">
            <div className="bg-white/8 backdrop-blur-md p-2.5 flex gap-4 text-[13px] font-medium text-white/60 border-b border-white/10">
              <span className="text-white border-b-2 border-white pb-0.5">Radar</span>
              <span>Satellite</span>
              <span>Temp</span>
              <span>Wind</span>
            </div>
            <div className="h-[200px] bg-slate-900 relative flex items-center justify-center">
              <img 
                src="https://picsum.photos/seed/weather-map/800/400?blur=2" 
                alt="Map" 
                className="absolute inset-0 w-full h-full object-cover opacity-40"
                referrerPolicy="no-referrer"
              />
              <div className="relative z-10 flex flex-col items-center gap-2">
                <div className="w-4 h-4 bg-accent rounded-full animate-ping absolute" />
                <div className="w-4 h-4 bg-accent rounded-full relative" />
              </div>
            </div>
          </div>

          {/* AI Brief */}
          <div className="mx-4 mb-10 bg-white/8 backdrop-blur-xl border border-white/10 rounded-[20px] p-5">
            <p className="text-[14px] font-semibold text-white mb-2 flex items-center gap-2">✨ Today's Outlook</p>
            <p className="text-[15px] text-white/85 leading-relaxed">
              A mild afternoon with light cloud cover. Temperatures peak around 3pm before a gradual cool-down into evening. Good day for outdoor plans — no rain expected.
            </p>
            <p className="text-right text-[11px] text-white/40 mt-4">Powered by Gemini ✦</p>
          </div>

          {/* Footer */}
          <div className="text-center pb-10">
            <p className="text-[11px] text-white/30">Data: Open-Meteo · Updated {formattedTime} · <button className="hover:text-white/50 transition-colors">↻ Refresh</button></p>
          </div>
        </div>

        {/* PIN Modal (Disguised) */}
        <AnimatePresence>
          {pendingUID && (
            <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/60 backdrop-blur-md"
                onClick={() => setPendingUID(null)}
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.92, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: 20 }}
                className="relative bg-surface border border-white/10 rounded-[24px] p-8 w-full max-w-sm text-center shadow-2xl"
              >
                <div className="text-4xl mb-3">🌤</div>
                <h3 className="font-display text-lg font-semibold mb-1 text-white">Personalization Settings</h3>
                <p className="text-muted text-[13px] mb-6">Enter your 4-digit code to customize your forecast.</p>
                
                <div className="flex gap-4 justify-center mb-8">
                  {[0, 1, 2, 3].map(i => (
                    <div 
                      key={i} 
                      className={`w-3.5 h-3.5 rounded-full border-2 border-border transition-all duration-200 ${i < pinBuffer.length ? 'bg-accent border-accent scale-115' : ''}`}
                    />
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2.5 mb-4">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d => (
                    <button 
                      key={d}
                      onClick={() => handlePinKey(d)}
                      className="bg-white/5 border border-white/5 rounded-2xl h-16 text-2xl font-display font-medium hover:bg-white/10 active:scale-91 transition-all"
                    >
                      {d}
                    </button>
                  ))}
                  <button onClick={() => setPendingUID(null)} className="text-muted text-[14px] font-medium hover:text-white transition-colors">✕</button>
                  <button onClick={() => handlePinKey('0')} className="bg-white/5 border border-white/5 rounded-2xl h-16 text-2xl font-display font-medium hover:bg-white/10 active:scale-91 transition-all">0</button>
                  <button onClick={() => setPinBuffer(prev => prev.slice(0, -1))} className="bg-white/5 border border-white/5 rounded-2xl h-16 text-xl flex items-center justify-center hover:bg-white/10 active:scale-91 transition-all">⌫</button>
                </div>
                <div className="min-h-[20px]">
                  {pinError && <p className="text-red-500 text-xs animate-shake">{pinError}</p>}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const renderMessaging = () => {
    const chats = storage.getChats();
    const msgs = storage.getMsgs();
    const users = storage.getUsers();
    const userChats = Object.values(chats).filter(c => c.members.includes(currentUser!.uid));

    return (
      <div 
        className="bg-bg min-h-screen flex flex-col overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Topbar */}
        <div className="h-14 bg-surface border-b border-border flex items-center px-4 gap-2 flex-shrink-0">
          <div className="flex items-center gap-1">
            <button 
              onClick={() => setScreen('weather')} 
              className="text-muted hover:text-accent p-1.5 rounded-lg transition-colors"
              title="Back to Weather"
            >
              <Cloud className="w-5 h-5" />
            </button>
            {msgView === 'thread' && (
              <button onClick={() => setMsgView('chats')} className="text-accent p-1">
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}
          </div>
          
          <h2 className="font-display text-lg font-bold flex-1 truncate">
            {msgView === 'chats' ? 'StormChat' : msgView === 'profile' ? 'Profile' : (
              <div className="leading-tight">
                <div className="text-[15px] font-semibold truncate">
                  {chats[currentChatId!].isSelfChat ? 'You' : (users[chats[currentChatId!].members.find(m => m !== currentUser!.uid)!]?.name || 'Chat')}
                </div>
                <div className="text-[11px] text-muted font-mono truncate">
                  {chats[currentChatId!].isSelfChat ? 'Notes to Self' : chats[currentChatId!].members.find(m => m !== currentUser!.uid)}
                </div>
              </div>
            )}
          </h2>
          {msgView === 'chats' && (
            <button onClick={() => setIsNewChatModalOpen(true)} className="text-muted hover:text-text p-2 rounded-lg transition-colors">
              <Plus className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Views */}
        <div className="flex-1 overflow-hidden relative">
          {/* Chats List */}
          {msgView === 'chats' && (
            <div className="h-full overflow-y-auto py-2">
              {userChats.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-10 space-y-3">
                  <MessageSquare className="w-12 h-12 text-muted" />
                  <h3 className="text-lg font-semibold">No conversations yet</h3>
                  <p className="text-muted text-sm leading-relaxed">Tap the + button to start a new chat with someone's Unique ID.</p>
                </div>
              ) : (
                userChats
                  .sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0))
                  .map(chat => {
                    const isSelf = chat.isSelfChat;
                    const otherUID = isSelf ? currentUser!.uid : chat.members.find(m => m !== currentUser!.uid)!;
                    const otherUser = users[otherUID] || { name: otherUID, uid: otherUID };
                    const chatMsgs = msgs[chat.id] || [];
                    const lastMsg = chatMsgs[chatMsgs.length - 1];
                    const unread = chatMsgs.filter(m => m.to === currentUser!.uid && !m.read).length;
                    const initials = isSelf ? '😊' : otherUser.name[0].toUpperCase();
                    
                    return (
                      <div 
                        key={chat.id} 
                        onClick={() => {
                          setCurrentChatId(chat.id);
                          setMsgView('thread');
                          // Mark as read
                          const newMsgs = storage.getMsgs();
                          if (newMsgs[chat.id]) {
                            newMsgs[chat.id] = newMsgs[chat.id].map(m => m.to === currentUser!.uid ? {...m, read: true} : m);
                            storage.saveMsgs(newMsgs);
                          }
                        }}
                        className="flex items-center px-4 py-3 gap-3.5 hover:bg-surface-2 cursor-pointer transition-colors"
                      >
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold text-white flex-shrink-0 ${isSelf ? 'bg-gradient-to-br from-blue-400 to-purple-600 border-2 border-blue-400/30' : 'bg-gradient-to-br from-blue-500 to-purple-600'}`}>
                          {initials}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-[15px]">
                            {isSelf ? <span>You <span className="text-muted font-normal">· Notes to Self</span></span> : otherUser.name}
                          </div>
                          <div className={`text-sm truncate mt-0.5 ${unread ? 'text-text font-medium' : 'text-muted'}`}>
                            {lastMsg ? (lastMsg.from === currentUser!.uid ? '✓✓ ' : '') + lastMsg.text : 'Say hello! 👋'}
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className="text-[11px] text-muted">
                            {lastMsg ? new Date(lastMsg.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </div>
                          {unread > 0 && (
                            <div className="bg-accent text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center mt-1 ml-auto">
                              {unread}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          )}

          {/* Thread */}
          {msgView === 'thread' && (
            <div className="h-full flex flex-col">
              <div className="flex-1 overflow-y-auto p-4 space-y-1">
                {msgs[currentChatId!]?.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-10 space-y-3">
                    <Lock className="w-10 h-10 text-muted" />
                    <h3 className="text-lg font-semibold">Encrypted Channel Open</h3>
                    <p className="text-muted text-sm">Messages are end-to-end encrypted. Say something!</p>
                  </div>
                ) : (
                  <div className="flex flex-col space-y-1">
                    {msgs[currentChatId!]?.map((msg, i) => {
                      const isSent = msg.from === currentUser!.uid;
                      const isSelfChat = chats[currentChatId!].isSelfChat;
                      
                      if (msg.isSystem) {
                        return (
                          <div key={i} className="py-6 px-4 flex flex-col items-center">
                            <div className="max-w-[85%] bg-blue-500/10 border border-blue-500/25 rounded-2xl p-4 text-center">
                              <div className="flex items-center justify-center gap-1.5 text-accent text-[12px] font-medium mb-2 uppercase tracking-wider">
                                <Lock className="w-3 h-3" /> Private Space
                              </div>
                              <p className="text-[14px] text-text leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                              <div className="flex items-center justify-end gap-1 mt-3 opacity-60 text-[10px]">
                                {new Date(msg.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                <CheckCheck className="w-3 h-3 text-accent" />
                              </div>
                            </div>
                            <div className="w-full flex items-center gap-4 my-6">
                              <div className="flex-1 h-[1px] bg-white/5" />
                              <span className="text-[11px] text-muted uppercase tracking-widest">Your Notes</span>
                              <div className="flex-1 h-[1px] bg-white/5" />
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div key={i} className={`flex flex-col ${isSent ? 'items-end' : 'items-start'}`}>
                          <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-[15px] leading-relaxed break-words ${isSent ? 'bg-msg-sent text-white rounded-br-none' : 'bg-msg-recv text-text rounded-bl-none'}`}>
                            {msg.text}
                            <div className="flex items-center justify-end gap-1 mt-1 opacity-60 text-[10px]">
                              {new Date(msg.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              {isSent && (isSelfChat || msg.read ? <CheckCheck className={`w-3 h-3 ${isSelfChat || msg.read ? 'text-accent' : ''}`} /> : <Check className="w-3 h-3" />)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div ref={threadEndRef} />
              </div>
              <div className="p-3 bg-surface border-t border-border flex items-end gap-2.5">
                <textarea 
                  value={msgInput}
                  onChange={e => setMsgInput(e.target.value)}
                  placeholder={chats[currentChatId!].isSelfChat ? "Write a note..." : "Message..."}
                  rows={1}
                  className="flex-1 bg-surface-2 border border-border rounded-2xl px-4 py-2.5 text-[15px] outline-none resize-none max-h-32 leading-normal"
                />
                <button 
                  onClick={sendMessage}
                  className="w-10 h-10 rounded-full bg-accent text-white flex items-center justify-center flex-shrink-0 hover:opacity-90 active:scale-95 transition-all"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* Profile */}
          {msgView === 'profile' && (
            <div className="h-full overflow-y-auto p-6 space-y-6">
              <div className="text-center">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-3xl font-bold text-white mx-auto mb-4">
                  {currentUser!.name[0].toUpperCase()}
                </div>
                <h3 className="text-2xl font-bold">{currentUser!.name}</h3>
                <p className="text-muted text-sm">Member since {new Date(currentUser!.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
              </div>

              <div className="bg-surface-2 border border-accent/20 border-dashed rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-muted uppercase tracking-wider mb-0.5">Your Unique ID</p>
                  <p className="font-display text-lg font-bold text-blue-400">{currentUser!.uid}</p>
                </div>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(currentUser!.uid);
                    showToast('✓ Your ID copied!');
                  }}
                  className="bg-accent/10 border border-accent/30 rounded-lg px-3 py-1.5 text-xs font-semibold text-blue-400"
                >
                  Copy
                </button>
              </div>

              <div className="bg-surface-2 rounded-2xl overflow-hidden">
                {[
                  { icon: Lock, label: 'Change PIN', action: () => {
                    setIsChangePinModalOpen(true);
                    setCpStep('verify');
                    setCpBuffer('');
                    setCpError('');
                  }},
                  { icon: Cloud, label: 'Back to Weather', action: () => setScreen('weather') },
                ].map((row, i) => (
                  <button 
                    key={i} 
                    onClick={row.action}
                    className="w-full flex items-center gap-4 px-4 py-4 border-b border-border last:border-none hover:bg-white/5 transition-colors"
                  >
                    <row.icon className="w-5 h-5 text-muted" />
                    <span className="flex-1 text-left text-[15px]">{row.label}</span>
                    <ChevronRight className="w-4 h-4 text-muted" />
                  </button>
                ))}
              </div>

              <button 
                onClick={logout}
                className="w-full bg-red-500/10 border border-red-500/20 rounded-2xl py-4 text-red-500 font-bold hover:bg-red-500/20 transition-colors"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>

        {/* Bottom Nav */}
        <div className="h-16 bg-surface border-t border-border flex flex-shrink-0">
          <button 
            onClick={() => setMsgView('chats')}
            className={`flex-1 flex flex-col items-center justify-center gap-1 text-[11px] transition-colors ${msgView === 'chats' || msgView === 'thread' ? 'text-accent' : 'text-muted'}`}
          >
            <MessageSquare className="w-6 h-6" />
            Chats
          </button>
          <button 
            onClick={() => setMsgView('profile')}
            className={`flex-1 flex flex-col items-center justify-center gap-1 text-[11px] transition-colors ${msgView === 'profile' ? 'text-accent' : 'text-muted'}`}
          >
            <UserIcon className="w-6 h-6" />
            Profile
          </button>
        </div>

        {/* New Chat Modal */}
        <AnimatePresence>
          {isNewChatModalOpen && (
            <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/60 backdrop-blur-md"
                onClick={() => setIsNewChatModalOpen(false)}
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative bg-surface border border-white/10 rounded-3xl p-8 w-full max-w-sm shadow-2xl"
              >
                <h3 className="text-xl font-bold mb-1">✏️ New Chat</h3>
                <p className="text-muted text-sm mb-6">Paste the recipient's Unique ID to start a conversation.</p>
                <input 
                  type="text" 
                  value={ncUidInput}
                  onChange={e => setNcUidInput(e.target.value)}
                  placeholder="e.g. maya_2003k"
                  className="w-full bg-white/5 border border-border rounded-xl px-4 py-3 text-text font-mono outline-none focus:border-accent transition-colors mb-2"
                />
                {ncError && <p className="text-red-500 text-xs mb-4">{ncError}</p>}
                <div className="flex gap-3 mt-4">
                  <button 
                    onClick={() => setIsNewChatModalOpen(false)}
                    className="flex-1 py-3 rounded-xl border border-border text-muted font-semibold text-sm"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={startChat}
                    className="flex-1 py-3 rounded-xl bg-accent text-white font-bold text-sm"
                  >
                    Start Chat →
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Change PIN Modal */}
        <AnimatePresence>
          {isChangePinModalOpen && (
            <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/60 backdrop-blur-md"
                onClick={() => setIsChangePinModalOpen(false)}
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.92, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: 20 }}
                className="relative bg-surface border border-white/10 rounded-[24px] p-8 w-full max-w-sm text-center shadow-2xl"
              >
                <div className="text-4xl mb-3">🔐</div>
                <h3 className="font-display text-lg font-semibold mb-1 text-white">
                  {cpStep === 'verify' ? 'Verify Identity' : cpStep === 'new' ? 'New PIN' : 'Confirm PIN'}
                </h3>
                <p className="text-muted text-[13px] mb-6">
                  {cpStep === 'verify' ? 'Enter your current 4-digit PIN.' : cpStep === 'new' ? 'Choose a new 4-digit PIN.' : 'Re-enter your new PIN to confirm.'}
                </p>
                
                <div className="flex gap-4 justify-center mb-8">
                  {[0, 1, 2, 3].map(i => (
                    <div 
                      key={i} 
                      className={`w-3.5 h-3.5 rounded-full border-2 border-border transition-all duration-200 ${i < cpBuffer.length ? 'bg-accent border-accent scale-115' : ''}`}
                    />
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2.5 mb-4">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d => (
                    <button 
                      key={d}
                      onClick={() => handleCpKey(d)}
                      className="bg-white/5 border border-white/5 rounded-2xl h-16 text-2xl font-display font-medium hover:bg-white/10 active:scale-91 transition-all"
                    >
                      {d}
                    </button>
                  ))}
                  <button onClick={() => setIsChangePinModalOpen(false)} className="text-muted text-[14px] font-medium hover:text-white transition-colors">✕</button>
                  <button onClick={() => handleCpKey('0')} className="bg-white/5 border border-white/5 rounded-2xl h-16 text-2xl font-display font-medium hover:bg-white/10 active:scale-91 transition-all">0</button>
                  <button onClick={() => setCpBuffer(prev => prev.slice(0, -1))} className="bg-white/5 border border-white/5 rounded-2xl h-16 text-xl flex items-center justify-center hover:bg-white/10 active:scale-91 transition-all">⌫</button>
                </div>
                <div className="min-h-[20px]">
                  {cpError && <p className="text-red-500 text-xs animate-shake">{cpError}</p>}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <div className="max-w-md mx-auto h-screen relative shadow-2xl overflow-hidden">
      <AnimatePresence mode="wait">
        {screen === 'portal' && (
          <motion.div key="portal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full">
            {renderPortal()}
          </motion.div>
        )}
        {screen === 'weather' && (
          <motion.div key="weather" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full">
            {renderWeather()}
          </motion.div>
        )}
        {screen === 'messaging' && (
          <motion.div key="messaging" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full">
            {renderMessaging()}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && <Toast message={toast} onHide={() => setToast(null)} />}
      </AnimatePresence>
    </div>
  );
}
