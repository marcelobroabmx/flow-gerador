
import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ChatSection from './components/ChatSection';
import MediaSection from './components/MediaSection';
import LiveSection from './components/LiveSection';
import TTSSection from './components/TTSSection';
import TikTokSection from './components/TikTokSection';
import AuthSection from './components/AuthSection';
import { AppView } from './types';
import { supabase } from './services/supabase';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [session, setSession] = useState<any>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    // Verificar sessão inicial
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setIsInitializing(false);
    });

    // Escutar mudanças na autenticação
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const renderContent = () => {
    switch (currentView) {
      case AppView.DASHBOARD:
        return (
          <div className="max-w-5xl mx-auto py-8 px-6 overflow-y-auto h-full custom-scrollbar pb-20">
            <header className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight leading-tight">
                    <span className="gemini-text-gradient">Gerador viral para TikTok Shop</span>
                  </h1>
                  <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                    <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest">Proteção RLS Ativa</span>
                  </div>
                </div>
                <p className="text-slate-400 text-sm md:text-base font-medium">Conectado como: <span className="text-indigo-400">{session?.user?.email}</span></p>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={handleLogout}
                  className="glass px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-red-400 hover:border-red-500/30 transition-all"
                >
                  Sair
                </button>
              </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-12">
              <button 
                onClick={() => setCurrentView(AppView.TIKTOK)}
                className="col-span-1 md:col-span-2 glass p-6 md:p-8 rounded-[2rem] text-left hover:border-indigo-500/50 transition-all group relative overflow-hidden border-2 border-indigo-500/10"
              >
                <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:scale-110 transition-transform duration-500">
                  <i className="fa-solid fa-shopping-bag text-[8rem]"></i>
                </div>
                <div className="relative z-10 flex flex-col md:flex-row md:items-center gap-6">
                  <div className="w-14 h-14 md:w-16 md:h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-2xl group-hover:rotate-3 transition-transform">
                    <i className="fa-solid fa-clapperboard text-2xl"></i>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                       <h3 className="text-2xl font-black italic">Criador TikTok Shop</h3>
                       <span className="bg-indigo-500 text-white text-[8px] font-black px-1.5 py-0.5 rounded tracking-widest uppercase">Popular</span>
                    </div>
                    <p className="text-slate-400 text-xs md:text-sm leading-relaxed max-w-lg">
                      Transforme fotos ou vídeos de produtos em anúncios verticais de 8s. Análise de mídia avançada com ganchos virais e proteção de copyright.
                    </p>
                  </div>
                  <div className="hidden lg:block text-slate-700 group-hover:text-indigo-500 transition-colors">
                     <i className="fa-solid fa-chevron-right text-xl"></i>
                  </div>
                </div>
              </button>

              <button 
                onClick={() => setCurrentView(AppView.CHAT)}
                className="glass p-5 rounded-2xl text-left hover:border-indigo-500/30 transition-all group border border-slate-800"
              >
                <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center mb-4 text-indigo-400">
                  <i className="fa-solid fa-search text-lg"></i>
                </div>
                <h3 className="text-base font-bold mb-1">Chat & Pesquisa</h3>
                <p className="text-slate-400 text-[11px]">Respostas em tempo real com Pesquisa Google.</p>
              </button>

              <button 
                onClick={() => setCurrentView(AppView.MEDIA)}
                className="glass p-5 rounded-2xl text-left hover:border-purple-500/30 transition-all group border border-slate-800"
              >
                <div className="w-10 h-10 bg-purple-600/20 rounded-xl flex items-center justify-center mb-4 text-purple-400">
                  <i className="fa-solid fa-photo-film text-lg"></i>
                </div>
                <h3 className="text-base font-bold mb-1">Lab de Mídia</h3>
                <p className="text-slate-400 text-[11px]">Gere imagens e vídeos cinematográficos.</p>
              </button>

              <button 
                onClick={() => setCurrentView(AppView.LIVE)}
                className="glass p-5 rounded-2xl text-left hover:border-blue-500/30 transition-all group border border-slate-800"
              >
                <div className="w-10 h-10 bg-blue-600/20 rounded-xl flex items-center justify-center mb-4 text-blue-400">
                  <i className="fa-solid fa-microphone-lines text-lg"></i>
                </div>
                <h3 className="text-base font-bold mb-1">Voz em Real</h3>
                <p className="text-slate-400 text-[11px]">Conversas verbais naturais com IA.</p>
              </button>

              <button 
                onClick={() => setCurrentView(AppView.TTS)}
                className="glass p-5 rounded-2xl text-left hover:border-pink-500/30 transition-all group border border-slate-800"
              >
                <div className="w-10 h-10 bg-pink-600/20 rounded-xl flex items-center justify-center mb-4 text-pink-400">
                  <i className="fa-solid fa-waveform-lines text-lg"></i>
                </div>
                <h3 className="text-base font-bold mb-1">Sintetizador</h3>
                <p className="text-slate-400 text-[11px]">Vozes de alta fidelidade para narração.</p>
              </button>
            </div>

            <div className="p-4 glass border-amber-500/10 rounded-2xl flex items-center gap-4">
               <i className="fa-solid fa-cloud-check text-amber-500 text-lg"></i>
               <p className="text-[11px] text-slate-400 leading-relaxed">
                  Sua conta está sincronizada. O <strong>Row Level Security (RLS)</strong> garante que apenas você possa acessar suas mídias e conversas.
               </p>
            </div>
          </div>
        );
      case AppView.CHAT:
        return <ChatSection />;
      case AppView.MEDIA:
        return <MediaSection />;
      case AppView.TIKTOK:
        return <TikTokSection />;
      case AppView.LIVE:
        return <LiveSection />;
      case AppView.TTS:
        return <TTSSection />;
      default:
        return null;
    }
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <div className="w-12 h-12 border-b-2 border-indigo-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!session) {
    return <AuthSection onAuthSuccess={() => {}} />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#020617] text-slate-100">
      <Sidebar currentView={currentView} onViewChange={setCurrentView} />
      <main className="flex-1 overflow-hidden relative h-full">
        <div className="absolute top-[-5%] right-[-5%] w-[40%] h-[40%] bg-indigo-600/5 blur-[120px] rounded-full -z-10 animate-pulse"></div>
        <div className="absolute bottom-[-5%] left-[-5%] w-[30%] h-[30%] bg-purple-600/5 blur-[100px] rounded-full -z-10"></div>
        {renderContent()}
      </main>
    </div>
  );
};

export default App;
