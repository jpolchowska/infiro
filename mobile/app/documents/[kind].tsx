import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '../../components/Text';
import { ErrorState } from '../../components/student/ErrorState';
import { AppDocument, DOCUMENT_TITLES, DocumentKind, documentPdfUrl, getDocument } from '../../lib/documents';
import { formatNumericDate } from '../../lib/formatDate';
import { NEUTRAL_THEME as theme, withAlpha } from '../../lib/theme';

export default function DocumentScreen() {
  const params = useLocalSearchParams<{ kind: string; version?: string }>();
  const kind: DocumentKind = params.kind === 'privacy' ? 'privacy' : 'terms';
  const [document, setDocument] = useState<AppDocument | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setError(false);
    getDocument(kind, params.version)
      .then((data) => {
        if (active) setDocument(data);
      })
      .catch((err) => {
        console.warn('Failed to load document:', err);
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [kind, params.version, attempt]);

  const downloadPdf = async (current: AppDocument) => {
    try {
      await Linking.openURL(documentPdfUrl(current));
    } catch (err) {
      console.warn('Failed to open document PDF:', err);
      Alert.alert('Nie udało się pobrać pliku', 'Spróbuj ponownie za chwilę.');
    }
  };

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
            {DOCUMENT_TITLES[kind]}
          </Text>
          <View className="w-9" />
        </View>

        {error ? (
          <ErrorState onRetry={() => setAttempt((n) => n + 1)} />
        ) : !document ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={theme.textPrimary} />
          </View>
        ) : (
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 }}
            showsVerticalScrollIndicator={false}
          >
            <Text
              accessibilityRole="header"
              className="font-manrope-extrabold text-[27px] leading-[33px]"
              style={{ color: theme.textPrimary }}
            >
              {document.title}
            </Text>
            <Text className="font-manrope-medium text-[14px] mt-1.5" style={{ color: theme.textPrimary }}>
              Wersja {document.version}, obowiązuje od {formatNumericDate(document.effectiveFrom)}
            </Text>
            {document.draft && (
              <Text className="font-manrope-bold text-[14px] mt-1" style={{ color: theme.textPrimary }}>
                Wersja robocza
              </Text>
            )}

            <Pressable
              onPress={() => downloadPdf(document)}
              accessibilityRole="button"
              className="flex-row items-center self-start rounded-full active:opacity-80"
              style={{
                gap: 8,
                marginTop: 16,
                paddingVertical: 11,
                paddingHorizontal: 18,
                backgroundColor: withAlpha(theme.textPrimary, 0.08),
              }}
            >
              <Ionicons name="download-outline" size={18} color={theme.textPrimary} />
              <Text className="font-manrope-bold text-[14px]" style={{ color: theme.textPrimary }}>
                Pobierz PDF
              </Text>
            </Pressable>

            {document.sections.map((section, i) => (
              <View key={i} style={{ marginTop: 26 }}>
                <Text
                  accessibilityRole="header"
                  className="font-manrope-extrabold text-[19px]"
                  style={{ color: theme.textPrimary }}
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
