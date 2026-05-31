import { useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';
import { Mail } from '../types';

export const useMails = () => {
  const { user, session } = useAuthStore();

  const fetchMails = useCallback(async (): Promise<Mail[]> => {
    if (!user) return [];
    const { data, error } = await supabase
      .from('mails')
      .select('*')
      .eq('user_id', user.id)
      .order('received_at', { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return data as Mail[];
  }, [user]);

  const syncGmail = useCallback(async (): Promise<number> => {
    if (!user || !session) throw new Error('ログインが必要です');

    // Supabase Auth の provider_token（Google OAuth アクセストークン）を取得
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !sessionData.session) {
      throw new Error('セッションが無効です。再ログインしてください。');
    }
    const providerToken = sessionData.session.provider_token;

    if (!providerToken) {
      throw new Error('Googleアカウントのトークンがありません。再ログインしてください。');
    }

    const { data, error } = await supabase.functions.invoke('gmail-fetch', {
      body: { provider_token: providerToken, max_results: 20 },
    });

    if (error) throw new Error(error.message);
    return (data as { inserted: number }).inserted;
  }, [user, session]);

  const markRead = useCallback(async (id: string): Promise<void> => {
    if (!user) throw new Error('認証が必要です');
    const { error } = await supabase
      .from('mails')
      .update({ is_read: true })
      .eq('id', id)
      .eq('user_id', user.id);
    if (error) throw new Error(error.message);
  }, [user]);

  const markReplied = useCallback(async (id: string): Promise<void> => {
    if (!user) throw new Error('認証が必要です');
    const { error } = await supabase
      .from('mails')
      .update({ is_replied: true, requires_reply: false })
      .eq('id', id)
      .eq('user_id', user.id);
    if (error) throw new Error(error.message);
  }, [user]);

  const analyzeMail = useCallback(async (mailId: string): Promise<void> => {
    if (!user) throw new Error('認証が必要です');
    const { error } = await supabase.functions.invoke('analyze-mail', {
      body: { mail_id: mailId },
    });
    if (error) throw new Error(error.message);
  }, [user]);

  return { fetchMails, syncGmail, markRead, markReplied, analyzeMail };
};
