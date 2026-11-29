import { spring } from '@forma/design';

/** Never overshoots: a ring past its goal, or a bar past its value, would be a lie. */
export const gentleSpring = { ...spring.gentle, overshootClamping: true };
