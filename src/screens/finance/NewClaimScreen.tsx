import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import {
  Button,
  ChoiceField,
  ConfirmPanel,
  DeskPage,
  Notice,
  PlainPage,
  ProText,
  TextField,
  useBack,
} from '../../components';
import { radii, spacing, useTheme } from '../../theme';
import { parsePrice } from '../pricing/pricingRules';
import { amount as money, dateName, type Operation } from './financeRules';
import {
  checkClaim,
  claimErrorMessage,
  claimProblem,
  claimReasons,
  reasonLabel,
  stopOf,
  type ClaimDraft,
  type ClaimError,
  type ClaimProblem,
  type ClaimRequest,
  type ClaimStop,
} from './newClaimRules';

export interface NewClaimScreenProps {
  /** Paiement concerné, tel qu'il a été lu. */
  operation: Operation;
  sending?: boolean;
  error?: ClaimError;
  /** Référence donnée par le serveur, une fois la réclamation enregistrée. */
  receipt?: string;
  /** Appelé après la relecture. */
  onSubmit: (request: ClaimRequest) => void;
  onOpenClaims: () => void;
  /** Relit les revenus et ferme cette page, quand l'opération a changé. */
  onReload: () => void;
  onBack: () => void;
}

type Step = 'edit' | 'review' | 'leaving';

const empty: ClaimDraft = { reason: '', amount: '', description: '' };

/** Signaler un problème sur un paiement. Donner une `key` par opération. */
export function NewClaimScreen({
  operation,
  sending = false,
  error,
  receipt,
  onSubmit,
  onOpenClaims,
  onReload,
  onBack,
}: NewClaimScreenProps) {
  const [draft, setDraft] = useState(empty);
  const [checked, setChecked] = useState(false);
  const [step, setStep] = useState<Step>('edit');
  // Reste vrai même si une autre erreur suit : un second envoi ferait un doublon.
  const [stop, setStop] = useState<ClaimStop>();
  // Bloque un second appui avant que `sending` n'arrive.
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (stopOf(error)) setStop(stopOf(error));
    if (error && !sending) setStep((value) => (value === 'review' ? 'edit' : value));
  }, [error, sending]);
  useEffect(() => {
    if (!sending) setSent(false);
  }, [sending, error]);

  const busy = sending || sent;
  const outcome = checkClaim(operation.id, draft, parsePrice(draft.amount));
  const request = 'request' in outcome ? outcome.request : undefined;
  const problems = checked && 'problems' in outcome ? outcome.problems : [];
  const dirty = !!(draft.reason || draft.amount || draft.description);

  const back = useCallback(() => {
    if (busy) return;
    if (receipt || stop) onBack();
    else if (step !== 'edit') setStep('edit');
    else if (dirty) setStep('leaving');
    else onBack();
  }, [busy, receipt, stop, step, dirty, onBack]);
  useBack(back);

  if (receipt) {
    return (
      <DeskPage scene="claim">
        <View accessibilityLiveRegion="assertive" style={{ gap: spacing.xs }}>
          <ProText variant="title">Réclamation enregistrée</ProText>
          <ProText variant="reading" color="inkMuted">
            L’équipe Amani va l’étudier. Aucun remboursement n’est automatique.
          </ProText>
        </View>
        <Card>
          <ProText color="inkMuted">Votre référence</ProText>
          <ProText variant="heading" accessibilityRole="text" selectable>
            {receipt}
          </ProText>
        </Card>
        <View style={{ gap: spacing.sm }}>
          <Button label="Suivre mes réclamations" onPress={onOpenClaims} />
          <Button variant="outline" label="Retour à mes revenus" onPress={onBack} />
        </View>
      </DeskPage>
    );
  }
  if (stop) {
    const changed = stop === 'claim-changed';
    return (
      <PlainPage onBack={back} backDisabled={busy} heading="Mes revenus">
        <ProText variant="title">
          {stop === 'claim-check' ? 'Réclamation non confirmée' : 'Réclamation non envoyée'}
        </ProText>
        <Notice message={claimErrorMessage(stop)} />
        {stop === 'claim-check' ? (
          <ProText variant="reading">
            Regardez vos réclamations avant d’en envoyer une autre.
          </ProText>
        ) : null}
        <Button
          label={changed ? 'Relire mes revenus' : 'Voir mes réclamations'}
          loading={busy}
          onPress={changed ? onReload : onOpenClaims}
        />
      </PlainPage>
    );
  }
  return (
    <PlainPage onBack={back} backDisabled={busy} heading="Mes revenus">
      <ProText variant="title">Signaler un problème</ProText>
      <Card>
        <ProText variant="bodyStrong">{operation.purpose}</ProText>
        <ProText color="inkMuted">
          {`${dateName(operation.time)}, ${money(operation.gross, operation.currency)}`}
        </ProText>
      </Card>
      {step === 'leaving' ? (
        <ConfirmPanel
          title="Quitter sans envoyer ?"
          message="Votre réclamation ne sera pas enregistrée."
          confirmLabel="Oui, quitter"
          onConfirm={onBack}
          onCancel={() => setStep('edit')}
        />
      ) : step === 'review' && request ? (
        <Review
          request={request}
          operation={operation}
          busy={busy}
          onConfirm={() => {
            if (busy) return;
            setSent(true);
            onSubmit(request);
          }}
          onCancel={back}
        />
      ) : (
        <>
          {error ? (
            <Notice title="Réclamation non envoyée" message={claimErrorMessage(error)} />
          ) : null}
          <Fields
            draft={draft}
            currency={operation.currency}
            problems={problems}
            onChange={(next) => setDraft({ ...draft, ...next })}
          />
          <Button
            label="Vérifier ma réclamation"
            onPress={() => {
              setChecked(true);
              if (request) setStep('review');
            }}
          />
        </>
      )}
    </PlainPage>
  );
}

interface FieldsProps {
  draft: ClaimDraft;
  currency: string;
  problems: readonly ClaimProblem[];
  onChange: (next: Partial<ClaimDraft>) => void;
}

function Fields({ draft, currency, problems, onChange }: FieldsProps) {
  const problem = (name: ClaimProblem) =>
    problems.includes(name) ? claimProblem[name] : undefined;
  const required = draft.reason === 'OTHER';
  return (
    <>
      <ChoiceField
        label="Que se passe-t-il ?"
        options={claimReasons}
        value={draft.reason}
        onChange={(reason) => onChange({ reason })}
        error={problem('reason')}
      />
      <TextField
        label={`Montant réclamé, en ${currency === 'XOF' ? 'F CFA' : currency}`}
        hint="Seulement la somme qui pose problème."
        value={draft.amount}
        onChangeText={(amount) => onChange({ amount })}
        error={problem('amount')}
        keyboardType="decimal-pad"
        maxLength={14}
      />
      <TextField
        label={required ? 'Expliquez le problème' : 'Précisions (facultatif)'}
        hint="N’écrivez ni nom, ni information de santé."
        value={draft.description}
        onChangeText={(description) => onChange({ description })}
        error={problem('description')}
        maxLength={1000}
        multiline
      />
    </>
  );
}

interface ReviewProps {
  request: ClaimRequest;
  operation: Operation;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function Review({ request, operation, busy, onConfirm, onCancel }: ReviewProps) {
  const above = Number(request.amount) > Number(operation.gross);
  return (
    <>
      <Card>
        <ProText variant="bodyStrong">{reasonLabel(request.reason)}</ProText>
        <ProText variant="heading" accessibilityRole="text">
          {money(request.amount, operation.currency)}
        </ProText>
        {request.description ? <ProText>{request.description}</ProText> : null}
      </Card>
      {above ? (
        <Notice message="Ce montant dépasse celui du paiement. Vérifiez-le avant d’envoyer." />
      ) : null}
      <ProText variant="reading">
        L’équipe Amani lira votre réclamation. Aucun remboursement n’est automatique.
      </ProText>
      <View style={{ gap: spacing.sm }}>
        <Button label="Envoyer ma réclamation" loading={busy} onPress={onConfirm} />
        <Button variant="outline" label="Modifier" disabled={busy} onPress={onCancel} />
      </View>
    </>
  );
}

function Card({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        gap: spacing.xxs,
        padding: spacing.md,
        borderRadius: radii.page,
        backgroundColor: colors.surface,
      }}
    >
      {children}
    </View>
  );
}
