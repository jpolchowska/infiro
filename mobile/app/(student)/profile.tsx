import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../../components/Text';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabBar } from '../../components/student/BottomTabBar';
import { ErrorState } from '../../components/student/ErrorState';
import { InterestIcon } from '../../components/student/InterestIcon';
import { logout } from '../../lib/auth';
import { formatShortDate } from '../../lib/formatDate';
import { DEFAULT_INTEREST, INTERESTS } from '../../lib/interests';
import {
  LastLevelingTest,
  StudentMe,
  getLevelingTestHistory,
  getMe,
} from '../../lib/student';
import { headingFont, useTheme, withAlpha } from '../../lib/theme';

export default function ProfileScreen() {
  const theme = useTheme();
  const [me, setMe] = useState<StudentMe | null>(null);
  const [history, setHistory] = useState<LastLevelingTest[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setError(false);
    Promise.all([getMe(), getLevelingTestHistory()])
      .then(([meData, historyData]) => {
        if (active) {
          setMe(meData);
          setHistory(historyData);
        }
      })
      .catch((err) => {
        console.warn('Failed to load profile:', err);
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const handleLogout = async () => {
    try {
      await logout();
      router.replace('/');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const pickedInterest = INTERESTS.find((i) => i.id === me?.interest) ?? null;
  const isNeutral = me?.interest === DEFAULT_INTEREST;

  if (error) {
    return (
      <View className="flex-1" style={{ backgroundColor: theme.bg }}>
        <SafeAreaView className="flex-1" edges={['top']}>
          <ErrorState onRetry={() => setAttempt((a) => a + 1)} />
        </SafeAreaView>
        <BottomTabBar />
      </View>
    );
  }

  if (!me || !history) {
    return (
      <View className="flex-1" style={{ backgroundColor: theme.bg }}>
        <SafeAreaView className="flex-1" edges={['top']}>
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={theme.textPrimary} />
          </View>
        </SafeAreaView>
        <BottomTabBar />
      </View>
    );
  }

  const cardStyle = {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.surfaceBorder,
    shadowColor: theme.textPrimary,
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  };

  return (
    <View className="flex-1" style={{ backgroundColor: theme.bg }}>
      <SafeAreaView className="flex-1" edges={['top']}>
        <ScrollView
          className="flex-1 px-5"
          contentContainerStyle={{ paddingTop: 8, paddingBottom: 118 }}
          showsVerticalScrollIndicator={false}
        >
          <Text
            className="mb-5"
            style={{ color: theme.textPrimary, ...headingFont(theme, 27, 31) }}
          >
            Profil
          </Text>

          <View
            className="flex-row items-center"
            style={{
              ...cardStyle,
              borderRadius: 20,
              paddingVertical: 20,
              paddingHorizontal: 18,
              gap: 16,
              marginBottom: 24,
            }}
          >
            <View
              className="items-center justify-center"
              style={{
                width: 52,
                height: 52,
                borderRadius: 100,
                backgroundColor: withAlpha(theme.textPrimary, 0.08),
                borderWidth: 1,
                borderColor: withAlpha(theme.textPrimary, 0.15),
              }}
            >
              <Ionicons name="person" size={22} color={theme.textPrimary} />
            </View>
            <View className="flex-1">
              <Text className="font-manrope-semibold text-xs" style={{ color: theme.textSecondary }}>
                Twój login
              </Text>
              <Text className="font-manrope-extrabold text-xl" style={{ color: theme.textPrimary }}>
                {me.username ?? 'Uczeń'}
              </Text>
            </View>
          </View>

          <Text
            style={{ color: theme.textSecondary, letterSpacing: 1.4 }}
            className="font-manrope-bold text-[12px] uppercase mb-3"
          >
            Motyw aplikacji
          </Text>
          {pickedInterest ? (
            <View
              className="flex-row items-center mb-6"
              style={{ ...cardStyle, borderRadius: 17, paddingVertical: 14, paddingHorizontal: 18, gap: 14 }}
            >
              <View
                className="items-center justify-center"
                style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: pickedInterest.tile }}
              >
                <InterestIcon id={pickedInterest.id} size={24} />
              </View>
              <Text
                className="flex-1 font-manrope-extrabold text-[15px]"
                style={{ color: theme.textPrimary }}
              >
                {pickedInterest.label}
              </Text>
              <Pressable
                onPress={() => router.push('/(student)/interests?from=profile')}
                style={{ backgroundColor: theme.surfaceMuted, borderRadius: 100, paddingVertical: 9, paddingHorizontal: 14 }}
              >
                <Text className="font-manrope-bold text-xs" style={{ color: theme.textPrimary }}>
                  Zmień
                </Text>
              </Pressable>
            </View>
          ) : (
            <View
              className="flex-row items-center mb-6"
              style={{ ...cardStyle, borderRadius: 17, paddingVertical: 14, paddingHorizontal: 18, gap: 14 }}
            >
              <View
                className="items-center justify-center"
                style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: theme.surfaceMuted }}
              >
                <Ionicons name="sparkles-outline" size={22} color={theme.textSecondary} />
              </View>
              <Text
                className="flex-1 font-manrope-extrabold text-[15px]"
                style={{ color: theme.textPrimary }}
              >
                {isNeutral ? 'Neutralny' : 'Nie wybrano'}
              </Text>
              <Pressable
                onPress={() => router.push('/(student)/interests?from=profile')}
                style={{ backgroundColor: theme.surfaceMuted, borderRadius: 100, paddingVertical: 9, paddingHorizontal: 14 }}
              >
                <Text className="font-manrope-bold text-xs" style={{ color: theme.textPrimary }}>
                  {isNeutral ? 'Zmień' : 'Wybierz'}
                </Text>
              </Pressable>
            </View>
          )}

          <Text
            style={{ color: theme.textSecondary, letterSpacing: 1.4 }}
            className="font-manrope-bold text-[12px] uppercase mb-3"
          >
            Testy poziomujące
          </Text>
          <View style={{ ...cardStyle, borderRadius: 17, paddingHorizontal: 18, marginBottom: 24 }}>
            {history.map((attempt, index) => (
              <View
                key={`${attempt.completedAt}-${index}`}
                className="flex-row items-center"
                style={{
                  gap: 12,
                  paddingVertical: 13,
                  borderBottomWidth: 1,
                  borderBottomColor: theme.surfaceBorder,
                }}
              >
                <Text className="flex-1 font-manrope-bold text-[13px]" style={{ color: theme.textPrimary }}>
                  {formatShortDate(attempt.completedAt)}
                </Text>
                <Text
                  className="font-manrope-extrabold text-[15px]"
                  style={{ width: 44, textAlign: 'right', color: theme.textPrimary }}
                >
                  {attempt.score}/{attempt.total}
                </Text>
              </View>
            ))}
            <Text style={{ color: theme.textSecondary, paddingVertical: 13 }} className="font-manrope-medium text-xs leading-5">
              Test wraca co jakiś czas i sprawdza Twój poziom.
            </Text>
          </View>

          <Text
            style={{ color: theme.textSecondary, letterSpacing: 1.4 }}
            className="font-manrope-bold text-[12px] uppercase mb-3"
          >
            Ustawienia
          </Text>
          <View style={{ ...cardStyle, borderRadius: 17, overflow: 'hidden', marginBottom: 24 }}>
            <View
              className="flex-row items-center"
              style={{ borderBottomWidth: 1, borderBottomColor: theme.surfaceBorder, paddingVertical: 16, paddingHorizontal: 18, gap: 12 }}
            >
              <Text className="flex-1 font-manrope-bold text-[15px]" style={{ color: theme.textPrimary }}>
                Język
              </Text>
              <Text style={{ color: theme.textSecondary }} className="font-manrope-semibold text-[13px]">
                Polski
              </Text>
            </View>
            <Pressable
              onPress={() => router.push('/documents/terms')}
              accessibilityRole="button"
              className="flex-row items-center active:opacity-80"
              style={{ borderBottomWidth: 1, borderBottomColor: theme.surfaceBorder, paddingVertical: 16, paddingHorizontal: 18, gap: 12 }}
            >
              <Text className="flex-1 font-manrope-bold text-[15px]" style={{ color: theme.textPrimary }}>
                Regulamin
              </Text>
              <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
            </Pressable>
            <Pressable
              onPress={() => router.push('/documents/privacy')}
              accessibilityRole="button"
              className="flex-row items-center active:opacity-80"
              style={{ borderBottomWidth: 1, borderBottomColor: theme.surfaceBorder, paddingVertical: 16, paddingHorizontal: 18, gap: 12 }}
            >
              <Text className="flex-1 font-manrope-bold text-[15px]" style={{ color: theme.textPrimary }}>
                Polityka prywatności
              </Text>
              <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
            </Pressable>
            <View className="flex-row items-center" style={{ paddingVertical: 16, paddingHorizontal: 18 }}>
              <Text className="flex-1 font-manrope-bold text-[15px]" style={{ color: theme.textPrimary }}>
                O aplikacji
              </Text>
              <Text style={{ color: theme.textSecondary }} className="font-manrope-semibold text-[13px]">
                Wersja testowa
              </Text>
            </View>
          </View>

          <Pressable
            onPress={handleLogout}
            className="items-center justify-center"
            style={{ borderRadius: 100, height: 56, backgroundColor: theme.accent }}
          >
            <Text className="font-manrope-extrabold text-base" style={{ color: theme.accentInk }}>
              Wyloguj się
            </Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
      <BottomTabBar />
    </View>
  );
}
