import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import Svg, { Circle as SvgCircle, Line as SvgLine, Path as SvgPath } from 'react-native-svg';

type Animated<Value> = Value | { get(): Value };

const isShared = <Value,>(value: Animated<Value>): value is { get(): Value } =>
  typeof value === 'object' && value !== null && 'get' in value;

const read = <Value,>(value: Animated<Value>): Value => (isShared(value) ? value.get() : value);

/** Follows an animation frame by frame. Slow, and good enough to look at. */
function useCurrent<Value>(value: Animated<Value>): Value {
  const [current, setCurrent] = useState(() => read(value));
  useEffect(() => {
    let frame = 0;
    const look = () => {
      setCurrent(read(value));
      if (isShared(value)) frame = requestAnimationFrame(look);
    };
    frame = requestAnimationFrame(look);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return current;
}

class PathBuilder {
  private text = '';

  moveTo(x: number, y: number) {
    this.text += `M${x} ${y}`;
  }

  lineTo(x: number, y: number) {
    this.text += `L${x} ${y}`;
  }

  close() {
    this.text += 'Z';
  }

  addArc({ x, y, width, height }: Rect, start: number, sweep: number) {
    const point = (degrees: number) => {
      const angle = (degrees * Math.PI) / 180;
      const [rx, ry] = [width / 2, height / 2];
      return `${x + rx + rx * Math.cos(angle)} ${y + ry + ry * Math.sin(angle)}`;
    };
    const arc = `A${width / 2} ${height / 2} 0 0 1`;
    const middle = start + sweep / 2;
    this.text += `M${point(start)}${arc} ${point(middle)}${arc} ${point(start + sweep)}`;
  }

  build() {
    return this.text;
  }
}

interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export const Skia = {
  PathBuilder: { Make: () => new PathBuilder() },
  XYWHRect: (...[x, y, width, height]: [number, number, number, number]): Rect => ({
    x,
    y,
    width,
    height,
  }),
};

export const useCanvasRef = () => ({ current: null });
export const vec = (x: number, y: number) => ({ x, y });
export const DashPathEffect = () => null;

export const Canvas = ({ style, children }: ViewProps & { readonly children?: ReactNode }) => {
  const { width, height } = StyleSheet.flatten(style) ?? {};
  return (
    <View style={style}>
      <Svg width={Number(width)} height={Number(height)}>
        {children}
      </Svg>
    </View>
  );
};

interface PathProps {
  readonly path: string;
  readonly color: Animated<string>;
  readonly style?: 'stroke' | 'fill';
  readonly strokeWidth?: number;
  readonly strokeCap?: 'round';
  readonly start?: number;
  readonly end?: Animated<number>;
  readonly opacity?: Animated<number>;
}

export function Path(props: PathProps) {
  const { path, color, style = 'fill', strokeWidth = 1, strokeCap, end = 1, opacity = 1 } = props;
  const paint = useCurrent(color);
  const part = useCurrent(end);
  const visible = useCurrent(opacity);
  const isStroke = style === 'stroke';
  return (
    <SvgPath
      d={path}
      opacity={visible}
      fill={isStroke ? 'none' : paint}
      stroke={isStroke ? paint : 'none'}
      strokeWidth={strokeWidth}
      {...(strokeCap ? { strokeLinecap: strokeCap } : {})}
      {...(part < 1 ? { pathLength: 1, strokeDasharray: `${part} 1` } : {})}
    />
  );
}

interface CircleProps {
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
  readonly color: Animated<string>;
  readonly opacity?: Animated<number>;
}

export function Circle({ cx, cy, r, color, opacity = 1 }: CircleProps) {
  const paint = useCurrent(color);
  const visible = useCurrent(opacity);
  return <SvgCircle cx={cx} cy={cy} r={r} fill={paint} opacity={visible} />;
}

interface LineProps {
  readonly p1: { readonly x: number; readonly y: number };
  readonly p2: { readonly x: number; readonly y: number };
  readonly color: Animated<string>;
  readonly strokeWidth?: number;
}

export function Line({ p1, p2, color, strokeWidth = 1 }: LineProps) {
  const paint = useCurrent(color);
  return (
    <SvgLine x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={paint} strokeWidth={strokeWidth} />
  );
}
