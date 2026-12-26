import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { DustBunny } from '@/components/dust-bunny';
import { Hills } from '@/components/hills';
import { BackIcon, CheckIcon, MinusIcon, PlusIcon } from '@/components/icons';
import { PetArt } from '@/components/pet-art';
import { ThemedText } from '@/components/themed-text';
import { CardShadow, Nunito, Radius, Spacing } from '@/constants/theme';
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
      <View style={styles.choices}>
        {SPACE_OPTIONS.map((o) => (
          <Pill
            key={o.value}
            label={o.label}
            on={a.spaces.includes(o.value)}
            onPress={() => set({ spaces: toggle(a.spaces, o.value) })}
            wide
            checkbox
          />
        ))}
      </View>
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
      <View style={styles.pictureGrid}>
        {PET_OPTIONS.map((o) => (
          <PictureCard
            key={o.value}
            label={o.label}
            art={<PetArt pet={o.value} />}
            on={a.pets.includes(o.value)}
            onPress={() => set({ pets: togglePet(a.pets, o.value) })}
          />
        ))}
      </View>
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
      <Hills />
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          disabled={stepIndex === 0 || saving}
          onPress={() => setStepIndex((i) => i - 1)}
          style={[
            styles.back,
            { backgroundColor: theme.backgroundElement, opacity: stepIndex === 0 ? 0 : 1 },
          ]}>
          <BackIcon color={theme.text} />
        </Pressable>
        <ThemedText type="small" themeColor="textSecondary">
          {stepIndex + 1} of {STEPS.length}
        </ThemedText>
      </View>
      <View style={styles.progress}>
        {STEPS.map((s, i) => (
          <View
            key={s.question}
            style={[
              styles.progressPart,
              { backgroundColor: i <= stepIndex ? theme.progress : theme.border },
            ]}
          />
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content} key={stepIndex}>
        <View style={styles.bunnyRow}>
          <DustBunny size={56} />
          <View style={[styles.bubble, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="small" themeColor="textSecondary">
              {step.bunny}
            </ThemedText>
          </View>
        </View>
        <ThemedText type="subtitle" accessibilityRole="header">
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
        <Button title={isLast ? 'Finish' : 'Next'} onPress={next} disabled={!canContinue} busy={saving} />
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
  const roundButton = (delta: number, disabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={delta < 0 ? 'Fewer' : 'More'}
      disabled={disabled}
      onPress={() => onChange(value + delta)}
      style={({ pressed }) => [
        styles.stepperButton,
        { backgroundColor: theme.backgroundSelected, opacity: disabled ? 0.35 : pressed ? 0.6 : 1 },
      ]}>
      {delta < 0 ? <MinusIcon color={theme.text} /> : <PlusIcon color={theme.text} />}
    </Pressable>
  );
  return (
    <View style={[styles.stepperCard, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.stepper}>
        {roundButton(-1, value <= min)}
        <ThemedText style={styles.stepperValue} accessibilityLiveRegion="polite">
          {value}
        </ThemedText>
        {roundButton(1, value >= max)}
      </View>
      {caption && <ThemedText themeColor="textSecondary">{caption}</ThemedText>}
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
      accessibilityLabel={label}
      accessibilityState={checkbox ? { checked: on } : { selected: on }}
      onPress={onPress}
      style={({ pressed }) => [
        wide ? styles.choice : styles.chip,
        {
          backgroundColor: !wide && on ? theme.accent : theme.backgroundElement,
          borderColor: on ? theme.accent : wide ? 'transparent' : theme.border,
          opacity: pressed ? 0.7 : 1,
        },
      ]}>
      <ThemedText
        type={wide ? 'default' : 'smallBold'}
        themeColor={!wide && on ? 'onAccent' : 'text'}
        style={wide && styles.flex}>
        {label}
      </ThemedText>
      {wide && on && <CheckBadge />}
    </Pressable>
  );
}

function PictureCard({
  label,
  art,
  on,
  onPress,
}: {
  label: string;
  art: ReactNode;
  on: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.picture,
        {
          backgroundColor: theme.backgroundElement,
          borderColor: on ? theme.accent : 'transparent',
          opacity: pressed ? 0.7 : 1,
        },
      ]}>
      {art}
      <ThemedText style={styles.pictureLabel}>{label}</ThemedText>
      {on && (
        <View style={styles.pictureCheck}>
          <CheckBadge />
        </View>
      )}
    </Pressable>
  );
}

function CheckBadge() {
  const theme = useTheme();
  return (
    <View style={[styles.checkBadge, { backgroundColor: theme.accent }]}>
      <CheckIcon color={theme.onAccent} size={16} />
    </View>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.one,
    paddingBottom: 10,
  },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  progress: { flexDirection: 'row', gap: 6, marginHorizontal: Spacing.four },
  progressPart: { flex: 1, height: 12, borderRadius: 4 },
  content: { paddingHorizontal: Spacing.four, paddingVertical: Spacing.three, gap: Spacing.three },
  bunnyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bubble: {
    flexShrink: 1,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
  },
  stepperCard: {
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.four,
    borderRadius: Radius.choice,
    ...CardShadow,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.five },
  stepperButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    fontFamily: Nunito.extrabold,
    fontSize: 48,
    lineHeight: 58,
    minWidth: 56,
    textAlign: 'center',
  },
  groups: { gap: Spacing.three },
  group: { gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 2,
    borderRadius: 22,
    paddingHorizontal: 14,
  },
  choices: { gap: 10 },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    borderWidth: 3,
    borderRadius: Radius.choice,
    paddingHorizontal: Spacing.three,
    ...CardShadow,
  },
  pictureGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  // Two per row: grow from a basis that is too wide for three.
  picture: {
    flexGrow: 1,
    flexBasis: '40%',
    minHeight: 148,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingBottom: 14,
    borderWidth: 3,
    borderRadius: Radius.choice,
    ...CardShadow,
  },
  pictureLabel: { fontFamily: Nunito.extrabold },
  pictureCheck: { position: 'absolute', top: 10, right: 10 },
  checkBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: { paddingHorizontal: Spacing.four, paddingVertical: Spacing.three, gap: Spacing.two },
});
