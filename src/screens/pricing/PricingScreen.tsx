import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import {
  Button,
  ChoiceField,
  ConfirmPanel,
  Notice,
  ObjectPage,
  PlainPage,
  ProText,
  SegmentedControl,
  TextField,
  useBack,
} from '../../components';
import { radii, spacing, useTheme } from '../../theme';
import { DayPicker } from '../agenda/DayPicker';
import { amount, dateName } from '../finance/financeRules';
import { Money } from '../finance/Money';
import {
  chatText,
  priceProblem,
  pricingErrorMessage,
  type PricingError,
} from './pricingMessages';
import {
  applied,
  checkPrice,
  draftOf,
  samePricing,
  type ChatMode,
  type PriceChange,
  type PriceDraft,
  type PriceProblem,
  type Pricing,
  type PricingRole,
} from './pricingRules';

export interface PricingScreenProps {
  role: PricingRole;
  /** Objet de la dernière lecture ou du dernier enregistrement, sans le recopier ni changer de `key`. */
  pricing: Pricing;
  busy?: boolean;
  error?: PricingError;
  /** `base` est le tarif relu avant la modification. */
  onSave: (base: Pricing, change: PriceChange) => void;
  onReload: () => void;
  onBack: () => void;
}

type Step = 'view' | 'edit' | 'review';

/** Prix de la consultation pour un professionnel, accès aux messages pour un référent. */
export function PricingScreen({
  role,
  pricing,
  busy = false,
  error,
  onSave,
  onReload,
  onBack,
}: PricingScreenProps) {
  const now = Date.now();
  const [step, setStep] = useState<Step>('view');
  const [base, setBase] = useState(pricing);
  const [draft, setDraft] = useState<PriceDraft>(() => draftOf(pricing, now));
  const [chat, setChat] = useState<ChatMode>(pricing.chat);
  const [checked, setChecked] = useState(false);
  const [sent, setSent] = useState<PriceChange>();
  const [saved, setSaved] = useState(false);

  // Une nouvelle lecture confirme l'envoi, ou montre que les conditions ont changé ailleurs.
  useEffect(() => {
    if (pricing === base) return;
    const confirmed = !!sent && applied(sent, pricing);
    if (confirmed) {
      setSaved(true);
      setStep('view');
    }
    if (step === 'view' || confirmed) setBase(pricing);
    setSent(undefined);
  }, [pricing]);
  useEffect(() => {
    if (error && !busy) setStep((value) => (value === 'review' ? 'edit' : value));
  }, [error, busy]);

  const professional = role === 'PROFESSIONAL';
  const moved = step !== 'view' && !samePricing(base, pricing);
  const outcome = checkPrice(draft, base, now);
  const change: PriceChange | undefined = professional
    ? 'change' in outcome
      ? outcome.change
      : undefined
    : { chat };
  const unchanged = !!change && applied(change, base);

  const view = useCallback(() => {
    setStep('view');
    setBase(pricing);
  }, [pricing]);
  const back = useCallback(() => {
    if (busy) return;
    if (step === 'review') setStep('edit');
    else if (step === 'edit') view();
    else onBack();
  }, [busy, step, view, onBack]);
  useBack(back);

  if (step === 'view') {
    return (
      <ObjectPage
        title={professional ? 'Mes tarifs' : 'Accès à mes messages'}
        summary={professional ? 'Prix de la consultation' : 'Gratuit ou payant'}
        object="tag"
        refreshing={busy}
        onRefresh={onReload}
        onBack={back}
      >
        {error ? (
          <Notice message={pricingErrorMessage(error)} />
        ) : saved ? (
          <Notice icon="check" message="Vos conditions sont enregistrées." />
        ) : null}
        {professional ? <CurrentPrice pricing={pricing} /> : <CurrentAccess mode={pricing.chat} />}
        <Button
          label={
            !professional ? 'Changer' : pricing.normal ? 'Modifier mes tarifs' : 'Indiquer mon prix'
          }
          icon="pen"
          disabled={busy}
          onPress={() => {
            setBase(pricing);
            setDraft(draftOf(pricing, Date.now()));
            setChat(pricing.chat);
            setChecked(false);
            setSaved(false);
            setStep('edit');
          }}
        />
      </ObjectPage>
    );
  }

  return (
    <PlainPage
      onBack={back}
      backDisabled={busy}
      heading={professional ? 'Mes tarifs' : 'Accès à mes messages'}
    >
      <ProText variant="title">
        {professional ? 'Modifier mes tarifs' : 'Qui peut m’écrire ?'}
      </ProText>
      {moved ? (
        <>
          <Notice message={pricingErrorMessage('conflict')} />
          <Button label="Voir mes conditions" disabled={busy} onPress={view} />
        </>
      ) : step === 'review' && change ? (
        <ConfirmPanel
          title="Enregistrer ces conditions ?"
          message={describe(change, base)}
          confirmLabel="Oui, enregistrer"
          busy={busy}
          onConfirm={() => {
            setSent(change);
            onSave(base, change);
          }}
          onCancel={back}
        />
      ) : (
        <>
          {error ? (
            <Notice title="Conditions non enregistrées" message={pricingErrorMessage(error)} />
          ) : null}
          {professional ? (
            <PriceFields
              draft={draft}
              currency={base.currency}
              now={now}
              problems={checked && 'problems' in outcome ? outcome.problems : []}
              onChange={(next) => setDraft({ ...draft, ...next })}
            />
          ) : (
            <ChoiceField
              label="Mes messages sont"
              options={(['FREE', 'FREEMIUM'] as const).map((value) => ({
                value,
                label: chatText[value].label,
              }))}
              value={chat}
              onChange={setChat}
            />
          )}
          {professional ? null : (
            <ProText variant="reading" color="inkMuted">
              {chatText[chat].detail}
            </ProText>
          )}
          <Button
            label="Vérifier"
            disabled={unchanged}
            onPress={() => {
              setChecked(true);
              if (change) setStep('review');
            }}
          />
        </>
      )}
    </PlainPage>
  );
}

/** Ce que les personnes verront, en toutes lettres. */
function describe(change: PriceChange, base: Pricing): string {
  if ('chat' in change) return chatText[change.chat].detail;
  const money = (value: string) => amount(value, base.currency);
  const before =
    base.normal && base.normal !== change.normal ? `, au lieu de ${money(base.normal)}` : '';
  const promotion = change.promotion
    ? ` Promotion à ${money(change.promotion.price)} jusqu’au ${dateName(Date.parse(change.promotion.until))}.`
    : base.active
      ? ' La promotion s’arrête.'
      : '';
  return `La consultation est à ${money(change.normal)}${before}.${promotion}`;
}

function CurrentPrice({ pricing }: { pricing: Pricing }) {
  const { colors } = useTheme();
  const { current, normal, active, until, currency } = pricing;
  if (!current || !normal) {
    return (
      <Notice
        title="Aucun prix indiqué"
        message="Indiquez le prix d’une consultation pour que les personnes le connaissent."
      />
    );
  }
  return (
    <View style={{ gap: spacing.md }}>
      <View accessible accessibilityLabel={`Prix actuel, ${amount(current, currency)}`}>
        <ProText color="inkMuted">Prix actuel</ProText>
        <Money hero value={current.replace(/\.00$/, '')} currency={currency} />
      </View>
      {active && until ? (
        <View
          accessible
          style={{
            gap: spacing.xxs,
            padding: spacing.md,
            borderRadius: radii.page,
            backgroundColor: colors.tint,
          }}
        >
          <ProText variant="bodyStrong" color="onTint">
            {`Promotion jusqu’au ${dateName(Date.parse(until))}`}
          </ProText>
          <ProText color="onTint">{`Ensuite, ${amount(normal, currency)}`}</ProText>
        </View>
      ) : null}
    </View>
  );
}

function CurrentAccess({ mode }: { mode: ChatMode }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      style={{
        gap: spacing.xs,
        padding: spacing.md,
        borderRadius: radii.page,
        backgroundColor: colors.surface,
      }}
    >
      <ProText variant="heading" accessibilityRole="text">
        {chatText[mode].label}
      </ProText>
      <ProText variant="reading">{chatText[mode].detail}</ProText>
    </View>
  );
}

interface PriceFieldsProps {
  draft: PriceDraft;
  currency: string;
  now: number;
  problems: readonly PriceProblem[];
  onChange: (next: Partial<PriceDraft>) => void;
}

function PriceFields({ draft, currency, now, problems, onChange }: PriceFieldsProps) {
  const problem = (...names: PriceProblem[]) => {
    const found = names.find((name) => problems.includes(name));
    return found && priceProblem[found];
  };
  const unit = currency === 'XOF' ? 'F\u00a0CFA' : currency;
  return (
    <>
      <TextField
        label={`Prix d’une consultation, en ${unit}`}
        value={draft.normal}
        onChangeText={(normal) => onChange({ normal })}
        error={problem('normal')}
        keyboardType="decimal-pad"
        maxLength={14}
      />
      <View style={{ gap: spacing.xs }}>
        <ProText variant="bodyStrong">Promotion</ProText>
        <SegmentedControl
          options={[
            { value: 'none', label: 'Aucune' },
            { value: 'promo', label: 'Prix réduit' },
          ]}
          value={draft.promo ? 'promo' : 'none'}
          onChange={(value) => onChange({ promo: value === 'promo' })}
        />
      </View>
      {draft.promo ? (
        <>
          <TextField
            label={`Prix réduit, en ${unit}`}
            value={draft.price}
            onChangeText={(price) => onChange({ price })}
            error={problem('price', 'lower')}
            keyboardType="decimal-pad"
            maxLength={14}
          />
          <DayPicker
            label="Dernier jour de la promotion"
            value={draft.day}
            now={now}
            onChange={(day) => onChange({ day })}
          />
          {problem('day') ? <Notice message={priceProblem.day} /> : null}
        </>
      ) : null}
    </>
  );
}
