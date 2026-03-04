import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  onSnapshot, 
  query,
  addDoc 
} from 'firebase/firestore';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged,
  signInWithCustomToken 
} from 'firebase/auth';
import { 
  UserPlus, 
  User, 
  Lock, 
  Loader2, 
  CheckCircle2, 
  Users, 
  AlertCircle, 
  LogIn, 
  Home, 
  LogOut,
  ArrowRight,
  Database,
  Calendar,
  LayoutDashboard,
  ShieldCheck,
  Globe,
  Sparkles,
  Zap,
  Quote
} from 'lucide-react';

// Firebase Yapılandırması
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'kayit-sistemi-demo';

// Gemini API Yapılandırması
const apiKey = ""; // Çevresel değişkenlerden otomatik alınır

export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('login'); 
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [currentLoggedInUser, setCurrentLoggedInUser] = useState(null);
  const [loginMethod, setLoginMethod] = useState(null);

  // Gemini State
  const [aiLoading, setAiLoading] = useState(false);
  const [aiInsight, setAiInsight] = useState('');
  const [aiBio, setAiBio] = useState('');

  // 1. Firebase Auth Başlatma
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Auth hatası:", error);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  // 2. Veritabanından Kullanıcıları Çekme
  useEffect(() => {
    if (!user) return;

    const usersCol = collection(db, 'artifacts', appId, 'public', 'data', 'users');
    const q = query(usersCol);

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const usersList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setRegisteredUsers(usersList);
    }, (error) => {
      console.error("Veri çekme hatası:", error);
    });

    return () => unsubscribe();
  }, [user]);

  // --- Gemini API Çağrısı ---
  const callGemini = async (prompt, systemInstruction = "") => {
    const maxRetries = 5;
    let delay = 1000;

    for (let i = 0; i < maxRetries; i++) {
      try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction }] } : undefined
          })
        });

        if (!response.ok) throw new Error('API request failed');
        
        const data = await response.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text;
      } catch (error) {
        if (i === maxRetries - 1) throw error;
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 2;
      }
    }
  };

  const generateAiInsight = async () => {
    setAiLoading(true);
    try {
      const userNames = registeredUsers.map(u => u.username).join(', ');
      const prompt = `Şu kullanıcı listesine bakarak kısa ve eğlenceli bir topluluk analizi yap: ${userNames}. Toplam ${registeredUsers.length} kişi var. Bir cümlelik 'Günün Analizi' ve bir cümlelik 'Gelecek Tahmini' yap.`;
      const result = await callGemini(prompt, "Sen profesyonel bir veri analisti asistanısın. Yanıtların kısa, etkileyici ve Türkçe olmalı.");
      setAiInsight(result);
    } catch (error) {
      setAiInsight("Analiz şu an yapılamıyor.");
    } finally {
      setAiLoading(false);
    }
  };

  const generateBio = async () => {
    setAiLoading(true);
    try {
      const prompt = `${currentLoggedInUser.username} kullanıcı adı için profesyonel bir biyografi yaz. Tek cümle olsun.`;
      const result = await callGemini(prompt, "Sen yaratıcı bir uzmansın. Sadece biyografi metnini Türkçe yaz.");
      setAiBio(result);
    } catch (error) {
      setAiBio("Biyografi oluşturulamadı.");
    } finally {
      setAiLoading(false);
    }
  };

  // Giriş İşlemi
  const handleLogin = (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setMessage({ type: 'error', text: 'Lütfen kullanıcı adı ve şifre girin!' });
      return;
    }

    setLoading(true);
    const foundUser = registeredUsers.find(
      (u) => u.username?.toLowerCase() === username.trim().toLowerCase() && u.password === password
    );

    setTimeout(() => {
      if (foundUser) {
        setCurrentLoggedInUser(foundUser);
        setLoginMethod('Standart');
        setView('home');
        setMessage({ type: '', text: '' });
      } else {
        setMessage({ type: 'error', text: 'Kullanıcı adı veya şifre hatalı!' });
      }
      setLoading(false);
    }, 800);
  };

  const handleGoogleLogin = () => {
    setSocialLoading('google');
    setTimeout(() => {
      setCurrentLoggedInUser({ 
        username: 'Koçum_Google', 
        id: 'google-' + Math.random().toString(36).substr(2, 5),
        createdAt: new Date().toISOString()
      });
      setLoginMethod('Google OAuth');
      setView('home');
      setSocialLoading(null);
    }, 1200);
  };

  const handleLinkedinLogin = () => {
    setSocialLoading('linkedin');
    setTimeout(() => {
      setCurrentLoggedInUser({ 
        username: 'Koçum_LinkedIn', 
        id: 'linkedin-' + Math.random().toString(36).substr(2, 5),
        createdAt: new Date().toISOString()
      });
      setLoginMethod('LinkedIn OAuth');
      setView('home');
      setSocialLoading(null);
    }, 1200);
  };

  const handleLogout = () => {
    setCurrentLoggedInUser(null);
    setAiInsight('');
    setAiBio('');
    setView('login');
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setMessage({ type: 'error', text: 'Lütfen tüm alanları doldurun!' });
      return;
    }

    const isDuplicate = registeredUsers.some(
      (u) => u.username?.toLowerCase() === username.trim().toLowerCase()
    );

    if (isDuplicate) {
      setMessage({ type: 'error', text: 'Bu kullanıcı adı zaten alınmış!' });
      return;
    }

    setLoading(true);
    try {
      const usersCol = collection(db, 'artifacts', appId, 'public', 'data', 'users');
      await addDoc(usersCol, {
        username: username.trim(),
        password: password,
        createdAt: new Date().toISOString()
      });

      setMessage({ type: 'success', text: 'Kayıt başarılı! Giriş yapabilirsiniz.' });
      setTimeout(() => setView('login'), 1500);
    } catch (error) {
      setMessage({ type: 'error', text: 'Hata: ' + error.message });
    } finally {
      setLoading(false);
    }
  };

  // --- GÖRÜNÜMLER ---

  if (view === 'home') {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-lg text-white">
              <LayoutDashboard size={20} />
            </div>
            <h1 className="text-lg font-bold text-slate-800">KoçumBenim Panel</h1>
          </div>
          <button onClick={handleLogout} className="text-slate-400 hover:text-rose-600 transition-colors">
            <LogOut size={20} />
          </button>
        </header>

        <main className="p-6 max-w-5xl mx-auto w-full space-y-6">
          <section className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none text-indigo-600">
                <Sparkles size={120} />
            </div>
            <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <div>
                <h2 className="text-2xl font-black text-slate-800 mb-1">Hoş geldin, {currentLoggedInUser?.username}!</h2>
                <p className="text-slate-500 text-sm mb-4">Giriş: <span className="font-bold text-indigo-600">{loginMethod}</span></p>
                
                {aiBio ? (
                  <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100 italic text-indigo-800 text-sm flex gap-3">
                    <Quote size={16} className="shrink-0 opacity-50" />
                    "{aiBio}"
                  </div>
                ) : (
                  <button 
                    onClick={generateBio}
                    disabled={aiLoading}
                    className="flex items-center gap-2 text-xs font-bold bg-indigo-600 text-white px-4 py-2 rounded-full hover:bg-indigo-700 transition-all disabled:opacity-50"
                  >
                    {aiLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                    ✨ Akıllı Biyografi Oluştur
                  </button>
                )}
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center min-w-[120px]">
                <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Durum</p>
                <div className="flex items-center justify-center gap-2 mt-1 text-emerald-600 font-bold">
                    <ShieldCheck size={18} /> Aktif
                </div>
              </div>
            </div>
          </section>

          <section className="bg-slate-900 rounded-3xl p-8 text-white shadow-xl shadow-slate-200">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="bg-indigo-500/20 p-2 rounded-lg">
                  <Zap size={20} className="text-indigo-400" />
                </div>
                <h3 className="font-bold text-lg">KoçumBenim Topluluk Analizi</h3>
              </div>
              <button 
                onClick={generateAiInsight}
                disabled={aiLoading}
                className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2"
              >
                {aiLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                ✨ Verileri Analiz Et
              </button>
            </div>
            
            {aiInsight ? (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                <p className="text-slate-300 leading-relaxed text-sm">{aiInsight}</p>
                <div className="h-px bg-white/10 w-full"></div>
                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-[0.2em]">Gemini AI</p>
              </div>
            ) : (
              <div className="border-2 border-dashed border-white/10 rounded-2xl p-8 text-center text-slate-500 text-sm">
                Topluluk trendlerini görmek için analizi başlatın.
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center">
              <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">Kayıtlı Koçlar</p>
              <h3 className="text-3xl font-black text-slate-800">{registeredUsers.length}</h3>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center">
              <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">Aktiflik</p>
              <h3 className="text-3xl font-black text-slate-800">%100</h3>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center">
              <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">Veri Hızı</p>
              <h3 className="text-3xl font-black text-slate-800">Jet</h3>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center text-xs font-bold text-slate-800 uppercase tracking-wide">
              <span><Database size={14} className="inline mr-2 text-indigo-600" /> Kayıtlı Kullanıcılar</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="text-slate-400 text-[10px] uppercase font-black tracking-widest border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4">Kullanıcı</th>
                    <th className="px-6 py-4">Kayıt Tarihi</th>
                    <th className="px-6 py-4 text-right">Durum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {registeredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 text-sm font-bold text-slate-700">{u.username}</td>
                      <td className="px-6 py-4 text-xs text-slate-500">{new Date(u.createdAt).toLocaleDateString('tr-TR')}</td>
                      <td className="px-6 py-4 text-right">
                        <span className="px-2 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-bold rounded-full">Kayıtlı</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f1f5f9] flex flex-col items-center justify-center p-4 font-sans text-slate-900">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200">
        <div className={`p-10 text-white text-center relative transition-all duration-500 ${view === 'login' ? 'bg-[#1e293b]' : 'bg-emerald-600'}`}>
          <div className="bg-white/10 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-4 backdrop-blur-md rotate-3 border border-white/20 shadow-xl">
            {view === 'login' ? <LogIn size={36} /> : <UserPlus size={36} />}
          </div>
          <h1 className="text-3xl font-black tracking-tight italic underline decoration-indigo-500 underline-offset-4">KoçumBenim</h1>
          <p className="text-white/60 text-xs mt-3 uppercase tracking-widest font-bold">
            {view === 'login' ? 'Giriş Paneli' : 'Yeni Kayıt'}
          </p>
        </div>

        <div className="p-8 space-y-6">
          <form onSubmit={view === 'login' ? handleLogin : handleRegister} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-2 px-1">
                <User size={12} /> Kullanıcı Adı
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500 transition-all outline-none bg-slate-50 text-sm font-medium"
                placeholder="isminiz"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-2 px-1">
                <Lock size={12} /> Şifre
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500 transition-all outline-none bg-slate-50 text-sm font-medium"
                placeholder="••••••••"
              />
            </div>

            {message.text && (
              <div className={`p-3 rounded-xl flex items-start gap-2 animate-in fade-in slide-in-from-top-1 ${
                message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'
              }`}>
                {message.type === 'success' ? <CheckCircle2 size={16} className="mt-0.5" /> : <AlertCircle size={16} className="mt-0.5" />}
                <span className="text-xs font-bold">{message.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !!socialLoading}
              className={`w-full text-white font-black py-4 px-4 rounded-xl transition-all flex items-center justify-center gap-2 shadow-xl active:scale-95 disabled:opacity-50 ${
                view === 'login' ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : (view === 'login' ? 'Sisteme Giriş Yap' : 'Kayıt Ol')}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          {view === 'login' && (
            <div className="space-y-3 pt-2">
              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-slate-100"></div>
                <span className="flex-shrink mx-4 text-slate-400 text-[10px] font-bold uppercase tracking-widest">veya</span>
                <div className="flex-grow border-t border-slate-100"></div>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={handleGoogleLogin}
                  disabled={!!socialLoading || loading}
                  className="flex items-center justify-center gap-2 bg-white border border-slate-200 text-slate-600 font-bold py-2.5 rounded-xl hover:bg-slate-50 transition-all active:scale-95 disabled:opacity-50 text-xs"
                >
                  {socialLoading === 'google' ? <Loader2 className="animate-spin" size={14} /> : (
                    <svg className="w-4 h-4" viewBox="0 0 24 24"><path fill="#EA4335" d="M12.48 10.92v3.28h7.84c-.24 1.84-.92 3.32-2.12 4.4-1.2 1.2-3.08 2.2-5.72 2.2-4.6 0-8.24-3.72-8.24-8.32s3.64-8.32 8.24-8.32c2.48 0 4.28.96 5.56 2.24l2.32-2.32C18.6 2.24 15.84 1 12.48 1 6.48 1 1.64 5.84 1.64 11.84s4.84 10.84 10.84 10.84c3.24 0 5.68-1.08 7.6-3.08 2-2 2.64-4.8 2.64-7.16 0-.48-.04-.92-.12-1.32h-7.52z"/></svg>
                  )}
                  Google
                </button>

                <button
                  onClick={handleLinkedinLogin}
                  disabled={!!socialLoading || loading}
                  className="flex items-center justify-center gap-2 bg-[#0077B5] text-white font-bold py-2.5 rounded-xl hover:bg-[#006399] transition-all active:scale-95 disabled:opacity-50 text-xs"
                >
                  {socialLoading === 'linkedin' ? <Loader2 className="animate-spin" size={14} /> : (
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
                  )}
                  LinkedIn
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="bg-slate-50 border-t border-slate-100 p-6 text-center text-[10px] font-black uppercase tracking-widest text-slate-500">
          {view === 'login' ? 'Hesabınız yok mu?' : 'Zaten üye misiniz?'}
          <button
            onClick={() => {
              setView(view === 'login' ? 'register' : 'login');
              setMessage({ type: '', text: '' });
              setUsername('');
              setPassword('');
            }}
            className={`ml-2 transition-colors ${view === 'login' ? 'text-indigo-600 hover:text-indigo-800' : 'text-emerald-600 hover:text-emerald-800'}`}
          >
            {view === 'login' ? 'ÜCRETSİZ KAYDOL' : 'GİRİŞ YAP'}
          </button>
        </div>
      </div>
      
      <div className="mt-8 text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 flex items-center gap-2">
          <Sparkles size={10} className="text-indigo-400" /> KoçumBenim v3.0 AI
      </div>
    </div>
  );
}