
import { GoogleGenAI, GenerateContentResponse, Modality, Type } from "@google/genai";

export function encode(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export class GeminiService {
  private static getAi() {
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  static async chatWithSearch(prompt: string) {
    const ai = this.getAi();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        systemInstruction: "Você é um assistente prestativo. Responda sempre em Português Brasileiro.",
      },
    });

    const sources: any[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks) {
      chunks.forEach((chunk: any) => {
        if (chunk.web) {
          sources.push({
            title: chunk.web.title,
            uri: chunk.web.uri
          });
        }
      });
    }

    return {
      text: response.text || "",
      sources
    };
  }

  static async generateImage(prompt: string, aspectRatio: "1:1" | "16:9" | "9:16" = "1:1") {
    const ai = this.getAi();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          aspectRatio,
        },
      },
    });

    const parts = response.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      if (part.inlineData?.data) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("Nenhuma imagem gerada");
  }

  static async analyzeMediaForVideo(base64Data: string, mimeType: string) {
    const ai = this.getAi();
    
    // Instruções de sistema robustas para o modelo Pro
    const systemInstruction = `Você é um especialista em Marketing Viral e E-commerce para TikTok Shop. Sua tarefa é analisar mídias (fotos ou vídeos) e criar um roteiro de alta conversão.

DIRETRIZES DE SEGURANÇA E QUALIDADE:
1. PROTEÇÃO DE BRANDING: O produto deve ser tratado com fidelidade 1:1. Não mude cores ou logotipos.
2. ORIGINALIDADE: Evite cópia de rostos ou vozes protegidas. Descreva modelos similares, mas originais, para evitar strikes de direitos autorais.
3. ESTRUTURA VIRAL: Todo roteiro deve seguir: Gancho Impactante (0-3s), Demonstração de Benefício, Escassez/Prova Social e Chamada para Ação (CTA).
4. QUALIDADE VISUAL: O prompt gerado deve instruir a IA de vídeo a produzir movimentos cinematográficos, iluminação profissional e ausência total de artefatos visuais ou bugs.

O resultado deve ser em Português Brasileiro nativo e seguir este formato:
"Aqui está uma proposta original de prompt e roteiro focado em conversão para TikTok Shop:

PROMPT VISUAL: [Prompt detalhado para geração de vídeo]
ROTEIRO DE NARRAÇÃO: [Texto para o sintetizador de voz]"`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview', // Upgrade para o Pro para melhor análise multimodal
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  data: base64Data,
                  mimeType: mimeType
                }
              },
              {
                text: "Analise esta mídia e gere o prompt visual e o roteiro de narração conforme as suas instruções de sistema."
              }
            ]
          }
        ],
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.7,
        },
      });

      return response.text || "Não foi possível gerar a análise. Tente novamente.";
    } catch (error: any) {
      console.error("Erro na análise Gemini:", error);
      if (error.message?.includes("413") || error.message?.includes("too large")) {
        throw new Error("O arquivo de mídia é muito grande para análise direta. Tente uma versão menor.");
      }
      throw error;
    }
  }

  static async generateVideo(prompt: string, model: 'veo-3.1-fast-generate-preview' | 'veo-3.1-generate-preview' = 'veo-3.1-fast-generate-preview', aspectRatio: '16:9' | '9:16' = '16:9') {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    let operation = await ai.models.generateVideos({
      model: model,
      prompt: prompt,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: aspectRatio
      }
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("Link de download do vídeo não encontrado.");
    
    const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    if (!response.ok) throw new Error("Erro ao baixar o vídeo gerado.");
    
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  }

  static async textToSpeech(text: string, voiceName: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr' = 'Kore') {
    const ai = this.getAi();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("Áudio não gerado");
    return base64Audio;
  }
}
