import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { FractionInput } from '../FractionInput';
import { Text } from '../Text';
import { AnswerFormat } from '../../lib/answerFormat';
import { EMPTY_FRACTION, FractionParts, formatFractionAnswer } from '../../lib/fractionAnswer';
import { ThemeTokens, withAlpha } from '../../lib/theme';

type TimedShortAnswerProps = {
  answerFormat: AnswerFormat;
  theme: ThemeTokens;
  onAnswer: (answerText: string) => void;
};

export function TimedShortAnswer({ answerFormat, theme, onAnswer }: TimedShortAnswerProps) {
  const [value, setValue] = useState('');
  const [fraction, setFraction] = useState<FractionParts>(EMPTY_FRACTION);
  const answer = answerFormat === 'fraction' ? formatFractionAnswer(fraction) : value.trim() || null;
  const disabled = answer == null;

  const submit = () => {
    if (answer != null) onAnswer(answer);
  };

  return (
    <View style={{ gap: 12 }}>
      {answerFormat === 'fraction' ? (
        <FractionInput
          value={fraction}
          onChange={setFraction}
          onSubmit={submit}
          submitLabel="Dalej"
          theme={theme}
          accentColor={theme.accent}
        />
      ) : (
        <TextInput
          value={value}
          onChangeText={setValue}
          autoFocus
          keyboardType="decimal-pad"
          placeholder="Wpisz odpowiedź"
          placeholderTextColor={withAlpha(theme.textPrimary, 0.35)}
          onSubmitEditing={submit}
          className="font-manrope-bold text-xl"
          style={{
            height: 56,
            paddingVertical: 0,
            paddingHorizontal: 16,
            borderRadius: 16,
            borderWidth: 1.5,
            borderColor: theme.surfaceBorder,
            backgroundColor: theme.surface,
            color: theme.textPrimary,
          }}
        />
      )}
      <Pressable
        onPress={submit}
        disabled={disabled}
        className="rounded-full py-4 items-center"
        style={{ backgroundColor: theme.accent, opacity: disabled ? 0.4 : 1 }}
      >
        <Text className="font-manrope-extrabold text-base" style={{ color: theme.accentInk }}>
          Dalej
        </Text>
      </Pressable>
    </View>
  );
}
