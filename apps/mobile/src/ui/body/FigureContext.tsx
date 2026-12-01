import { createContext, useContext } from 'react';

import type { Figure } from './bodyShapes';

/** Whose proportions the body has; the anatomy is the same. */
export const FigureContext = createContext<Figure>('neutral');
export const useFigure = (): Figure => useContext(FigureContext);
