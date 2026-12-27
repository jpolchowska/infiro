import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '../../components/Text';
import { ErrorState } from '../../components/student/ErrorState';
import { ApiError } from '../../lib/api';
import { logout } from '../../lib/auth';
import type { DocumentKind } from '../../lib/documents';
import { requiredStudentRoute } from '../../lib/session';
import { Activation, completeActivation, getMe } from '../../lib/student';

const NAVY = '#142284';
const CORAL = '#ff5f55';
const WHITE = '#fefefe';
const MUTED = 'rgba(255,255,255,0.7)';
const CARD = 'rgba(255,255,255,0.08)';
const DIVIDER = 'rgba(255,255,255,0.1)';

const STATEMENT_LABELS: Record<string, string> = {
  parent_or_guardian: 'Oświadczam, że jestem rodzicem lub opiekunem prawnym dziecka',
  accept_terms_for_child: 'Akceptuję regulamin w imieniu dziecka',
  accept_terms: 'Akceptuję regulamin aplikacji',
  privacy_notice_read: 'Zapoznałem(-am) się z polityką prywatności',
};

const DOCUMENT_ICONS: Record<DocumentKind, ComponentProps<typeof Ionicons>['name']> = {
  terms: 'document-text-outline',
  privacy: 'shield-checkmark-outline',
};

const ACTIVATION_TEXTS = {
  label: 'Aktywacja konta',
  title: 'Zanim zaczniesz',
  intro: 'Przeczytaj dokumenty i potwierdź oświadczenia.',
  parentIntro: 'Ten krok wykonuje rodzic lub opiekun prawny. Przeczytaj dokumenty i potwierdź oświadczenia.',
  footer: 'Po potwierdzeniu konto zostanie aktywowane.',
  logout: 'Aktywację można dokończyć przy następnym logowaniu.',
};

const RENEWAL_TEXTS = {
  label: 'Nowa wersja dokumentów',
  title: 'Zmieniły się dokumenty',
  intro: 'Przeczytaj nową wersję i potwierdź oświadczenia, aby uczyć się dalej.',
  parentIntro:
    'Zmieniły się dokumenty aplikacji. Ten krok wykonuje rodzic lub opiekun prawny. Przeczytaj nową wersję i potwierdź oświadczenia.',
  footer: 'Po potwierdzeniu można wrócić do nauki.',
  logout: 'Dokumenty można zaakceptować przy następnym logowaniu.',
};

const SAVE_FAILED = 'Nie udało się zapisać. Sprawdź połączenie i spróbuj ponownie.';
const DOCUMENTS_CHANGED = 'Dokumenty właśnie się zmieniły. Przeczytaj je i potwierdź oświadczenia jeszcze raz.';

export default function ActivationScreen() {
  const [activation, setActivation] = useState<Activation | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadError(false);
    getMe()
      .then((me) => {
        if (!active) return;
        const required = requiredStudentRoute(me);
        if (required !== '/(student)/activation' || !me.activation) {
          router.replace(required ?? '/(student)/home');
          return;
        }
        setActivation(me.activation);
      })
      .catch((error) => {
        console.warn('Failed to load activation:', error);
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  if (loadError) {
    return (
      <View className="flex-1" style={{ backgroundColor: NAVY }}>
        <SafeAreaView className="flex-1">
          <ErrorState onRetry={() => setAttempt((n) => n + 1)} />
        </SafeAreaView>
      </View>
    );
  }

  if (!activation) {
    return (
      <View className="flex-1 items-center justify-center" style={{ backgroundColor: NAVY }}>
        <ActivityIndicator color={WHITE} />
      </View>
    );
  }

  const { statements, documents } = activation;
  const texts = activation.status === 'renewal_required' ? RENEWAL_TEXTS : ACTIVATION_TEXTS;
  const forParent = statements.includes('parent_or_guardian');
  const allChecked = statements.every((statement) => checked.has(statement));

  const toggle = (statement: string) => {
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(statement)) next.delete(statement);
      else next.add(statement);
      return next;
    });
  };

  const confirm = async () => {
    if (!allChecked || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      await completeActivation(activation);
      const me = await getMe();
      router.replace(requiredStudentRoute(me) ?? '/(student)/home');
    } catch (error) {
      console.warn('Failed to complete activation:', error);
      setSaving(false);
      if (error instanceof ApiError && error.status === 409) {
        setChecked(new Set());
        setSaveError(DOCUMENTS_CHANGED);
        setAttempt((n) => n + 1);
      } else {
        setSaveError(SAVE_FAILED);
      }
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/');
  };

  const confirmLogout = () => {
    Alert.alert('Wylogować się?', texts.logout, [
      { text: 'Zostań', style: 'cancel' },
      { text: 'Wyloguj', style: 'destructive', onPress: handleLogout },
    ]);
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: NAVY }} edges={['top']}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 16, paddingBottom: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={confirmLogout}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Wyloguj się"
          className="w-9 h-9 rounded-full items-center justify-center mb-5"
          style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}
        >
          <Ionicons name="close" size={18} color={WHITE} />
        </Pressable>
        <Text style={{ color: CORAL, letterSpacing: 1.5 }} className="font-manrope-bold text-[12px] uppercase mb-3.5">
          {texts.label}
        </Text>
        <Text
          accessibilityRole="header"
          style={{ color: WHITE }}
          className="font-manrope-extrabold text-[30px] leading-[34px] mb-2"
        >
          {forParent ? 'Panel rodzica lub opiekuna' : texts.title}
        </Text>
        <Text style={{ color: MUTED }} className="font-manrope-medium text-[15px] leading-[22px] mb-[22px]">
          {forParent ? texts.parentIntro : texts.intro}
        </Text>

        <View className="rounded-[17px] overflow-hidden mb-6" style={{ backgroundColor: CARD }}>
          {documents.map((item, index) => (
            <Pressable
              key={item.kind}
              onPress={() => router.push(`/documents/${item.kind}?version=${item.version}`)}
              accessibilityRole="button"
              className="flex-row items-center active:opacity-80"
              style={{
                gap: 12,
                paddingVertical: 16,
                paddingHorizontal: 18,
                borderTopWidth: index > 0 ? 1 : 0,
                borderTopColor: DIVIDER,
              }}
            >
              <Ionicons name={DOCUMENT_ICONS[item.kind]} size={20} color={WHITE} />
              <View className="flex-1">
                <Text className="font-manrope-bold text-[15px]" style={{ color: WHITE }}>
                  {item.title}
                </Text>
                <Text
                  className="font-manrope-semibold text-[13px] mt-0.5"
                  style={{ color: item.updated ? CORAL : MUTED }}
                >
                  {item.updated ? 'Nowa wersja' : 'Wersja'} {item.version}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={MUTED} />
            </Pressable>
          ))}
        </View>

        <View style={{ gap: 10 }}>
          {statements.map((statement) => {
            const isOn = checked.has(statement);
            return (
              <Pressable
                key={statement}
                onPress={() => toggle(statement)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isOn }}
                className="flex-row items-center rounded-[17px] active:opacity-80"
                style={{
                  gap: 14,
                  paddingVertical: 15,
                  paddingHorizontal: 16,
                  backgroundColor: CARD,
                  borderWidth: 2,
                  borderColor: isOn ? CORAL : 'transparent',
                }}
              >
                <View
                  className="items-center justify-center"
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 7,
                    borderWidth: isOn ? 0 : 2,
                    borderColor: 'rgba(255,255,255,0.4)',
                    backgroundColor: isOn ? CORAL : 'transparent',
                  }}
                >
                  {isOn && <Ionicons name="checkmark" size={16} color={WHITE} />}
                </View>
                <Text className="flex-1 font-manrope-semibold text-[15px] leading-[21px]" style={{ color: WHITE }}>
                  {STATEMENT_LABELS[statement] ?? statement}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {saveError && (
          <Text style={{ color: CORAL }} className="font-manrope-semibold text-[14px] mt-4">
            {saveError}
          </Text>
        )}
      </ScrollView>

      <View style={{ paddingHorizontal: 22, paddingTop: 10, paddingBottom: 24 }}>
        <Text style={{ color: MUTED }} className="font-manrope-medium text-[13px] text-center mb-3">
          {texts.footer}
        </Text>
        <Pressable
          onPress={confirm}
          disabled={!allChecked || saving}
          accessibilityState={{ disabled: !allChecked || saving }}
          className="rounded-2xl items-center justify-center"
          style={{
            height: 60,
            backgroundColor: CORAL,
            opacity: !allChecked || saving ? 0.4 : 1,
            shadowColor: CORAL,
            shadowOpacity: allChecked ? 0.5 : 0,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 8 },
            elevation: allChecked ? 8 : 0,
          }}
        >
          {saving ? (
            <ActivityIndicator color={WHITE} />
          ) : (
            <Text className="text-infiro-white font-manrope-extrabold text-[17px]">Potwierdź i przejdź dalej</Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
