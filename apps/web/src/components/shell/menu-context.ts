import { createContext, useContext } from 'react';

/** Opens the phone menu; null outside the app shell. */
export const MenuContext = createContext<(() => void) | null>(null);

export const useOpenMenu = () => useContext(MenuContext);
