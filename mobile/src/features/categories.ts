import KeyRound from 'lucide-react-native/icons/key-round';
import Package from 'lucide-react-native/icons/package';
import ShoppingBasket from 'lucide-react-native/icons/shopping-basket';
import Zap from 'lucide-react-native/icons/zap';

import { CATEGORIES, CATEGORY_NAMES, type Category } from '../domain/house';
import type { LucideIcon } from '../kit/icons';

export const CATEGORY_ICONS: Record<Category, LucideIcon> = { rent: KeyRound, utilities: Zap, groceries: ShoppingBasket, other: Package };

export const CATEGORY_OPTIONS = CATEGORIES.map((value) => ({ value, label: CATEGORY_NAMES[value], icon: CATEGORY_ICONS[value] }));
