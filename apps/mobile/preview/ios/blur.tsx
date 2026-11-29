import { View, type ViewProps } from 'react-native';

export const BlurView = ({ style }: ViewProps) => (
  <View style={[style, { backdropFilter: 'blur(20px)' } as ViewProps['style']]} />
);
