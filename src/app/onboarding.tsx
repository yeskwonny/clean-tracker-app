import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DustBunny } from '@/components/dust-bunny';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { completeOnboarding, useProfile } from '@/lib/profile';
import {
  ALLERGY_OPTIONS,
  BATHROOMS,
  BEDROOMS,
  buildRooms,
  COOKING_OPTIONS,
  HOME_APPLIANCES,
  HOUSEHOLD_OPTIONS,
  initialAnswers,
  KITCHEN_APPLIANCES,
  PET_OPTIONS,
  SPACE_OPTIONS,
  toggle,
  togglePet,
  type Option,
  type SurveyAnswers,
} from '@/lib/survey';

type Step = {
  question: string;
  // The dust bunny's one line for this screen.
  bunny: string;
  // Optional questions (chips with nothing picked) can be skipped.
  isAnswered: (a: SurveyAnswers) => boolean;
  render: (a: SurveyAnswers, set: (patch: Partial<SurveyAnswers>) => void) => ReactNode;
};

const STEPS: Step[] = [
  {
    question: 'How many bedrooms?',
    bunny: 'Psst. Just counting rooms. No reason.',
    isAnswered: () => true,
    render: (a, set) => (
      <Stepper
        value={a.bedrooms}
        {...BEDROOMS}
        onChange={(bedrooms) => set({ bedrooms })}
        caption={a.bedrooms === 0 ? 'Studio' : undefined}
      />
    ),
  },
  {
    question: 'How many bathrooms?',
    bunny: 'Bathrooms are cozy. A little damp, but cozy.',
    isAnswered: () => true,
    render: (a, set) => (
      <Stepper value={a.bathrooms} {...BATHROOMS} onChange={(bathrooms) => set({ bathrooms })} />
    ),
  },
  {
    question: 'Which other spaces do you have?',
    bunny: 'Any quiet corners nobody checks?',
    isAnswered: () => true,
    render: (a, set) => (
      <Chips
        options={SPACE_OPTIONS}
        selected={a.spaces}
        onToggle={(v) => set({ spaces: toggle(a.spaces, v) })}
      />
    ),
  },
  {
    question: 'How many people live here?',
    bunny: "More people, more crumbs. I'm not complaining.",
    isAnswered: (a) => a.household !== null,
    render: (a, set) => (
      <Choices options={HOUSEHOLD_OPTIONS} value={a.household} onChange={(household) => set({ household })} />
    ),
  },
  {
    question: 'Any pets?',
    bunny: 'Pets shed. I like them already.',
    isAnswered: (a) => a.pets.length > 0,
    render: (a, set) => (
      <Chips options={PET_OPTIONS} selected={a.pets} onToggle={(v) => set({ pets: togglePet(a.pets, v) })} />
    ),
  },
  {
    question: 'What do you have at home?',
    bunny: 'Filters and gadgets. Great places to hide.',
    isAnswered: () => true,
    render: (a, set) => (
      <View style={styles.groups}>
        <ChipGroup title="Kitchen">
          <Chips
            options={KITCHEN_APPLIANCES}
            selected={a.has}
            onToggle={(v) => set({ has: toggle(a.has, v) })}
          />
        </ChipGroup>
        <ChipGroup title="Around the home">
          <Chips
            options={HOME_APPLIANCES}
            selected={a.has}
            onToggle={(v) => set({ has: toggle(a.has, v) })}
          />
        </ChipGroup>
      </View>
    ),
  },
  {
    question: 'Does anyone have allergies or asthma?',
    bunny: "If someone sneezes, it wasn't me. Probably.",
    isAnswered: (a) => a.allergies !== null,
    render: (a, set) => (
      <Choices options={ALLERGY_OPTIONS} value={a.allergies} onChange={(allergies) => set({ allergies })} />
    ),
  },
  {
    question: 'How often do you cook at home?',
    bunny: "Last one. I'll be under the fridge.",
    isAnswered: (a) => a.cooking !== null,
    render: (a, set) => (
      <Choices options={COOKING_OPTIONS} value={a.cooking} onChange={(cooking) => set({ cooking })} />
    ),
  },
];

export default function OnboardingScreen() {
  const theme = useTheme();
  const { refresh } = useProfile();
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<SurveyAnswers>(initialAnswers);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const step = STEPS[stepIndex];
  const isLast = stepIndex === STEPS.length - 1;
  const canContinue = step.isAnswered(answers) && !saving;

  function set(patch: Partial<SurveyAnswers>) {
    setAnswers((prev) => ({ ...prev, ...patch }));
  }

  async function finish() {
    setSaving(true);
    setError(null);
    try {
      await completeOnboarding(answers, buildRooms(answers));
      // Flips onboarded, and the root layout swaps to home.
      await refresh({ silent: true });
    } catch (e) {
      // Already onboarded (e.g. a second tap after a slow network): just move on.
      if ((e as { message?: string })?.message === 'Already onboarded') {
        await refresh({ silent: true });
        return;
      }
      setError("Couldn't save your answers. Check your connection and try again.");
      setSaving(false);
    }
  }

  function next() {
    if (!canContinue) return;
    if (isLast) finish();
    else setStepIndex((i) => i + 1);
  }

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: theme.background }]}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          disabled={stepIndex === 0 || saving}
          onPress={() => setStepIndex((i) => i - 1)}
          hitSlop={12}
          style={{ opacity: stepIndex === 0 ? 0 : 1 }}>
          <ThemedText type="small" themeColor="textSecondary">
            Back
          </ThemedText>
        </Pressable>
        <ThemedText type="small" themeColor="textSecondary">
          {stepIndex + 1} of {STEPS.length}
        </ThemedText>
      </View>
      <View style={[styles.progressTrack, { backgroundColor: theme.backgroundElement }]}>
        <View
          style={[
            styles.progressFill,
            { backgroundColor: theme.accent, width: `${((stepIndex + 1) / STEPS.length) * 100}%` },
          ]}
        />
      </View>

      <ScrollView contentContainerStyle={styles.content} key={stepIndex}>
        <View style={styles.bunnyRow}>
          <DustBunny size={36} />
          <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
            {step.bunny}
          </ThemedText>
        </View>
        <ThemedText style={styles.question} accessibilityRole="header">
          {step.question}
        </ThemedText>
        {step.render(answers, set)}
      </ScrollView>

      <View style={styles.footer}>
        {error && (
          <ThemedText type="small" themeColor="danger">
            {error}
          </ThemedText>
        )}
        <Pressable
          accessibilityRole="button"
          onPress={next}
          disabled={!canContinue}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: theme.accent, opacity: !canContinue ? 0.4 : pressed ? 0.8 : 1 },
          ]}>
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <ThemedText style={styles.buttonText}>{isLast ? 'Finish' : 'Next'}</ThemedText>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function Stepper({
  value,
  min,
  max,
  onChange,
  caption,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  caption?: string;
}) {
  const theme = useTheme();
  const roundButton = (label: string, delta: number, disabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={delta < 0 ? 'Fewer' : 'More'}
      disabled={disabled}
      onPress={() => onChange(value + delta)}
      style={({ pressed }) => [
        styles.stepperButton,
        { borderColor: theme.backgroundSelected, opacity: disabled ? 0.3 : pressed ? 0.6 : 1 },
      ]}>
      <ThemedText style={styles.stepperSign}>{label}</ThemedText>
    </Pressable>
  );
  return (
    <View style={styles.stepperWrap}>
      <View style={styles.stepper}>
        {roundButton('−', -1, value <= min)}
        <ThemedText style={styles.stepperValue} accessibilityLiveRegion="polite">
          {value}
        </ThemedText>
        {roundButton('+', 1, value >= max)}
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={{ opacity: caption ? 1 : 0 }}>
        {caption ?? ' '}
      </ThemedText>
    </View>
  );
}

function Chips<T extends string>({
  options,
  selected,
  onToggle,
}: {
  options: Option<T>[];
  selected: T[];
  onToggle: (v: T) => void;
}) {
  return (
    <View style={styles.chips}>
      {options.map((o) => (
        <Pill key={o.value} label={o.label} on={selected.includes(o.value)} onPress={() => onToggle(o.value)} checkbox />
      ))}
    </View>
  );
}

function Choices<T extends string | boolean>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.choices}>
      {options.map((o) => (
        <Pill key={String(o.value)} label={o.label} on={value === o.value} onPress={() => onChange(o.value)} wide />
      ))}
    </View>
  );
}

function Pill({
  label,
  on,
  onPress,
  wide,
  checkbox,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  wide?: boolean;
  checkbox?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={checkbox ? 'checkbox' : 'radio'}
      accessibilityState={checkbox ? { checked: on } : { selected: on }}
      onPress={onPress}
      style={({ pressed }) => [
        wide ? styles.choice : styles.chip,
        {
          borderColor: on ? theme.accent : theme.backgroundSelected,
          backgroundColor: on ? theme.accent : theme.background,
          opacity: pressed ? 0.7 : 1,
        },
      ]}>
      <ThemedText type="small" style={{ color: on ? '#fff' : theme.text }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

function ChipGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
  },
  progressTrack: { height: 3, marginHorizontal: Spacing.four, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: 3, borderRadius: 2 },
  content: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.five,
    gap: Spacing.four,
  },
  bunnyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  question: { fontSize: 26, lineHeight: 34, fontWeight: 600 },
  stepperWrap: { alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.four },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.five },
  stepperButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperSign: { fontSize: 26, lineHeight: 30, fontWeight: 400 },
  stepperValue: { fontSize: 48, lineHeight: 56, fontWeight: 600, minWidth: 48, textAlign: 'center' },
  groups: { gap: Spacing.four },
  group: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { borderWidth: 1, borderRadius: 999, paddingVertical: 10, paddingHorizontal: Spacing.three },
  choices: { gap: Spacing.two },
  choice: { borderWidth: 1, borderRadius: 12, paddingVertical: 16, paddingHorizontal: Spacing.three },
  footer: { paddingHorizontal: Spacing.four, paddingBottom: Spacing.three, gap: Spacing.two },
  button: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  buttonText: { color: '#fff', fontWeight: 600 },
});
