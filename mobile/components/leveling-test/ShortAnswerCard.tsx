import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { FractionInput } from '../FractionInput';
import { Text } from '../Text';
import { AnswerFormat } from '../../lib/answerFormat';
import { EMPTY_FRACTION, FractionParts, formatFractionAnswer } from '../../lib/fractionAnswer';
import { Accent } from '../../lib/levelingTest';
import { NEUTRAL_THEME } from '../../lib/theme';

type ShortAnswerCardProps = {
  answerFormat: AnswerFormat;
  accent: Accent;
  accentColor: string;
  onAnswer: (answerText: string) => void;
  onSkip: () => void;
};

export function ShortAnswerCard({ answerFormat, accent, accentColor, onAnswer, onSkip }: ShortAnswerCardProps) {
  const [value, setValue] = useState('');
  const [fraction, setFraction] = useState<FractionParts>(EMPTY_FRACTION);
  const [answered, setAnswered] = useState(false);
  const answer = answerFormat === 'fraction' ? formatFractionAnswer(fraction) : value.trim() || null;

  const handleSubmit = () => {
    if (answered || answer == null) return;
    setAnswered(true);
    onAnswer(answer);
  };

  const handleSkip = () => {
    if (answered) return;
    setAnswered(true);
    onSkip();
  };

  const disabled = answer == null || answered;

  return (
    <View>
      {answerFormat === 'fraction' ? (
        <View className="mb-4">
          <FractionInput
            value={fraction}
            onChange={setFraction}
            onSubmit={handleSubmit}
            submitLabel="Dalej"
            theme={NEUTRAL_THEME}
            accentColor={accentColor}
            editable={!answered}
          />
        </View>
      ) : (
        <TextInput
          value={value}
          onChangeText={setValue}
          editable={!answered}
          keyboardType="decimal-pad"
          placeholder="Wpisz odpowiedź"
          placeholderTextColor="#14228455"
          onSubmitEditing={handleSubmit}
          className="border border-infiro-navy/15 rounded-2xl px-4 text-infiro-navy text-xl font-manrope-bold mb-4"
          style={{ height: 56, paddingVertical: 0 }}
        />
      )}
      <Pressable
        onPress={handleSubmit}
        disabled={disabled}
        className={`rounded-2xl py-4 items-center ${disabled ? accent.bgDisabled : accent.bg}`}
      >
        <Text className="text-infiro-white font-manrope-semibold text-base">Dalej</Text>
      </Pressable>

      <Pressable
        onPress={handleSkip}
        disabled={answered}
        className="rounded-2xl py-4 items-center mt-2 bg-infiro-navy/10"
      >
        <Text className="text-infiro-navy font-manrope-semibold text-base">Nie wiem</Text>
      </Pressable>
    </View>
  );
}
