/**
 * One exercise screen (prompt §4.4, §5): the question, a Check button pinned to
 * the bottom (off until there's an answer), then the feedback sheet with
 * Continue. Marking uses the shared rules in @scaffold/content-schema, the same
 * ones the admin panel's preview uses.
 */
import {
  CALCULATOR_DISCLAIMER,
  checkAnswer,
  correctAnswerLines,
  formatNumber,
  isScored,
  runCalculator,
  shuffled,
  type Exercise,
  type Response,
} from '@scaffold/content-schema';
import * as Haptics from 'expo-haptics';
import { CheckCircleIcon, XCircleIcon } from 'phosphor-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { PressButton } from '@/components/PressButton';
import { useTheme } from '@/design/theme';
import { border, iconSize, minTapTarget, radius, space, type as typeScale } from '@/design/tokens';

import { Choice } from './Choice';

type Props = {
  exercise: Exercise;
  isRetry?: boolean;
  /** true/false for scored cards; null for teaching cards and calculators. */
  onContinue: (correct: boolean | null) => void;
};

export function ExerciseView({ exercise, isRetry = false, onContinue }: Props) {
  const { colors } = useTheme();
  const [response, setResponse] = useState<Response | null>(null);
  const [result, setResult] = useState<boolean | null>(null);
  // A fresh shuffle each time the card opens.
  const [seed] = useState(() => Math.random().toString(36));
  const checked = result !== null;

  function check() {
    if (!response) return;
    const correct = checkAnswer(exercise, response).correct;
    setResult(correct);
    void Haptics.notificationAsync(
      correct ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error,
    ).catch(() => undefined);
  }

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {isRetry ? (
          <AppText weight="headline" color="textMuted">
            Let&apos;s try this one again
          </AppText>
        ) : null}
        <Body exercise={exercise} seed={seed} onResponse={setResponse} locked={checked} />
      </ScrollView>

      {checked ? (
        <View
          accessibilityLiveRegion="polite"
          style={[
            styles.sheet,
            { backgroundColor: result ? colors.correctSurface : colors.incorrectSurface },
          ]}
        >
          <View style={styles.sheetTitle} accessible accessibilityRole="header">
            {result ? (
              <CheckCircleIcon weight="fill" size={iconSize.md} color={colors.correctText} />
            ) : (
              <XCircleIcon weight="fill" size={iconSize.md} color={colors.incorrectText} />
            )}
            <AppText variant="title" color={result ? 'correctText' : 'incorrectText'}>
              {result ? 'Nice one!' : 'Not quite'}
            </AppText>
          </View>
          {!result ? (
            <>
              <AppText weight="headline" color="incorrectText">
                Correct answer:
              </AppText>
              {correctAnswerLines(exercise).map((line) => (
                <AppText key={line} weight="headline" color="incorrectText">
                  {line}
                </AppText>
              ))}
              {'explanation' in exercise ? (
                <AppText color="incorrectText">{exercise.explanation}</AppText>
              ) : null}
            </>
          ) : null}
          <PressButton
            label="Continue"
            variant={result ? 'correct' : 'incorrect'}
            onPress={() => onContinue(result)}
          />
        </View>
      ) : (
        <View style={styles.footer}>
          {isScored(exercise) ? (
            <PressButton label="Check" disabled={!response} onPress={check} />
          ) : (
            <PressButton label="Continue" onPress={() => onContinue(null)} />
          )}
        </View>
      )}
    </View>
  );
}

type BodyProps = {
  exercise: Exercise;
  seed: string;
  onResponse: (r: Response | null) => void;
  locked: boolean;
};

function Title({ children }: { children: string }) {
  return (
    <AppText variant="title" accessibilityRole="header">
      {children}
    </AppText>
  );
}

function Body(props: BodyProps) {
  const { exercise } = props;
  switch (exercise.type) {
    case 'info_card':
      return (
        <>
          {exercise.title ? <Title>{exercise.title}</Title> : null}
          <AppText variant="bodyLarge">{exercise.body}</AppText>
        </>
      );
    case 'multiple_choice':
      return <MultipleChoiceBody {...props} exercise={exercise} />;
    case 'true_false':
      return <TrueFalseBody {...props} exercise={exercise} />;
    case 'number_input':
      return <NumberBody {...props} exercise={exercise} />;
    case 'match_pairs':
      return <MatchPairsBody {...props} exercise={exercise} />;
    case 'order_steps':
      return <OrderStepsBody {...props} exercise={exercise} />;
    case 'calculator':
      return <CalculatorBody exercise={exercise} />;
  }
}

type Of<T extends Exercise['type']> = BodyProps & { exercise: Extract<Exercise, { type: T }> };

function MultipleChoiceBody({ exercise, seed, onResponse, locked }: Of<'multiple_choice'>) {
  const order = useMemo(() => {
    const idx = exercise.options.map((_, i) => i);
    return exercise.lockOrder ? idx : shuffled(idx, seed);
  }, [exercise, seed]);
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <>
      <Title>{exercise.prompt}</Title>
      <View style={styles.list}>
        {order.map((i) => (
          <Choice
            key={i}
            label={exercise.options[i]!}
            selected={picked === i}
            disabled={locked}
            onPress={() => {
              setPicked(i);
              onResponse({ type: 'multiple_choice', choice: i });
            }}
          />
        ))}
      </View>
    </>
  );
}

function TrueFalseBody({ exercise, onResponse, locked }: Of<'true_false'>) {
  const [picked, setPicked] = useState<boolean | null>(null);
  return (
    <>
      <Title>True or false?</Title>
      <AppText variant="bodyLarge">{exercise.statement}</AppText>
      <View style={styles.row}>
        {[true, false].map((v) => (
          <Choice
            key={String(v)}
            big
            label={v ? 'True' : 'False'}
            selected={picked === v}
            disabled={locked}
            onPress={() => {
              setPicked(v);
              onResponse({ type: 'true_false', answer: v });
            }}
          />
        ))}
      </View>
    </>
  );
}

function NumberBox({
  label,
  format,
  value,
  onChange,
  editable = true,
}: {
  label: string;
  format: 'number' | 'dollars' | 'percent';
  value: string;
  onChange: (t: string) => void;
  editable?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.numberRow}>
      {format === 'dollars' ? <AppText variant="title">$</AppText> : null}
      <TextInput
        accessibilityLabel={label}
        keyboardType="decimal-pad"
        value={value}
        editable={editable}
        onChangeText={onChange}
        maxFontSizeMultiplier={1.6}
        style={[
          styles.numberInput,
          { borderColor: colors.border, color: colors.text, backgroundColor: colors.base },
        ]}
      />
      {format === 'percent' ? <AppText variant="title">%</AppText> : null}
    </View>
  );
}

function NumberBody({ exercise, onResponse, locked }: Of<'number_input'>) {
  const [text, setText] = useState('');
  return (
    <>
      <Title>{exercise.prompt}</Title>
      <NumberBox
        label="Your answer"
        format={exercise.format}
        value={text}
        editable={!locked}
        onChange={(t) => {
          setText(t);
          onResponse(t.trim() ? { type: 'number_input', text: t } : null);
        }}
      />
    </>
  );
}

function MatchPairsBody({ exercise, seed, onResponse, locked }: Of<'match_pairs'>) {
  const rights = useMemo(
    () =>
      shuffled(
        exercise.pairs.map((p) => p.right),
        seed,
      ),
    [exercise, seed],
  );
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [pairs, setPairs] = useState<{ left: string; right: string }[]>([]);
  const update = (next: typeof pairs) => {
    setPairs(next);
    onResponse(next.length === exercise.pairs.length ? { type: 'match_pairs', pairs: next } : null);
  };
  const numberOf = (side: 'left' | 'right', v: string) => {
    const i = pairs.findIndex((p) => p[side] === v);
    return i === -1 ? null : i + 1;
  };
  return (
    <>
      <Title>{exercise.prompt}</Title>
      <AppText color="textMuted">Tap one on the left, then its match on the right.</AppText>
      <View style={styles.row}>
        <View style={styles.column}>
          {exercise.pairs.map(({ left }) => (
            <Choice
              key={left}
              label={left}
              badge={numberOf('left', left)}
              selected={selectedLeft === left || numberOf('left', left) !== null}
              disabled={locked}
              onPress={() => {
                if (numberOf('left', left)) update(pairs.filter((p) => p.left !== left));
                else setSelectedLeft(selectedLeft === left ? null : left);
              }}
            />
          ))}
        </View>
        <View style={styles.column}>
          {rights.map((right) => (
            <Choice
              key={right}
              label={right}
              badge={numberOf('right', right)}
              selected={numberOf('right', right) !== null}
              disabled={locked || (!selectedLeft && numberOf('right', right) === null)}
              onPress={() => {
                if (numberOf('right', right)) return update(pairs.filter((p) => p.right !== right));
                if (selectedLeft) {
                  update([...pairs, { left: selectedLeft, right }]);
                  setSelectedLeft(null);
                }
              }}
            />
          ))}
        </View>
      </View>
    </>
  );
}

function OrderStepsBody({ exercise, seed, onResponse, locked }: Of<'order_steps'>) {
  const { colors } = useTheme();
  const pool = useMemo(() => shuffled(exercise.steps, seed), [exercise, seed]);
  const [placed, setPlaced] = useState<string[]>([]);
  const update = (next: string[]) => {
    setPlaced(next);
    onResponse(next.length === exercise.steps.length ? { type: 'order_steps', order: next } : null);
  };
  return (
    <>
      <Title>{exercise.prompt}</Title>
      <AppText color="textMuted">
        Tap the steps in order. Tap a placed step to take it back.
      </AppText>
      <View accessibilityLabel="Your order" style={[styles.placed, { borderColor: colors.border }]}>
        {placed.length === 0 ? <AppText color="textMuted">Your order goes here</AppText> : null}
        {placed.map((step, i) => (
          <Choice
            key={step}
            label={step}
            badge={i + 1}
            disabled={locked}
            onPress={() => update(placed.filter((s) => s !== step))}
          />
        ))}
      </View>
      <View style={styles.list}>
        {pool
          .filter((s) => !placed.includes(s))
          .map((step) => (
            <Choice
              key={step}
              label={step}
              disabled={locked}
              onPress={() => update([...placed, step])}
            />
          ))}
      </View>
    </>
  );
}

function CalculatorBody({ exercise }: { exercise: Extract<Exercise, { type: 'calculator' }> }) {
  const { colors } = useTheme();
  const [texts, setTexts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      exercise.inputs.map((i) => [i.name, i.default === undefined ? '' : String(i.default)]),
    ),
  );
  const result = runCalculator(exercise, texts);
  return (
    <>
      <Title>{exercise.prompt}</Title>
      {exercise.inputs.map((input) => (
        <View key={input.name} style={styles.calcInput}>
          <AppText weight="headline">{input.label}</AppText>
          <NumberBox
            label={input.label}
            format={input.format}
            value={texts[input.name] ?? ''}
            onChange={(t) => setTexts({ ...texts, [input.name]: t })}
          />
        </View>
      ))}
      <View
        accessibilityLiveRegion="polite"
        style={[styles.calcResult, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <AppText weight="headline">{exercise.resultLabel}</AppText>
        <AppText variant="title">
          {result === null ? '…' : formatNumber(result, exercise.resultFormat)}
        </AppText>
      </View>
      <AppText color="textMuted">{CALCULATOR_DISCLAIMER}</AppText>
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { padding: space.lg, gap: space.md },
  list: { gap: space.sm },
  row: { flexDirection: 'row', gap: space.sm },
  column: { flex: 1, gap: space.sm },
  footer: { padding: space.lg },
  sheet: {
    padding: space.lg,
    gap: space.sm,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  sheetTitle: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  numberRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  numberInput: {
    flex: 1,
    minHeight: minTapTarget,
    borderWidth: border.width,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    fontSize: typeScale.title.size,
  },
  placed: {
    minHeight: minTapTarget,
    borderWidth: border.width,
    borderStyle: 'dashed',
    borderRadius: radius.md,
    padding: space.sm,
    gap: space.sm,
  },
  calcInput: { gap: space.xs },
  calcResult: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: border.width,
  },
});
