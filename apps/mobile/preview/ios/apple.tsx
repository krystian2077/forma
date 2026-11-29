import { Pressable, Text, type PressableProps } from 'react-native';

const COLORS = { button: '#FFFFFF', text: '#000000' };

export const AppleAuthenticationButtonType = { CONTINUE: 1 };
export const AppleAuthenticationButtonStyle = { WHITE: 1, BLACK: 2, WHITE_OUTLINE: 3 };
export const AppleAuthenticationScope = { FULL_NAME: 0, EMAIL: 1 };
export const signInAsync = () => Promise.reject(new Error('There is no Apple in the preview'));

interface AppleButtonProps extends PressableProps {
  readonly cornerRadius?: number;
}

/** The system draws the real one. */
export const AppleAuthenticationButton = ({ onPress, cornerRadius = 0 }: AppleButtonProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel="Kontynuuj z Apple"
    onPress={onPress}
    style={{
      height: 56,
      width: '100%',
      borderRadius: cornerRadius,
      backgroundColor: COLORS.button,
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <Text style={{ color: COLORS.text, fontSize: 19, fontWeight: '600' }}>Kontynuuj z Apple</Text>
  </Pressable>
);
