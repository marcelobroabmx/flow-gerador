
import React, { useState, useRef, useEffect } from 'react';
import { GeminiService } from '../services/geminiService';
import { DatabaseService } from '../services/databaseService';
import { ChatMessage } from '../types';

const ChatSection: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadHistory = async () => {
      const history = await DatabaseService.getChatHistory();
      setMessages(history);
      setIsLoading(false);
    };
    loadHistory();
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMsg: ChatMessage = {
      role: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);
    
    // Persistir mensagem do usuário
    await DatabaseService.saveChatMessage(userMsg);

    try {
      const result = await GeminiService.chatWithSearch(input);
      const assistantMsg: ChatMessage = {
        role: 'assistant',
        text: result.text,
        sources: result.sources,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, assistantMsg]);
      
      // Persistir resposta da IA
      await DatabaseService.saveChatMessage(assistantMsg);
    } catch (err) {
      console.error(err);
      const errorMsg: ChatMessage = {
        role: 'assistant',
        text: "Desculpe, encontrei um erro. Por favor, verifique sua conexão e tente novamente.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto px-4">
      <div ref={scrollRef} className="flex-1 overflow-y-auto py-8 space-y-6 custom-scrollbar">
        {isLoading ? (
          <div className="h-full flex items-center justify-center">
             <i className="fa-solid fa-circle-notch animate-spin text-3xl text-indigo-500"></i>
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center">
              <i className="fa-solid fa-search text-2xl text-slate-400"></i>
            </div>
            <div>
              <h2 className="text-2xl font-bold">Chat Inteligente com Pesquisa</h2>
              <p className="text-slate-400 max-w-sm mx-auto mt-2">
                Pergunte qualquer coisa! Suas conversas são salvas automaticamente na sua conta.
              </p>
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-5 py-4 ${
                msg.role === 'user' ? 'bg-indigo-600 text-white shadow-lg' : 'glass text-slate-200 shadow-xl'
              }`}>
                <div className="text-[10px] font-bold opacity-60 mb-2 flex items-center gap-2 uppercase tracking-widest">
                  <i className={`fa-solid ${msg.role === 'user' ? 'fa-user' : 'fa-robot'}`}></i>
                  {msg.role === 'user' ? 'Você' : 'Assistente IA'}
                </div>
                <div className="whitespace-pre-wrap leading-relaxed text-sm">{msg.text}</div>
                
                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-700/50">
                    <div className="text-[9px] font-black text-indigo-400 uppercase tracking-wider mb-2">Fontes Verificadas</div>
                    <div className="flex flex-wrap gap-2">
                      {msg.sources.map((source, sIdx) => (
                        <a 
                          key={sIdx} 
                          href={source.uri} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-[10px] bg-slate-800/50 hover:bg-slate-700 px-3 py-1.5 rounded-lg border border-slate-700 flex items-center gap-2 transition-colors"
                        >
                          <i className="fa-solid fa-link text-[8px]"></i>
                          {source.title.length > 25 ? source.title.substring(0, 25) + '...' : source.title}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
        {isTyping && (
          <div className="flex justify-start">
            <div className="glass px-5 py-4 rounded-2xl flex gap-1 shadow-lg">
              <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></span>
              <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce delay-100"></span>
              <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce delay-200"></span>
            </div>
          </div>
        )}
      </div>

      <div className="py-6">
        <form onSubmit={handleSend} className="relative group">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pesquise algo ou peça uma análise de tendência..."
            className="w-full glass bg-slate-900/50 border-slate-800 rounded-2xl py-5 pl-6 pr-24 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition-all shadow-2xl group-hover:border-slate-700"
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="absolute right-3 top-3 bottom-3 px-6 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:opacity-50 text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center gap-2 transition-all shadow-lg"
          >
            <span>Enviar</span>
            <i className="fa-solid fa-paper-plane"></i>
          </button>
        </form>
        <p className="text-[9px] text-slate-600 mt-3 text-center uppercase tracking-[0.2em] font-bold">
           Inteligência Fundamentada com Pesquisa Google
        </p>
      </div>
    </div>
  );
};

export default ChatSection;
