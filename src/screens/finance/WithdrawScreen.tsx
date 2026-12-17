import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import {
  Button,
  ChoiceField,
  DeskPage,
  Notice,
  PlainPage,
  ProText,
  TextField,
  TextLink,
  useBack,
} from '../../components';
import { radii, spacing, useTheme } from '../../theme';
import { amount } from './financeRules';
import { Money } from './Money';
import {
  networkName,
  networks,
  withdrawalErrorMessage,
  type WithdrawalError,
} from './withdrawalMessages';
import {
  canWithdraw,
  checkDraft,
  spacedNumber,
  wholeAmount,
  type DraftProblem,
  type WithdrawalDraft,
  type WithdrawalRequest,
} from './withdrawalRules';

export interface WithdrawScreenProps {
  /** Solde disponible, tel que le serveur l'a donné. */
  available: string;
  currency: string;
  /** Plus petit retrait accepté par le serveur. */
  minimum?: string;
  sending?: boolean;
  /** Échec certain : rien n'a été enregistré. Sinon, utiliser `result: 'unknown'`. */
  error?: WithdrawalError;
  /**
   * `recorded` : le serveur a enregistré la demande.
   * `unknown` : la réponse s'est perdue. L'écran ne permet plus de renvoyer.
   */
  result?: 'recorded' | 'unknown';
  /** Appelé après la relecture du montant et du numéro. */
  onSubmit: (request: WithdrawalRequest) => void;
  onOpenHistory: () => void;
  onBack: () => void;
}

/** Demander un retrait vers Mobile Money. L'équipe Amani fait ensuite le versement. */
export function WithdrawScreen(props: WithdrawScreenProps) {
  const { available, minimum, sending = false, error, result, onSubmit, onBack } = props;
  const [draft, setDraft] = useState<WithdrawalDraft>({ amount: '', number: '', network: '' });
  const [checked, setChecked] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  // Bloque un second appui avant que `sending` n'arrive.
  const [sent, setSent] = useState(false);
  // Le solde baisse dès l'enregistrement : le récapitulatif garde ce qui a été envoyé.
  const [submitted, setSubmitted] = useState<WithdrawalRequest>();
  useEffect(() => {
    if (!sending) setSent(false);
  }, [sending, error]);
  // Un échec ramène au formulaire : le montant ou le numéro est peut-être à changer.
  useEffect(() => {
    if (error && !sending) setReviewing(false);
  }, [error, sending]);
  const [edited, setEdited] = useState(false);
  useEffect(() => setEdited(false), [error, sending]);

  const busy = sending || sent;
  const outcome = checkDraft(draft, { available, minimum });
  const request = 'request' in outcome ? outcome.request : undefined;
  const back = useCallback(() => {
    if (busy) return;
    if (reviewing && !result) setReviewing(false);
    else onBack();
  }, [busy, reviewing, result, onBack]);
  useBack(back);

  if (result) return <Result {...props} result={result} request={submitted} />;
  if (reviewing && request) {
    return (
      <Review
        request={request}
        currency={props.currency}
        busy={busy}
        onBack={back}
        onConfirm={() => {
          if (busy) return;
          setSent(true);
          setSubmitted(request);
          onSubmit(request);
        }}
      />
    );
  }
  return (
    <Form
      {...props}
      draft={draft}
      problems={checked && 'problems' in outcome ? outcome.problems : []}
      error={edited ? undefined : error}
      onBack={back}
      onChange={(next) => {
        setDraft({ ...draft, ...next });
        setEdited(true);
      }}
      onReview={() => {
        setChecked(true);
        if (request) setReviewing(true);
      }}
    />
  );
}

type FormBase = 'available' | 'currency' | 'minimum' | 'error' | 'onOpenHistory';

interface FormProps extends Pick<WithdrawScreenProps, FormBase> {
  draft: WithdrawalDraft;
  problems: readonly DraftProblem[];
  onChange: (next: Partial<WithdrawalDraft>) => void;
  onReview: () => void;
  onBack: () => void;
}

function Form({
  available,
  currency,
  minimum,
  error,
  draft,
  problems,
  onChange,
  onReview,
  onOpenHistory,
  onBack,
}: FormProps) {
  const money = (value: string) => amount(value, currency);
  const open = canWithdraw({ available, minimum });
  const amountError = problems.includes('amount')
    ? 'Écrivez un montant sans centimes, par exemple 10 000.'
    : problems.includes('available')
      ? `Vous pouvez demander ${money(`${wholeAmount(available)}`)} au plus.`
      : problems.includes('minimum') && minimum
        ? `Le plus petit retrait est de ${money(minimum)}.`
        : undefined;
  return (
    <PlainPage onBack={onBack} heading="Mes revenus">
      <View style={{ gap: spacing.xxs }}>
        <ProText variant="title">Demander un retrait</ProText>
        <ProText variant="reading" color="inkMuted">{`Disponible : ${money(available)}`}</ProText>
      </View>
      {error ? <Notice message={withdrawalErrorMessage(error)} /> : null}
      {open ? (
        <>
          <View>
            <TextField
              label="Montant"
              hint={minimum ? `À partir de ${money(minimum)}.` : undefined}
              value={draft.amount}
              onChangeText={(value) => onChange({ amount: value })}
              error={amountError}
              keyboardType="number-pad"
              maxLength={14}
            />
            <TextLink
              label="Tout retirer"
              onPress={() => onChange({ amount: `${wholeAmount(available)}` })}
            />
          </View>
          <ChoiceField
            label="Réseau Mobile Money"
            options={networks}
            value={draft.network}
            onChange={(network) => onChange({ network })}
            error={problems.includes('network') ? 'Choisissez un réseau.' : undefined}
          />
          <TextField
            label="Numéro qui reçoit l’argent"
            hint="Dix chiffres, par exemple 01 90 00 00 01."
            value={draft.number}
            onChangeText={(number) => onChange({ number })}
            error={
              problems.includes('number')
                ? 'Écrivez un numéro de dix chiffres, qui commence par 01.'
                : undefined
            }
            keyboardType="phone-pad"
            autoComplete="off"
            importantForAutofill="no"
            maxLength={20}
          />
          <Button label="Vérifier ma demande" onPress={onReview} />
        </>
      ) : (
        <Notice
          title="Pas encore de retrait possible"
          message={
            minimum
              ? `Vous pourrez demander un retrait à partir de ${money(minimum)} disponibles.`
              : 'Votre solde disponible est vide.'
          }
        />
      )}
      <Button variant="outline" label="Voir mes retraits" onPress={onOpenHistory} />
    </PlainPage>
  );
}

interface ReviewProps {
  request: WithdrawalRequest;
  currency: string;
  busy: boolean;
  onConfirm: () => void;
  onBack: () => void;
}

function Review({ request, currency, busy, onConfirm, onBack }: ReviewProps) {
  return (
    <PlainPage onBack={onBack} backDisabled={busy} heading="Demander un retrait">
      <ProText variant="title">Tout est correct ?</ProText>
      <Summary request={request} currency={currency} />
      <ProText variant="reading">
        Relisez le numéro chiffre par chiffre : l’argent sera envoyé à ce numéro.
      </ProText>
      <View style={{ gap: spacing.sm }}>
        <Button label="Envoyer ma demande" loading={busy} onPress={onConfirm} />
        <Button variant="outline" label="Modifier" disabled={busy} onPress={onBack} />
      </View>
    </PlainPage>
  );
}

function Summary({ request, currency }: { request: WithdrawalRequest; currency: string }) {
  const { colors } = useTheme();
  const number = spacedNumber(request.number);
  const total = amount(request.amount, currency);
  const network = networkName(request.network);
  return (
    <View
      accessible
      accessibilityLabel={`${total}, vers le ${number}, réseau ${network}`}
      style={{
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radii.page,
        backgroundColor: colors.tint,
      }}
    >
      <Money value={request.amount} currency={currency} color="onTint" />
      <View>
        <ProText color="onTint">{`Vers ${network} Mobile Money`}</ProText>
        <ProText variant="heading" accessibilityRole="text" color="onTint">
          {number}
        </ProText>
      </View>
    </View>
  );
}

interface ResultProps extends Pick<WithdrawScreenProps, 'currency' | 'onOpenHistory' | 'onBack'> {
  result: 'recorded' | 'unknown';
  request?: WithdrawalRequest;
}

function Result({ result, request, currency, onOpenHistory, onBack }: ResultProps) {
  const recorded = result === 'recorded';
  return (
    <DeskPage scene={recorded ? 'transfer' : 'unplugged'}>
      <View accessibilityLiveRegion="assertive" style={{ gap: spacing.xs }}>
        <ProText variant="title">
          {recorded ? 'Demande enregistrée' : 'Demande non confirmée'}
        </ProText>
        <ProText variant="reading" color="inkMuted">
          {recorded
            ? 'L’argent n’est pas encore envoyé. L’équipe Amani doit traiter votre demande.'
            : 'La réponse n’est pas arrivée. Votre demande est peut-être enregistrée. Regardez vos retraits avant d’en faire une autre.'}
        </ProText>
      </View>
      {request ? <Summary request={request} currency={currency} /> : null}
      <View style={{ gap: spacing.sm }}>
        <Button
          label={recorded ? 'Suivre mes retraits' : 'Vérifier mes retraits'}
          onPress={onOpenHistory}
        />
        <Button variant="outline" label="Retour à mes revenus" onPress={onBack} />
      </View>
    </DeskPage>
  );
}
