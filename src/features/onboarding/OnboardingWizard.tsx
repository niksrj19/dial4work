'use client';

import { useEffect, useRef, useState } from 'react';
import { Alert, Avatar, Button, ButtonLink, Card, Chip, Field, Input, cx } from '@/components/ui';
import { CameraIcon, CheckIcon, SpeakerIcon } from '@/components/ui/icons';
import { api } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { useAction } from '@/lib/hooks/useAction';
import { useT } from '@/lib/i18n/client';
import type { DictKey } from '@/lib/i18n/dictionaries';
import { pick } from '@/lib/i18n/pick';
import { PhoneInput } from '../account/AccountActions';
import { LinkPhoneForm } from '../auth/LinkPhoneForm';
import { LocationPicker } from '../search/LocationPicker';
import type { Agreement, Category, Me, Place, WorkerProfile } from '../types';
import { uploadProfilePhoto } from './photo-upload';
import { SkillPicker } from './SkillPicker';

const BANDS = ['lt1', '1-3', '3-5', '5-10', '10+'] as const;
const RADII = [5, 10, 20, 50] as const;
const TOTAL = 5;

/** Opens on the first step that is still missing, so a worker can stop and continue later. */
function firstOpenStep(me: Me, p: WorkerProfile): number {
  if (!me.name || !p.checklist.phoneVerified) return 1;
  if (!p.checklist.hasSkills) return 2;
  if (!p.checklist.hasExperience) return 3;
  if (!p.checklist.hasArea) return 4;
  if (!p.checklist.agreementAccepted || !p.checklist.phoneConsent) return 5;
  return 6;
}

export function OnboardingWizard(props: { me: Me; profile: WorkerProfile; categories: Category[]; states: Place[]; agreement: Agreement }) {
  const { t, lang } = useT();
  const [me, setMe] = useState(props.me);
  const [profile, setProfile] = useState(props.profile);
  const [step, setStep] = useState(() => firstOpenStep(props.me, props.profile));

  const [name, setName] = useState(me.name ?? '');
  // While phone verification is off the worker types their number here (no OTP).
  const askPhone = !me.phoneVerificationRequired;
  const [phone, setPhone] = useState((me.phone ?? '').replace(/^\+91/, ''));
  const allSkills = props.categories.flatMap((c) => c.skills ?? []);
  const [skillIds, setSkillIds] = useState<number[]>(profile.skills.map((s) => s.id));
  const [band, setBand] = useState(profile.experienceBand ?? '');
  const [radius, setRadius] = useState(profile.travelRadiusKm || 10);
  const [accept, setAccept] = useState(false);
  const [showPhone, setShowPhone] = useState(false);
  const [showPhoto, setShowPhoto] = useState(false);
  const [photoNote, setPhotoNote] = useState<string | null>(null);

  // After the last step the listing is switched on in the background: look again a few times
  // before saying anything is missing.
  const done = step > TOTAL;
  const [checking, setChecking] = useState(false);
  const recheck = useAction(async () => setProfile(await api<WorkerProfile>('/workers/me/profile')));
  useEffect(() => {
    if (!done || profile.isListed) return;
    let cancelled = false;
    setChecking(true);
    (async () => {
      for (let i = 0; i < 4 && !cancelled; i++) {
        await new Promise((r) => setTimeout(r, 800));
        const p = await api<WorkerProfile>('/workers/me/profile').catch(() => null);
        if (cancelled) return;
        if (p) setProfile(p);
        if (p?.isListed) break;
      }
      if (!cancelled) setChecking(false);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);
  const fileRef = useRef<HTMLInputElement>(null);

  const save = useAction(async (fn: () => Promise<unknown>) => {
    await fn();
    setStep((s) => s + 1);
    window.scrollTo({ top: 0 });
  });

  const photo = useAction(async (file: File) => {
    try {
      setMe(await uploadProfilePhoto(file));
      setPhotoNote(null);
    } catch (err) {
      setPhotoNote(err instanceof ApiError && err.code === 'STORAGE_NOT_CONFIGURED' ? t('onb.photoUnavailable') : err instanceof ApiError ? err.message : t('common.retry'));
    }
  });

  const speak = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    window.speechSynthesis.speak(u);
  };

  const header = step <= TOTAL && (
    <div className="mb-5 flex flex-col gap-3">
      <div className="flex items-center justify-between text-sm text-muted">
        <span>{t('onb.step', { n: step, total: TOTAL })}</span>
      </div>
      <div className="grid grid-cols-5 gap-1.5" aria-hidden>
        {Array.from({ length: TOTAL }, (_, i) => (
          <div key={i} className={cx('h-1.5 rounded-full', i < step ? 'bg-brand-600' : 'bg-stone-200')} />
        ))}
      </div>
    </div>
  );

  const back = step > 1 && step <= TOTAL && (
    <Button variant="ghost" onClick={() => setStep((s) => s - 1)}>{t('common.back')}</Button>
  );

  return (
    <div className="mx-auto max-w-lg">
      {header}

      {step === 1 && (
        <section className="flex flex-col gap-5">
          <h2 className="text-2xl font-bold">{t('onb.nameTitle')}</h2>
          <p className="-mt-3 text-muted">{t('onb.nameHint')}</p>
          <div className="flex flex-col items-center gap-3">
            <button type="button" onClick={() => fileRef.current?.click()} className="relative rounded-full" aria-label={me.photoUrl ? t('onb.changePhoto') : t('onb.addPhoto')}>
              {me.photoUrl ? (
                <Avatar src={me.photoUrl} name={me.name} size={120} />
              ) : (
                <span className="flex h-[120px] w-[120px] flex-col items-center justify-center gap-1 rounded-full border-2 border-dashed border-brand-600 bg-brand-50 text-brand-700">
                  <CameraIcon className="h-8 w-8" />
                  <span className="text-sm font-semibold">{t('onb.addPhoto')}</span>
                </span>
              )}
            </button>
            <input ref={fileRef} type="file" accept="image/*" capture="user" hidden onChange={(e) => e.target.files?.[0] && photo.run(e.target.files[0])} />
            <p className="text-center text-sm text-muted">{photo.pending ? t('common.loading') : photoNote ?? t('onb.photoTip')}</p>
          </div>
          <Field label={t('role.name')}>
            <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </Field>
          {askPhone && (
            <Field label={t('login.phone')} hint={t('onb.phoneHint')}>
              <PhoneInput value={phone} onChange={setPhone} />
            </Field>
          )}
          {!askPhone && !profile.checklist.phoneVerified && (
            // Verification switched on later: a number typed in earlier must be confirmed once.
            <Card className="flex flex-col gap-3">
              <p className="text-sm text-muted">{t('phone.why')}</p>
              <LinkPhoneForm
                onDone={({ user }) => {
                  setMe({ ...me, phone: user.phone, phoneVerified: true });
                  setProfile({ ...profile, checklist: { ...profile.checklist, phoneVerified: true } });
                }}
              />
            </Card>
          )}
          {save.error && <Alert>{save.error}</Alert>}
          <Button
            size="lg"
            full
            disabled={name.trim().length < 2 || (askPhone ? phone.length !== 10 : !profile.checklist.phoneVerified) || save.pending}
            onClick={() => save.run(async () => setMe(await api<Me>('/me', { method: 'PATCH', body: askPhone ? { name: name.trim(), phone } : { name: name.trim() } })))}
          >
            {t('common.next')}
          </Button>
        </section>
      )}

      {step === 2 && (
        <section className="flex flex-col gap-5">
          <h2 className="text-2xl font-bold">{t('onb.skillsTitle')}</h2>
          <p className="-mt-3 text-muted">{t('onb.skillsHint')}</p>
          {allSkills.length === 0 ? <Alert tone="info">{t('onb.noSkills')}</Alert> : <SkillPicker categories={props.categories} value={skillIds} onChange={setSkillIds} />}
          {save.error && <Alert>{save.error}</Alert>}
          {/* Pinned, so it stays reachable while the list scrolls. */}
          <div className="sticky bottom-0 -mx-1 flex flex-col gap-1 bg-ground px-1 pb-3 pt-2">
            <Button size="lg" full disabled={!skillIds.length || save.pending} onClick={() => save.run(async () => setProfile(await api<WorkerProfile>('/workers/me/skills', { method: 'PUT', body: { skillIds } })))}>
              {skillIds.length ? t('onb.nextCount', { n: skillIds.length }) : t('common.next')}
            </Button>
            {back}
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-bold">{t('onb.expTitle')}</h2>
          {BANDS.map((b) => (
            <button key={b} type="button" aria-pressed={band === b} onClick={() => setBand(b)} className={cx('flex h-16 items-center justify-between rounded-2xl border bg-white px-5 text-left text-lg font-semibold', band === b ? 'border-2 border-brand-600 bg-brand-50' : 'border-line')}>
              {t(`exp.${b}` as DictKey)}
              <span className={cx('h-6 w-6 rounded-full border-2', band === b ? 'border-[7px] border-brand-600' : 'border-stone-400')} />
            </button>
          ))}
          {save.error && <Alert>{save.error}</Alert>}
          <Button size="lg" full disabled={!band || save.pending} onClick={() => save.run(async () => setProfile(await api<WorkerProfile>('/workers/me/profile', { method: 'PUT', body: { experienceBand: band } })))}>
            {t('common.next')}
          </Button>
          {back}
        </section>
      )}

      {step === 4 && (
        <section className="flex flex-col gap-5">
          <h2 className="text-2xl font-bold">{t('onb.areaTitle')}</h2>
          <p className="-mt-3 text-muted">{t('onb.areaHint')}</p>
          <div className="flex flex-col gap-2">
            <span className="text-[15px] font-semibold">{t('onb.radius')}</span>
            <div className="grid grid-cols-4 gap-2">
              {RADII.map((r) => (
                <Chip key={r} active={radius === r} onClick={() => setRadius(r)}>{r} {t('common.km')}</Chip>
              ))}
            </div>
          </div>
          {save.error && <Alert>{save.error}</Alert>}
          <LocationPicker
            states={props.states}
            initial={{ stateId: profile.stateId ?? undefined, cityId: profile.cityId ?? undefined, areaId: profile.areaId ?? undefined }}
            submitLabel={t('common.next')}
            onPick={(p) => save.run(async () => setProfile(await api<WorkerProfile>('/workers/me/profile', { method: 'PUT', body: { areaId: p.areaId, travelRadiusKm: radius } })))}
          />
          {back}
        </section>
      )}

      {step === 5 && (
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">{t('onb.agreementTitle')}</h2>
            <Button variant="secondary" onClick={() => speak(props.agreement.summary.join('. '))}>
              <SpeakerIcon /> {t('onb.listen')}
            </Button>
          </div>
          <ol className="flex flex-col gap-2">
            {props.agreement.summary.map((line, i) => (
              <li key={i} className="flex gap-3 rounded-xl border border-line bg-white p-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{i + 1}</span>
                <span className="text-[15px]">{line}</span>
              </li>
            ))}
          </ol>
          <details className="rounded-xl bg-white p-3 text-sm">
            <summary className="cursor-pointer font-semibold text-brand-700">{t('onb.readFull')}</summary>
            <p className="mt-2 whitespace-pre-line text-muted">{props.agreement.content}</p>
          </details>
          {[
            { v: accept, set: setAccept, label: t('onb.acceptAgreement'), req: true },
            { v: showPhone, set: setShowPhone, label: t('onb.showPhone'), req: true },
            { v: showPhoto, set: setShowPhoto, label: t('onb.showPhoto'), req: false },
          ].map((c) => (
            <label key={c.label} className="flex min-h-12 items-center gap-3 text-[15px]">
              <input type="checkbox" checked={c.v} onChange={(e) => c.set(e.target.checked)} className="h-6 w-6 accent-brand-600" />
              <span>{c.label} <span className="text-sm text-muted">{c.req ? t('onb.required') : `(${t('common.optional')})`}</span></span>
            </label>
          ))}
          {save.error && <Alert>{save.error}</Alert>}
          <Button
            size="lg"
            full
            disabled={!accept || !showPhone || save.pending}
            onClick={() =>
              save.run(async () => {
                await api(`/agreements/${props.agreement.id}/accept`, { method: 'POST' });
                await api('/me/consents', { method: 'PUT', body: { consents: [{ purpose: 'show_phone', granted: true }, { purpose: 'show_photo', granted: showPhoto }] } });
                setProfile(await api<WorkerProfile>('/workers/me/profile'));
              })
            }
          >
            {t('onb.agree')}
          </Button>
          {back}
        </section>
      )}

      {step > TOTAL && (
        <section className="flex flex-col items-center gap-5 pt-6 text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-green-700"><CheckIcon className="h-10 w-10" /></span>
          <h2 className="text-2xl font-bold">{profile.isListed ? t('onb.liveTitle') : checking ? t('onb.goingLive') : t('onb.almostTitle')}</h2>
          <p className="text-muted">{t('onb.liveHint')}</p>
          <Card className="flex w-full items-center gap-3 text-left">
            <Avatar name={me.name} src={showPhoto ? me.photoUrl : null} size={56} />
            <div>
              <p className="font-bold">{me.name}</p>
              <p className="text-sm text-muted">{profile.skills.map((s) => pick(lang, s)).join(', ')}</p>
            </div>
          </Card>
          {!profile.isListed && !checking && (
            <>
              <Alert tone="info">{t('wh.notListed')}</Alert>
              <Button variant="secondary" disabled={recheck.pending} onClick={() => recheck.run()}>{t('onb.checkAgain')}</Button>
            </>
          )}
          <ButtonLink href="/worker" size="lg" full>{t('onb.goHome')}</ButtonLink>
        </section>
      )}
    </div>
  );
}
