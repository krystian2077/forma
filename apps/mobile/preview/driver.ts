/* eslint-disable no-console -- the console is the only voice of the preview */
/** Longer than react-native-web waits before it believes a finger. */
const HOLD_MS = 70;
const SETTLE_MS = 60;

const wait = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const middleOf = (element: Element) => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x: x + width / 2, y: y + height / 2 };
};

interface Point {
  readonly x: number;
  readonly y: number;
}

function send(target: Element, type: string, { x, y }: Point): void {
  const place = { clientX: x, clientY: y, pageX: x, pageY: y, screenX: x, screenY: y };
  const touch = new Touch({ identifier: 1, target, ...place });
  const touches = type === 'touchend' ? [] : [touch];
  const event = { bubbles: true, cancelable: true, touches, targetTouches: touches };
  target.dispatchEvent(new TouchEvent(type, { ...event, changedTouches: [touch] }));
  const pointer = { touchstart: 'pointerdown', touchmove: 'pointermove', touchend: 'pointerup' };
  const name = pointer[type as keyof typeof pointer];
  const pressed = type === 'touchend' ? 0 : 1;
  const kind = { pointerId: 1, pointerType: 'mouse', isPrimary: true, buttons: pressed };
  target.dispatchEvent(
    new PointerEvent(name, { bubbles: true, cancelable: true, ...kind, ...place }),
  );
}

const plain = (text: string | null): string => (text ?? '').replace(/ /g, ' ');

/** Everything that is on the screen and has a name, the way a screen reader would find it. */
const named = (label: string): HTMLElement[] =>
  [...document.querySelectorAll<HTMLElement>('[aria-label]')].filter(
    (element) =>
      plain(element.getAttribute('aria-label')) === label && element.offsetParent !== null,
  );

function find(label: string, index: number): HTMLElement {
  const element = named(label).at(index);
  if (!element) throw new Error(`Nothing called "${label}" on the screen`);
  return element;
}

/** Touches what carries the label; the last one when several do, because it lies on top. */
async function tap(label: string, index = -1): Promise<void> {
  const element = find(label, index);
  element.scrollIntoView({ block: 'nearest' });
  const point = middleOf(element);
  const target = document.elementFromPoint(point.x, point.y) ?? element;
  // What covers the button would receive the touch on a phone as well.
  if (!element.contains(target)) throw new Error(`"${label}" is covered by something`);
  send(target, 'touchstart', point);
  await wait(HOLD_MS);
  send(target, 'touchend', point);
  target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
  await wait(SETTLE_MS);
}

/** Keys of the app's own keypad, for example "42,5". */
async function keys(text: string): Promise<void> {
  for (const key of text) await tap(key === ',' ? 'przecinek' : key);
}

/** Drags by the element with the label, in small steps like a finger. */
async function drag(label: string, distance: number): Promise<void> {
  const element = find(label, -1);
  const start = middleOf(element);
  const steps = 12;
  send(element, 'touchstart', start);
  for (let step = 1; step <= steps; step += 1) {
    await wait(20);
    send(element, 'touchmove', { x: start.x, y: start.y + (distance * step) / steps });
  }
  send(element, 'touchend', { x: start.x, y: start.y + distance });
  await wait(4 * SETTLE_MS);
}

const labels = (): string[] =>
  [...document.querySelectorAll<HTMLElement>('[aria-label]')]
    .filter((element) => element.offsetParent !== null)
    .map((element) => plain(element.getAttribute('aria-label')));

/** What the console complained about since the start: on a phone these are red screens. */
const complaints: string[] = [];
window.addEventListener('unhandledrejection', ({ reason }) => {
  complaints.push(`Unhandled: ${String(reason)}`);
});
const complain = console.error;
console.error = (...args: unknown[]) => {
  complaints.push(args.map(String).join(' ').slice(0, 400));
  complain(...args);
};

/** For whoever looks at the preview without hands. */
export const driver = { tap, keys, drag, labels, wait, complaints };
