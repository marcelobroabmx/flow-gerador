
import React, { useState, useRef } from 'react';
import { GeminiService } from '../services/geminiService';
import { DatabaseService } from '../services/databaseService';

const TikTokSection: React.FC = () => {
  const [selectedMedia, setSelectedMedia] = useState<string | null>(null);
  const [mediaMime, setMediaMime] = useState<string>('');
  const [mediaType, setMediaType] = useState<'image' | 'video' | null>(null);
  const [generatedPrompt, setGeneratedPrompt] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Limite de 15MB para garantir que o base64 não exceda limites de API/Payload
      if (file.size > 15 * 1024 * 1024) {
        alert("O arquivo é muito grande (máximo 15MB). Por favor, use um arquivo menor para análise.");
        return;
      }

      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');
      
      if (!isVideo && !isImage) {
        alert("Por favor, selecione uma imagem ou um vídeo.");
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        setSelectedMedia(base64String);
        setMediaMime(file.type);
        setMediaType(isVideo ? 'video' : 'image');
        setVideoUrl(null);
        setGeneratedPrompt('');
        setCopied(false);
      };
      reader.onerror = () => {
        alert("Erro ao ler o arquivo selecionado.");
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeMedia = async () => {
    if (!selectedMedia) return;
    setIsAnalyzing(true);
    setGeneratedPrompt('');
    
    try {
      const prompt = await GeminiService.analyzeMediaForVideo(selectedMedia, mediaMime);
      setGeneratedPrompt(prompt);
      setCopied(false);
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Falha na análise da mídia. Tente um arquivo menor ou uma imagem.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const generateVideo = async () => {
    if (!generatedPrompt) return;
    setIsGenerating(true);
    try {
      const hasKey = await (window as any).aistudio.hasSelectedApiKey();
      if (!hasKey) {
        await (window as any).aistudio.openSelectKey();
      }
      // Extrair apenas a parte do prompt visual do texto gerado, se possível
      const visualPromptMatch = generatedPrompt.match(/PROMPT VISUAL: (.*?)(\n|$)/i);
      const cleanPrompt = visualPromptMatch ? visualPromptMatch[1] : generatedPrompt;

      const url = await GeminiService.generateVideo(cleanPrompt, 'veo-3.1-generate-preview', '9:16');
      setVideoUrl(url);

      // Salvar no Banco de Dados Cloud
      await DatabaseService.saveMediaItem({
        type: 'video',
        url: url,
        prompt: `TikTok Shop: ${cleanPrompt.substring(0, 100)}...`,
        timestamp: new Date()
      });

    } catch (err) {
      console.error(err);
      alert("Falha na renderização do vídeo cinematográfico.");
    } finally {
      setIsGenerating(false);
    }
  };

  const copyPrompt = () => {
    if (generatedPrompt) {
      navigator.clipboard.writeText(generatedPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="max-w-6xl mx-auto h-full overflow-y-auto py-8 px-6 custom-scrollbar pb-24 text-slate-100">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="bg-indigo-500/10 text-indigo-400 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border border-indigo-500/20">
              Cloud Persistence Active
            </span>
            <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border border-emerald-500/20 animate-pulse">
              Gemini 3 Pro Multimodal
            </span>
          </div>
          <h2 className="text-4xl font-black tracking-tighter">
            Criador <span className="gemini-text-gradient italic text-white">TikTok Shop</span>
          </h2>
          <p className="text-slate-400 mt-1 text-sm font-medium">
            Propostas salvas automaticamente na sua galeria Cloud.
          </p>
        </div>
        
        <div className="hidden md:flex flex-col items-end text-right">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-0.5">Qualidade Premium</div>
          <div className="text-indigo-400 font-mono text-xs italic">Análise Multimodal Ativa</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Lado Esquerdo */}
        <div className="lg:col-span-7 space-y-6">
          
          <section className="glass rounded-[2.5rem] p-8 shadow-2xl relative border-white/5 overflow-hidden group">
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-black text-xs shadow-lg shadow-indigo-600/20">1</div>
                <h3 className="text-xl font-black italic tracking-tight">Referência UGC</h3>
              </div>

              <div 
                onClick={() => fileInputRef.current?.click()}
                className={`aspect-video rounded-3xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all duration-500 ${
                  selectedMedia 
                  ? 'border-indigo-500 bg-indigo-500/5' 
                  : 'border-slate-800 hover:border-indigo-500/30 bg-slate-950/40'
                }`}
              >
                {selectedMedia ? (
                  mediaType === 'image' ? (
                    <img src={`data:${mediaMime};base64,${selectedMedia}`} className="w-full h-full object-contain p-4 rounded-3xl" />
                  ) : (
                    <div className="flex flex-col items-center gap-4 text-center">
                       <i className="fa-solid fa-video-circle-check text-6xl text-indigo-400 animate-pulse"></i>
                       <span className="text-sm font-bold text-slate-300 uppercase tracking-widest">Vídeo Carregado</span>
                       <span className="text-[10px] text-slate-600 px-8 uppercase font-bold">Pronto para análise profunda</span>
                    </div>
                  )
                ) : (
                  <div className="text-center group">
                    <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-slate-800 group-hover:border-indigo-500/50 transition-all">
                      <i className="fa-solid fa-cloud-arrow-up text-2xl text-slate-600 group-hover:text-indigo-400 transition-colors"></i>
                    </div>
                    <span className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] block">Arraste Produto ou Vídeo</span>
                    <span className="text-[9px] text-slate-700 mt-2 uppercase tracking-widest italic font-bold">Máximo 15MB para análise otimizada</span>
                  </div>
                )}
                <input type="file" ref={fileInputRef} onChange={handleMediaUpload} className="hidden" accept="image/*,video/*" />
              </div>

              <button
                onClick={analyzeMedia}
                disabled={!selectedMedia || isAnalyzing}
                className="w-full mt-6 py-5 bg-white text-slate-950 hover:bg-indigo-50 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-3 disabled:opacity-30 shadow-2xl"
              >
                {isAnalyzing ? (
                  <i className="fa-solid fa-wand-magic-sparkles animate-spin text-lg"></i>
                ) : (
                  <i className="fa-solid fa-sparkles text-lg"></i>
                )}
                <span>{isAnalyzing ? "Processando Mídia..." : "Analisar com Gemini 3 Pro"}</span>
              </button>
            </div>
          </section>

          {generatedPrompt && (
            <section className="glass rounded-[2.5rem] p-8 shadow-2xl border-purple-500/10 animate-in fade-in slide-in-from-bottom-4 duration-700">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-purple-600 flex items-center justify-center text-white font-black text-xs shadow-lg shadow-purple-600/20">2</div>
                  <h3 className="text-xl font-black italic tracking-tight">Estratégia TikTok Shop</h3>
                </div>
                <button 
                  onClick={copyPrompt}
                  className={`flex items-center gap-3 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl ${
                    copied ? 'bg-emerald-600 text-white' : 'bg-indigo-600 text-white hover:bg-indigo-500 border border-indigo-400/30'
                  }`}
                >
                  <i className={`fa-solid ${copied ? 'fa-check' : 'fa-copy'}`}></i>
                  {copied ? 'Copiado' : 'Copiar'}
                </button>
              </div>

              <div className="bg-slate-950/60 rounded-2xl p-6 border border-slate-800 text-[11px] text-slate-300 font-sans leading-relaxed mb-6 max-h-80 overflow-y-auto custom-scrollbar italic shadow-inner">
                <div className="whitespace-pre-wrap">{generatedPrompt}</div>
              </div>

              <button
                onClick={generateVideo}
                disabled={isGenerating}
                className="w-full py-6 gemini-gradient text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-2xl hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-4 disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <i className="fa-solid fa-clapperboard animate-bounce text-xl"></i>
                    <span>Gerando Vídeo Veo...</span>
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-play-circle text-xl"></i>
                    <span>Produzir Vídeo Original</span>
                  </>
                )}
              </button>
            </section>
          )}
        </div>

        {/* Lado Direito - Mock Mobile */}
        <div className="lg:col-span-5">
          <div className="sticky top-4 flex flex-col items-center">
            <div className="w-full max-w-[320px] aspect-[9/16] bg-slate-950 rounded-[3rem] border-[12px] border-slate-900 shadow-[0_0_80px_rgba(79,70,229,0.1)] relative overflow-hidden ring-1 ring-white/10">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-28 h-6 bg-slate-900 rounded-b-2xl z-30"></div>
              
              <div className="absolute inset-0 z-10">
                {videoUrl ? (
                  <video src={videoUrl} autoPlay loop muted playsInline className="w-full h-full object-cover animate-in fade-in zoom-in-95 duration-1000" />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-12 text-center space-y-6 bg-slate-950">
                    <div className="w-20 h-20 rounded-full bg-slate-900 flex items-center justify-center border border-slate-800">
                       <i className="fa-solid fa-mobile-screen text-4xl text-slate-800"></i>
                    </div>
                    <div>
                       <p className="text-[9px] font-black text-slate-700 uppercase tracking-[0.4em] mb-2">Monitor de Prévia</p>
                       <div className="h-0.5 w-12 bg-slate-900 mx-auto rounded-full"></div>
                    </div>
                  </div>
                )}
              </div>

              {isGenerating && (
                <div className="absolute inset-0 bg-slate-950/95 z-40 flex flex-col items-center justify-center p-10 text-center backdrop-blur-2xl">
                  <div className="relative mb-8">
                    <div className="w-20 h-20 border-t-2 border-indigo-500 rounded-full animate-spin"></div>
                  </div>
                  <h4 className="font-black text-lg text-white uppercase tracking-[0.2em]">Renderizando</h4>
                  <p className="text-[10px] text-slate-500 leading-relaxed mt-4 px-4 font-bold uppercase tracking-widest">
                    A geração de vídeo de alta fidelidade pode levar alguns minutos...
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TikTokSection;
