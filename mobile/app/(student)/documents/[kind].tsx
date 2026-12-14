import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '../../../components/Text';
import { documentFor } from '../../../lib/documents';
import { useTheme, withAlpha } from '../../../lib/theme';

export default function DocumentScreen() {
  const theme = useTheme();
  const { kind } = useLocalSearchParams<{ kind: string }>();
  const document = documentFor(kind);

  return (
    <View className="flex-1" style={{ backgroundColor: theme.bg }}>
      <SafeAreaView className="flex-1" edges={['top']}>
        <View
          className="flex-row items-center justify-between px-5"
          style={{ paddingTop: 4, paddingBottom: 8 }}
        >
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Zamknij"
            className="w-9 h-9 rounded-full items-center justify-center"
            style={{ backgroundColor: withAlpha(theme.textPrimary, 0.06) }}
          >
            <Ionicons name="close" size={18} color={theme.textPrimary} />
          </Pressable>
          <Text
            accessibilityRole="header"
            className="font-manrope-semibold text-[13px]"
            style={{ color: theme.textSecondary }}
          >
            {document.title}
          </Text>
          <View className="w-9" />
        </View>

        {document.sections.length === 0 ? (
          <View className="flex-1 items-center justify-center px-8">
            <Text className="font-manrope-extrabold text-lg text-center" style={{ color: theme.textPrimary }}>
              {document.unavailable}
            </Text>
            <Text
              className="font-manrope-medium text-[13px] text-center mt-2"
              style={{ color: theme.textSecondary }}
            >
              Pojawi się tutaj wkrótce.
            </Text>
          </View>
        ) : (
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 40 }}
            showsVerticalScrollIndicator={false}
          >
            {document.sections.map((section, i) => (
              <View key={i} style={{ marginTop: i === 0 ? 8 : 26 }}>
                <Text
                  accessibilityRole="header"
                  className="text-[19px]"
                  style={{ color: theme.textPrimary, fontFamily: theme.headingFontFamily }}
                >
                  {section.title}
                </Text>
                {section.paragraphs.map((paragraph, j) => (
                  <Text
                    key={j}
                    className="font-manrope-medium text-[16px] leading-[24px]"
                    style={{ color: theme.textPrimary, marginTop: 8 }}
                  >
                    {paragraph}
                  </Text>
                ))}
              </View>
            ))}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}
