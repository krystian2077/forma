import { useEffect, useState } from 'react';

import { useContainer } from '@/composition/ContainerProvider';
import { Duration } from '@/core/domain/Duration';
import { formatDuration } from '@/platform/format/format';
import { Text, type TextProps } from '@/ui';

const SECOND = 1000;

interface ElapsedProps extends Pick<TextProps, 'variant' | 'color'> {
  readonly since: Date;
}

/** Ticks alone: the screen around it is not drawn again every second. */
export function Elapsed({ since, ...text }: ElapsedProps) {
  const { clock } = useContainer();
  const [now, setNow] = useState(() => clock.now().getTime());
  useEffect(() => {
    const timer = setInterval(() => setNow(clock.now().getTime()), SECOND);
    return () => clearInterval(timer);
  }, [clock]);
  const seconds = Math.max(0, Math.floor((now - since.getTime()) / SECOND));
  const duration = Duration.fromSeconds(seconds);
  return <Text {...text}>{duration.ok ? formatDuration(duration.value) : ''}</Text>;
}
