import { Stack } from 'expo-router';
import { useRequiredStepCheck } from '../../lib/session';
import { ThemeProvider } from '../../lib/theme';

export default function StudentLayout() {
  useRequiredStepCheck();

  return (
    <ThemeProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="home" options={{ animation: 'fade', animationDuration: 150 }} />
        <Stack.Screen name="sections/index" options={{ animation: 'fade', animationDuration: 150 }} />
        <Stack.Screen name="sections/[id]" options={{ animation: 'fade', animationDuration: 150 }} />
        <Stack.Screen name="subsections/[id]" options={{ animation: 'fade', animationDuration: 150 }} />
        <Stack.Screen name="profile" options={{ animation: 'fade', animationDuration: 150 }} />
        <Stack.Screen name="activation" options={{ animation: 'fade', animationDuration: 150 }} />
        <Stack.Screen name="documents/[kind]" options={{ animation: 'fade', animationDuration: 150 }} />
        <Stack.Screen name="interests" options={{ animation: 'fade', animationDuration: 150 }} />
        <Stack.Screen name="leveling-test" options={{ animation: 'fade', animationDuration: 150 }} />
        <Stack.Screen name="tasks/[id]" options={{ animation: 'fade', animationDuration: 150 }} />
        <Stack.Screen name="timed/[subsectionId]" options={{ animation: 'fade', animationDuration: 150 }} />
        <Stack.Screen name="ebooks/[subsectionId]" options={{ animation: 'fade', animationDuration: 150 }} />
        <Stack.Screen name="final-test/[sectionId]" options={{ animation: 'fade', animationDuration: 150 }} />
      </Stack>
    </ThemeProvider>
  );
}
