import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import type { RequestMessage } from '@campus/shared';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { cn, formatTime } from '../lib/utils';
import { Button } from './ui/Button';
import { Input } from './ui/Field';

interface RequestChatProps {
  messages: RequestMessage[];
  disabled?: boolean;
  onSend: (message: string) => Promise<unknown>;
}

export function RequestChat({ messages, disabled, onSend }: RequestChatProps) {
  const { user } = useAuth();
  const toast = useToast();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages.length]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const message = text.trim();
    if (!message || sending) return;
    setSending(true);
    try {
      await onSend(message);
      setText('');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Message could not be sent.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <div className="max-h-72 space-y-3 overflow-y-auto rounded-xl bg-canvas p-3">
        {messages.length === 0 && (
          <p className="py-6 text-center text-sm text-muted">
            No messages yet. Messages are only visible to you and the responding team.
          </p>
        )}
        {messages.map((message) => {
          const own = message.sender.id === user?.id;
          return (
            <div key={message.id} className={cn('flex', own ? 'justify-end' : 'justify-start')}>
              <div
                className={cn(
                  'max-w-[85%] rounded-2xl px-3.5 py-2 text-sm shadow-sm',
                  own ? 'bg-brand-600 text-white' : 'bg-surface text-ink ring-1 ring-line',
                )}
              >
                <p className={cn('mb-0.5 text-[11px] font-medium', own ? 'text-white/75' : 'text-muted')}>
                  {own ? 'You' : `${message.sender.name} · ${message.sender.role}`}
                </p>
                <p className="whitespace-pre-wrap break-words">{message.message}</p>
                <p className={cn('mt-1 text-[10px]', own ? 'text-white/60' : 'text-muted/70')}>
                  {formatTime(message.at)}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={submit} className="mt-3 flex items-end gap-2">
        <div className="flex-1">
          <Input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Send a message to the responding team..."
            aria-label="Message"
            maxLength={1000}
            disabled={disabled || sending}
          />
        </div>
        <Button
          type="submit"
          loading={sending}
          disabled={disabled || !text.trim()}
          icon={<Send className="h-4 w-4 rtl:rotate-180" aria-hidden />}
          aria-label="Send message"
        >
          Send
        </Button>
      </form>
    </div>
  );
}
