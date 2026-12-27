import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, View } from 'react-native';
import { Text } from '../components/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DOCUMENT_TITLES, type DocumentKind } from '../lib/documents';
import { CLIENT_ID, KEYCLOAK_URL, REALM, restoreSession, saveTokens } from '../lib/auth';
import { startRoute } from '../lib/session';

WebBrowser.maybeCompleteAuthSession();

const EXPO_GO_HOST =
  Platform.OS === 'android' && isRunningInExpoGo() ? Constants.expoConfig?.hostUri : undefined;
const REDIRECT_URI = EXPO_GO_HOST ? `exp://${EXPO_GO_HOST}` : AuthSession.makeRedirectUri({ scheme: 'infiro' });

const DOCUMENT_KINDS: DocumentKind[] = ['terms', 'privacy'];

export default function LoginScreen() {
  const [checkingSession, setCheckingSession] = useState(true);
  const discovery = AuthSession.useAutoDiscovery(`${KEYCLOAK_URL}/realms/${REALM}`);

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: CLIENT_ID,
      redirectUri: REDIRECT_URI,
      scopes: ['openid', 'profile', 'offline_access'],
    },
    discovery
  );

  useEffect(() => {
    let active = true;
    (async () => {
      const accessToken = await restoreSession();
      if (!active) return;
      if (accessToken) {
        router.replace(await startRoute(accessToken));
      } else {
        setCheckingSession(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleAuthResponse = async () => {
      if (response?.type !== 'success' || !response.params.code || !discovery) return;

      try {
        const tokenResult = await AuthSession.exchangeCodeAsync(
          {
            clientId: CLIENT_ID,
            code: response.params.code,
            redirectUri: REDIRECT_URI,
            extraParams: {
              code_verifier: request?.codeVerifier || '',
            },
          },
          discovery
        );

        await saveTokens(tokenResult.accessToken, tokenResult.refreshToken);
        router.replace(await startRoute(tokenResult.accessToken));
      } catch (error) {
        console.error('Token exchange failed:', error);
      }
    };

    handleAuthResponse();
  }, [response, discovery, request]);

  if (checkingSession) {
    return (
      <View className="flex-1 bg-infiro-navy items-center justify-center">
        <ActivityIndicator color="#fefefe" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-infiro-navy" style={{ overflow: 'hidden' }}>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: -90,
          right: -70,
          width: 240,
          height: 240,
          borderRadius: 999,
          backgroundColor: '#ff5f55',
          opacity: 0.14,
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          bottom: 10,
          left: -100,
          width: 280,
          height: 280,
          borderRadius: 999,
          backgroundColor: '#c873d9',
          opacity: 0.12,
        }}
      />

      <SafeAreaView className="flex-1" edges={['top', 'bottom']}>
        <View className="flex-1 px-6" style={{ paddingTop: 12, paddingBottom: 20 }}>
          <Image
            source={require('../assets/infiro-logo-inverse.png')}
            style={{ width: 150, height: 96, marginTop: -14, marginLeft: -22 }}
            resizeMode="contain"
          />

          <View className="flex-1 justify-center">
            <Text className="text-infiro-white font-manrope-extrabold text-[40px] leading-[44px] mb-3">
              Cześć!
            </Text>
            <Text style={{ color: '#b6bdec' }} className="font-manrope-medium text-[15px] leading-[22px]">
              Matematyka krok po kroku, w Twoim tempie.
            </Text>
          </View>

          <Pressable
            onPress={() => promptAsync({ preferEphemeralSession: true })}
            disabled={!request}
            className="bg-infiro-coral rounded-2xl py-4 items-center active:opacity-80"
            style={{
              shadowColor: '#ff5f55',
              shadowOpacity: 0.5,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 8 },
              elevation: 8,
            }}
          >
            {!request ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text className="text-infiro-white font-manrope-semibold text-base">Zaloguj się</Text>
            )}
          </Pressable>
          <Text style={{ color: '#8f9adf' }} className="font-manrope-medium text-[13px] text-center mt-3">
            Zaloguj się otrzymanym kontem
          </Text>
          <View className="flex-row flex-wrap justify-center" style={{ columnGap: 24, marginTop: 14 }}>
            {DOCUMENT_KINDS.map((kind) => (
              <Pressable
                key={kind}
                onPress={() => router.push(`/documents/${kind}`)}
                hitSlop={8}
                accessibilityRole="link"
                className="py-1.5 active:opacity-80"
              >
                <Text className="text-infiro-white font-manrope-semibold text-[13px] underline">
                  {DOCUMENT_TITLES[kind]}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}