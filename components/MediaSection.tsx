
import React, { useState, useEffect } from 'react';
import { GeminiService } from '../services/geminiService';
import { DatabaseService } from '../services/databaseService';
import { MediaItem } from '../types';

const MediaSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'image' | 'video'>('image');
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<"1:1" | "16:9" | "9:16">("1:1");
  const [history, setHistory] = useState<MediaItem[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [loadingMsg, setLoadingMsg] = useState('');

  useEffect(() => {
    const loadHistory = async () => {
      const items = await DatabaseService.getMediaHistory();
      setHistory(items);
      setIsLoadingHistory(false);
    };
    loadHistory();
  }, []);

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setLoadingMsg(activeTab === 'image' ? 'Processando algoritmos visuais...' : 'Renderizando vídeo cinematográfico...');

    try {
      if (activeTab === 'video') {
        const hasKey = await (window as any).aistudio.hasSelectedApiKey();
        if (!hasKey) {
          await (window as any).aistudio.openSelectKey();
        }
      }

      let url = '';
      if (activeTab === 'image') {
        url = await GeminiService.generateImage(prompt, aspectRatio);
      } else {
        url = await GeminiService.generateVideo(prompt);
      }

      const newItemData: Omit<MediaItem, 'id'> = {
        type: activeTab,
        url,
        prompt,
        timestamp: new Date()
      };

      // Salvar no Banco
      await DatabaseService.saveMediaItem(newItemData);
      
      // Recarregar histórico para pegar o ID correto
      const updatedHistory = await DatabaseService.getMediaHistory();
      setHistory(updatedHistory);
      
      setPrompt('');
    } catch (err) {
      console.error(err);
      alert("Falha na geração. Verifique os detalhes no console.");
    } finally {
      setIsGenerating(false);
      setLoadingMsg('');
    }
  };

  return (
    <div className="max-w-6xl mx-auto h-full overflow-y-auto px-4 py-8 custom-scrollbar">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Controles */}
        <div className="lg:w-1/3 space-y-6">
          <div className="glass p-6 rounded-[2rem] space-y-6 shadow-2xl border-white/5">
            <div className="flex p-1.5 bg-slate-900 rounded-2xl border border-slate-800">
              <button
                onClick={() => setActiveTab('image')}
                className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                  activeTab === 'image' ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                Gerar Imagem
              </button>
              <button
                onClick={() => setActiveTab('video')}
                className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                  activeTab === 'video' ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                Gerar Vídeo
              </button>
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">Descrição Criativa</label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={activeTab === 'image' ? "Descreva a imagem perfeita..." : "Descreva a cena cinematográfica..."}
                className="w-full h-36 glass bg-slate-950/40 border-slate-800 rounded-2xl p-4 text-sm focus:ring-2 focus:ring-indigo-500/30 resize-none transition-all placeholder:text-slate-700"
              />
            </div>

            {activeTab === 'image' && (
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">Formato de Saída</label>
                <div className="grid grid-cols-3 gap-2">
                  {(["1:1", "16:9", "9:16"] as const).map(ratio => (
                    <button
                      key={ratio}
                      onClick={() => setAspectRatio(ratio)}
                      className={`py-2.5 rounded-xl text-[10px] font-bold border transition-all ${
                        aspectRatio === ratio
                          ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400'
                          : 'border-slate-800 text-slate-500 hover:border-slate-700'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={handleGenerate}
              disabled={!prompt.trim() || isGenerating}
              className="w-full py-5 gemini-gradient rounded-2xl font-black text-xs uppercase tracking-widest text-white shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:grayscale flex items-center justify-center gap-3"
            >
              {isGenerating ? (
                <i className="fa-solid fa-circle-notch animate-spin text-lg"></i>
              ) : (
                <i className={`fa-solid ${activeTab === 'image' ? 'fa-wand-magic-sparkles' : 'fa-clapperboard'}`}></i>
              )}
              <span>{isGenerating ? "Gerando..." : `Gerar ${activeTab === 'image' ? 'Imagem' : 'Vídeo'}`}</span>
            </button>
            
            {isGenerating && (
              <div className="bg-indigo-600/5 border border-indigo-500/20 p-4 rounded-2xl">
                <p className="text-[10px] text-indigo-400 text-center font-bold uppercase tracking-widest animate-pulse">
                  {loadingMsg}
                </p>
                {activeTab === 'video' && <p className="text-[8px] text-slate-500 text-center mt-2 uppercase">Geração ultra-realista requer processamento intenso.</p>}
              </div>
            )}
          </div>
        </div>

        {/* Galeria */}
        <div className="lg:flex-1 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black italic tracking-tight flex items-center gap-3">
              <i className="fa-solid fa-layer-group text-indigo-500"></i>
              Minha Coleção Cloud
            </h3>
            <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">Sincronizado via Supabase</span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-20">
            {isLoadingHistory ? (
              <div className="col-span-full py-20 flex flex-col items-center">
                 <i className="fa-solid fa-circle-notch animate-spin text-4xl text-indigo-500/20"></i>
              </div>
            ) : history.length === 0 ? (
              <div className="col-span-full py-32 glass rounded-[2.5rem] flex flex-col items-center justify-center text-slate-600 border-dashed border-2 border-slate-800/50">
                <i className="fa-solid fa-cloud-arrow-up text-5xl mb-6 opacity-20"></i>
                <p className="font-bold uppercase tracking-widest text-xs">Suas criações aparecerão aqui</p>
              </div>
            ) : (
              history.map(item => (
                <div key={item.id} className="glass rounded-3xl overflow-hidden group border border-white/5 hover:border-indigo-500/30 transition-all shadow-2xl relative">
                  <div className="aspect-square relative bg-slate-950 flex items-center justify-center">
                    {item.type === 'image' ? (
                      <img src={item.url} alt={item.prompt} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    ) : (
                      <video src={item.url} controls className="w-full h-full object-contain" />
                    )}
                    <div className="absolute top-4 left-4 z-20">
                       <span className="bg-black/60 backdrop-blur-xl px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest text-indigo-400 border border-white/10 shadow-xl">
                          {item.type === 'image' ? 'Imagem' : 'Vídeo'}
                       </span>
                    </div>
                  </div>
                  <div className="p-5 bg-gradient-to-b from-transparent to-slate-950/50">
                    <p className="text-[11px] text-slate-300 font-medium leading-relaxed italic line-clamp-2">"{item.prompt}"</p>
                    <div className="mt-3 flex items-center justify-between opacity-40 group-hover:opacity-100 transition-opacity">
                       <span className="text-[8px] font-black text-slate-500 uppercase">{item.timestamp.toLocaleDateString()}</span>
                       <button onClick={() => window.open(item.url)} className="text-[9px] font-black text-indigo-400 uppercase tracking-widest hover:text-white transition-colors">Abrir Original</button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MediaSection;
