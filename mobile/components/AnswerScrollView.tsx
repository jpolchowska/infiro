import { useEffect, useRef } from 'react';
import { Keyboard, ScrollView, type ScrollViewInstance, type ScrollViewProps } from 'react-native';

type AnswerScrollViewProps = Pick<ScrollViewProps, 'children' | 'contentContainerStyle'>;

export function AnswerScrollView({ children, contentContainerStyle }: AnswerScrollViewProps) {
  const scrollRef = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
    return () => subscription.remove();
  }, []);

  const keepAnswerVisible = () => {
    if (Keyboard.isVisible()) scrollRef.current?.scrollToEnd({ animated: true });
  };

  return (
    <ScrollView
      ref={scrollRef}
      className="flex-1"
      contentContainerStyle={contentContainerStyle}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      onLayout={keepAnswerVisible}
      onContentSizeChange={keepAnswerVisible}
    >
      {children}
    </ScrollView>
  );
}
