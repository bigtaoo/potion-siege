// English's cards part (cards/en.ts) put into its table: imported, for its effect, by every module
// that shows the potion cards' words, so they leave the main chunk with them (the other
// languages' tables are their own chunks and hold theirs already).
import { cards } from './cards/en';
import { en } from './en';

Object.assign(en, cards);
