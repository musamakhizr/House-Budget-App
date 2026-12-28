import { loadHouse } from './data/houseRepository';
import { createStore } from './kit/data/createStore';

export const { DataProvider, useData } = createStore(loadHouse);
