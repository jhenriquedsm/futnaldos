'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { updateMyProfile } from '@/app/actions/profile';
import { AvatarEditor } from '@/components/ui/AvatarEditor';
import { useToast } from '@/components/ui/ToastProvider';
import { normalizeAvatarConfig } from '@/lib/domain/avatar';
import type {
  AvatarConfig,
  PlayerPosition,
  Profile,
} from '@/types/database';

const POSITIONS: Array<{ id: PlayerPosition; label: string }> = [
  { id: 'GOL', label: '🧤 GOL' },
  { id: 'ZAG', label: '🛡️ ZAG' },
  { id: 'LAT', label: '🏃 LAT' },
  { id: 'MEI', label: '🎯 MEI' },
  { id: 'ATA', label: '⚡ ATA' },
  { id: 'CORINGA', label: '🔄 CORINGA' },
];

interface ProfileEditorFormProps {
  profile: Profile;
  redirectAfterSave?: string;
  submitLabel?: string;
}

export function ProfileEditorForm({
  profile,
  redirectAfterSave,
  submitLabel = '💾 Salvar Personagem',
}: ProfileEditorFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const [displayName, setDisplayName] = useState(profile.display_name);
  const [nickname, setNickname] = useState(profile.nickname);
  const [position, setPosition] = useState<PlayerPosition>(profile.position);
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(() =>
    normalizeAvatarConfig(profile.avatar_config)
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    startTransition(async () => {
      const res = await updateMyProfile({
        displayName,
        nickname,
        position,
        avatarConfig,
      });
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Erro ao salvar');
        return;
      }
      toast('✅ Perfil e avatar atualizados!', 'green');
      if (redirectAfterSave) {
        router.push(redirectAfterSave);
      }
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-extrabold uppercase text-[var(--text-secondary)]">
            Seu Nome
          </label>
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="fn-input"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-extrabold uppercase text-[var(--text-secondary)]">
            Apelido na Cartinha
          </label>
          <input
            type="text"
            required
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Ex: Canhotinha"
            className="fn-input"
          />
        </div>
      </div>

      <div>
        <div className="mb-2 text-xs font-extrabold uppercase text-[var(--text-secondary)]">
          Posição Preferida (influencia o peso do seu OVR!)
        </div>
        <div className="flex flex-wrap gap-2">
          {POSITIONS.map((pos) => (
            <button
              key={pos.id}
              type="button"
              onClick={() => setPosition(pos.id)}
              className={`fn-chip ${position === pos.id ? 'active' : ''}`}
            >
              {pos.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 text-xs font-extrabold uppercase text-[var(--text-secondary)]">
          Monte seu Avatar Arcade
        </div>
        <AvatarEditor value={avatarConfig} onChange={setAvatarConfig} />
      </div>

      {errorMsg && (
        <div className="rounded-xl border-2 border-[var(--fn-coral-500)] bg-[var(--fn-coral-100)] p-3 text-xs font-extrabold text-[var(--fn-coral-text)]">
          ✕ {errorMsg}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="fn-btn fn-btn-primary fn-btn-lg w-full sm:w-auto"
      >
        {isPending ? 'Salvando...' : submitLabel}
      </button>
    </form>
  );
}
