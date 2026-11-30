import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState } from 'react';
import { TextInput, View, useWindowDimensions, type TextInputInstance } from 'react-native';
import {
  FractionParts,
  describeFraction,
  formatFractionAnswer,
  hasZeroDenominator,
  isValidPart,
} from '../lib/fractionAnswer';
import { ThemeTokens, withAlpha } from '../lib/theme';
import { MathText } from './MathText';
import { Text } from './Text';

const GREEN = '#1f9d63';
const CORAL = '#ff5f55';
const MAX_FONT_SCALE = 1.3;
const DIGIT_WIDTH = 16;
const PART_PADDING = 28;
const PART_MIN_WIDTH = 56;
const PART_HEIGHT = 52;

type Part = keyof FractionParts;

const LABELS: Record<Part, string> = {
  whole: 'Część całkowita',
  numerator: 'Licznik',
  denominator: 'Mianownik',
};

type FractionInputProps = {
  value: FractionParts;
  onChange: (value: FractionParts) => void;
  onSubmit: () => void;
  submitLabel: string;
  theme: ThemeTokens;
  accentColor: string;
  editable?: boolean;
  status?: 'correct' | 'wrong';
};

export function FractionInput({
  value,
  onChange,
  onSubmit,
  submitLabel,
  theme,
  accentColor,
  editable = true,
  status,
}: FractionInputProps) {
  const { fontScale } = useWindowDimensions();
  const [focused, setFocused] = useState<Part | null>(null);
  const numeratorRef = useRef<TextInputInstance>(null);
  const denominatorRef = useRef<TextInputInstance>(null);

  const digitWidth = DIGIT_WIDTH * Math.min(Math.max(fontScale, 1), MAX_FONT_SCALE);
  const fractionStarted = value.numerator !== '' || value.denominator !== '';
  const textClass = theme.isDark ? 'text-infiro-white' : 'text-infiro-navy';

  const frame = {
    minHeight: 136,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  } as const;

  if (status) {
    const answer = formatFractionAnswer(value) ?? '';
    const correct = status === 'correct';
    return (
      <View
        accessible
        accessibilityLabel={`Twoja odpowiedź: ${describeFraction(answer) ?? answer}. ${correct ? 'Dobrze' : 'Źle'}.`}
        style={{
          ...frame,
          paddingHorizontal: 48,
          borderColor: correct ? GREEN : CORAL,
          backgroundColor: correct ? 'rgba(31,157,99,0.08)' : 'rgba(255,95,85,0.06)',
        }}
      >
        <MathText className={`${textClass} font-manrope-bold text-2xl`} color={theme.textPrimary}>
          {answer}
        </MathText>
        <View style={{ position: 'absolute', right: 16 }}>
          <Ionicons
            name={correct ? 'checkmark-circle' : 'close-circle'}
            size={24}
            color={correct ? GREEN : CORAL}
          />
        </View>
      </View>
    );
  }

  const inputProps = (part: Part) => ({
    value: value[part],
    onChangeText: (text: string) => {
      if (isValidPart(text)) onChange({ ...value, [part]: text });
    },
    onFocus: () => setFocused(part),
    onBlur: () => setFocused((current) => (current === part ? null : current)),
    editable,
    keyboardType: 'number-pad' as const,
    submitBehavior: 'submit' as const,
    maxFontSizeMultiplier: MAX_FONT_SCALE,
    selectionColor: accentColor,
    accessibilityLabel: LABELS[part],
    className: 'font-manrope-bold text-2xl text-center',
    style: {
      width: Math.max(PART_MIN_WIDTH, value[part].length * digitWidth + PART_PADDING),
      height: PART_HEIGHT,
      paddingVertical: 0,
      paddingHorizontal: 0,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: focused === part ? accentColor : 'transparent',
      backgroundColor: value[part] === '' ? withAlpha(theme.textPrimary, 0.08) : 'transparent',
      color: theme.textPrimary,
    },
  });

  return (
    <View>
      <View
        style={{
          ...frame,
          flexDirection: 'row',
          gap: 8,
          borderColor: withAlpha(theme.textPrimary, 0.12),
          backgroundColor: theme.surface,
        }}
      >
        <TextInput
          {...inputProps('whole')}
          returnKeyType="next"
          inputAccessoryViewButtonLabel="Dalej"
          onSubmitEditing={() => numeratorRef.current?.focus()}
        />
        <View style={{ alignItems: 'center' }}>
          <TextInput
            ref={numeratorRef}
            {...inputProps('numerator')}
            returnKeyType="next"
            inputAccessoryViewButtonLabel="Dalej"
            onSubmitEditing={() => denominatorRef.current?.focus()}
          />
          <View
            style={{
              alignSelf: 'stretch',
              height: 2,
              marginVertical: 3,
              backgroundColor: fractionStarted ? theme.textPrimary : withAlpha(theme.textPrimary, 0.3),
            }}
          />
          <TextInput
            ref={denominatorRef}
            {...inputProps('denominator')}
            returnKeyType="done"
            inputAccessoryViewButtonLabel={submitLabel}
            onSubmitEditing={onSubmit}
          />
        </View>
      </View>
      {hasZeroDenominator(value) && (
        <Text
          accessibilityLiveRegion="polite"
          className="font-manrope-semibold text-sm"
          style={{ color: theme.textPrimary, marginTop: 8 }}
        >
          Mianownik nie może być zerem
        </Text>
      )}
    </View>
  );
}
