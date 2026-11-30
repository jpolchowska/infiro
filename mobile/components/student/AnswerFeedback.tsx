import Ionicons from '@expo/vector-icons/Ionicons';
import { Fragment } from 'react';
import { View } from 'react-native';
import { Text } from '../Text';
import { MathText } from '../MathText';
import { describeFraction } from '../../lib/fractionAnswer';
import { useTheme, withAlpha } from '../../lib/theme';

const GREEN = '#1f9d63';
const CORAL = '#ff5f55';

type AnswerFeedbackProps =
  | { kind: 'correct' }
  | { kind: 'retry'; attemptsLeft: number }
  | { kind: 'revealed'; solutions: string[] };

export function AnswerFeedback(props: AnswerFeedbackProps) {
  const theme = useTheme();

  if (props.kind === 'correct') {
    return (
      <View
        className="flex-row items-center"
        style={{ gap: 12, padding: 16, borderRadius: 16, backgroundColor: 'rgba(31,157,99,0.1)' }}
      >
        <Ionicons name="checkmark-circle" size={26} color={GREEN} />
        <Text className="font-manrope-extrabold text-[16px]" style={{ color: GREEN }}>
          Dobrze!
        </Text>
      </View>
    );
  }

  if (props.kind === 'retry') {
    return (
      <View
        className="flex-row items-center"
        style={{ gap: 12, padding: 16, borderRadius: 16, backgroundColor: 'rgba(255,95,85,0.1)' }}
      >
        <Ionicons name="refresh-circle" size={26} color={CORAL} />
        <View className="flex-1">
          <Text className="font-manrope-extrabold text-[16px]" style={{ color: CORAL }}>
            Spróbuj jeszcze raz
          </Text>
          <Text className="font-manrope-semibold text-[13px] mt-0.5" style={{ color: '#8b93bd' }}>
            {props.attemptsLeft === 1 ? 'Została ostatnia próba' : `Zostały ${props.attemptsLeft} próby`}
          </Text>
        </View>
      </View>
    );
  }

  const textClass = theme.isDark ? 'text-infiro-white' : 'text-infiro-navy';

  return (
    <View style={{ padding: 16, borderRadius: 16, backgroundColor: withAlpha(theme.textPrimary, 0.06) }}>
      <Text className="font-manrope-bold text-xs uppercase" style={{ color: theme.textSecondary, letterSpacing: 1 }}>
        Poprawna odpowiedź
      </Text>
      <View className="flex-row flex-wrap items-center" style={{ marginTop: 6, gap: 10 }}>
        {props.solutions.map((solution, i) => {
          const description = describeFraction(solution);
          return (
            <Fragment key={i}>
              {i > 0 && (
                <Text className="font-manrope-semibold text-[15px]" style={{ color: theme.textSecondary }}>
                  lub
                </Text>
              )}
              <View
                accessible={description != null}
                accessibilityLabel={description ?? undefined}
                style={{ maxWidth: '100%' }}
              >
                <MathText className={`${textClass} font-manrope-extrabold text-[18px]`} color={theme.textPrimary}>
                  {solution}
                </MathText>
              </View>
            </Fragment>
          );
        })}
      </View>
    </View>
  );
}
