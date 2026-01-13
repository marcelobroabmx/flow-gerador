
import { supabase } from './supabase';
import { ChatMessage, MediaItem } from '../types';

export class DatabaseService {
  /**
   * Valida a identidade do usuário diretamente no servidor do Supabase.
   * Impede falsificação de ID no frontend.
   */
  private static async getVerifiedUser() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      console.error('Falha crítica de autenticação:', error?.message);
      return null;
    }
    return user;
  }

  static async saveChatMessage(message: ChatMessage) {
    const user = await this.getVerifiedUser();
    if (!user) return;

    const { error } = await supabase.from('chat_history').insert({
      user_id: user.id,
      role: message.role,
      text: message.text,
      sources: message.sources || [],
      timestamp: message.timestamp.toISOString()
    });

    if (error) {
      console.error('Erro de permissão RLS ao salvar chat:', error.message);
    }
  }

  static async getChatHistory(): Promise<ChatMessage[]> {
    const user = await this.getVerifiedUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('chat_history')
      .select('*')
      .eq('user_id', user.id) // Filtro de segurança explícito
      .order('timestamp', { ascending: true });

    if (error) {
      console.error('Erro ao recuperar histórico seguro:', error.message);
      return [];
    }

    return data.map(item => ({
      role: item.role,
      text: item.text,
      sources: item.sources,
      timestamp: new Date(item.timestamp)
    }));
  }

  static async saveMediaItem(item: Omit<MediaItem, 'id'>) {
    const user = await this.getVerifiedUser();
    if (!user) return;

    const { error } = await supabase.from('media_history').insert({
      user_id: user.id,
      type: item.type,
      url: item.url,
      prompt: item.prompt,
      timestamp: item.timestamp.toISOString()
    });

    if (error) {
      console.error('Erro de permissão RLS ao salvar mídia:', error.message);
    }
  }

  static async getMediaHistory(): Promise<MediaItem[]> {
    const user = await this.getVerifiedUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('media_history')
      .select('*')
      .eq('user_id', user.id) // Filtro de segurança explícito
      .order('timestamp', { ascending: false });

    if (error) {
      console.error('Erro ao recuperar galeria segura:', error.message);
      return [];
    }

    return data.map(item => ({
      id: item.id,
      type: item.type as 'image' | 'video',
      url: item.url,
      prompt: item.prompt,
      timestamp: new Date(item.timestamp)
    }));
  }
}
